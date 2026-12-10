package app.melodesk.desktop

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.util.Log
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.webkit.ConsoleMessage
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Channel
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import java.util.Locale

@InvokeArg
internal class InitPlayerArgs {
  var bridgeScript: String = ""
  lateinit var onEvent: Channel
  var enabled: Boolean = true
}

@InvokeArg
internal class EnabledArgs {
  var enabled: Boolean = true
}

@InvokeArg
internal class CommandArgs {
  var commandJson: String = ""
}

@InvokeArg
internal class VisibleArgs {
  var visible: Boolean = false
}

@InvokeArg
internal class MetadataArgs {
  var title: String = ""
  var artist: String = ""
  var playing: Boolean = false
  var artworkUrl: String? = null
}

private class TouchGatedFrameLayout(context: Context) : FrameLayout(context) {
  @Volatile
  var passThrough: Boolean = true

  override fun dispatchTouchEvent(ev: MotionEvent?): Boolean {
    return if (passThrough) false else super.dispatchTouchEvent(ev)
  }
}

/**
 * Tauri Android plugin hosting the official `music.youtube.com` web player inside a hidden
 * [BackgroundWebView] (brought forward as an overlay for Google Sign-In or Video mode) and wiring
 * its bridge events + MediaSession controls back into Melodesk's Rust IPC.
 */
@TauriPlugin
class YtmPlayerPlugin(private val activity: Activity) : Plugin(activity) {
  private var overlay: TouchGatedFrameLayout? = null
  private var playerWebView: BackgroundWebView? = null
  private var bridgeScript: String = ""
  private var eventChannel: Channel? = null
  private var isOverlayVisible: Boolean = false

  @Volatile
  private var currentHost: String? = null

  private inner class BridgeHost {
    @JavascriptInterface
    fun emit(raw: String) {
      if (currentHost != PLAYER_HOST) return
      if (raw.toByteArray(Charsets.UTF_8).size > MAX_EVENT_BYTES) return
      val payload = JSObject().apply {
        put("kind", "bridge")
        put("raw", raw)
      }
      eventChannel?.send(payload)
    }
  }

  override fun load(webView: WebView) {
    super.load(webView)
    activeInstance = this
    YtmPlayerService.onMediaAction = { action, seconds ->
      val payload = JSObject().apply {
        put("kind", "action")
        put("action", action)
        if (seconds != null) {
          put("seconds", seconds)
        }
      }
      eventChannel?.send(payload)
    }
  }

  override fun onPause(activity: AppCompatActivity) {
    super.onPause(activity)
    playerWebView?.onResume()
    playerWebView?.resumeTimers()
    CookieManager.getInstance().flush()
  }

  override fun onResume(activity: AppCompatActivity) {
    super.onResume(activity)
    ensureOverlayAttached()
    playerWebView?.onResume()
    playerWebView?.resumeTimers()
  }

  override fun onDestroy(activity: AppCompatActivity) {
    YtmPlayerService.onMediaAction = null
    YtmPlayerService.stop(activity)
    if (activeInstance === this) {
      activeInstance = null
    }
    destroyPlayerWebView()
    super.onDestroy(activity)
  }

  @Command
  fun initPlayer(invoke: app.tauri.plugin.Invoke) {
    val args = invoke.parseArgs(InitPlayerArgs::class.java)
    bridgeScript = args.bridgeScript
    eventChannel = args.onEvent
    activity.runOnUiThread {
      try {
        if (args.enabled) {
          ensurePlayerWebView()
        } else {
          destroyPlayerWebView()
        }
        invoke.resolve()
      } catch (e: Exception) {
        invoke.reject("Failed to initialize player WebView: ${e.message}", e)
      }
    }
  }

  @Command
  fun setEnabled(invoke: app.tauri.plugin.Invoke) {
    val args = invoke.parseArgs(EnabledArgs::class.java)
    activity.runOnUiThread {
      try {
        if (args.enabled) {
          ensurePlayerWebView()
        } else {
          setPlayerVisibleInternal(false)
          YtmPlayerService.stop(activity)
          destroyPlayerWebView()
        }
        invoke.resolve()
      } catch (e: Exception) {
        invoke.reject("Failed to update YouTube Music state: ${e.message}", e)
      }
    }
  }

  @Command
  fun dispatchCommand(invoke: app.tauri.plugin.Invoke) {
    val args = invoke.parseArgs(CommandArgs::class.java)
    activity.runOnUiThread {
      ensureOverlayAttached()
      val webView = playerWebView
      if (webView == null) {
        invoke.reject("YouTube Music player is not running")
        return@runOnUiThread
      }
      val js = "window.__melodesk__ && window.__melodesk__.dispatch(${args.commandJson});"
      webView.evaluateJavascript(js, null)
      invoke.resolve()
    }
  }

  @Command
  fun setVisible(invoke: app.tauri.plugin.Invoke) {
    val args = invoke.parseArgs(VisibleArgs::class.java)
    activity.runOnUiThread {
      if (playerWebView == null) {
        invoke.reject("YouTube Music player is not running")
        return@runOnUiThread
      }
      setPlayerVisibleInternal(args.visible)
      invoke.resolve()
    }
  }

  @Command
  fun reload(invoke: app.tauri.plugin.Invoke) {
    activity.runOnUiThread {
      val webView = playerWebView
      if (webView == null) {
        invoke.reject("YouTube Music player is not running")
        return@runOnUiThread
      }
      webView.reload()
      invoke.resolve()
    }
  }

  @Command
  fun updateMetadata(invoke: app.tauri.plugin.Invoke) {
    val args = invoke.parseArgs(MetadataArgs::class.java)
    YtmPlayerService.update(
      activity,
      args.title,
      args.artist,
      args.playing,
      args.artworkUrl
    )
    invoke.resolve()
  }

  /** The colour Material You takes from the wallpaper (Android 12 and later), for theming. */
  @Command
  fun systemAccent(invoke: app.tauri.plugin.Invoke) {
    val result = JSObject()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      val color = activity.getColor(android.R.color.system_accent1_500)
      result.put("color", String.format(Locale.ROOT, "#%06x", color and 0xFFFFFF))
    }
    invoke.resolve(result)
  }

  fun handleBackPressed(): Boolean {
    if (!isOverlayVisible) return false
    val webView = playerWebView
    if (webView != null && webView.canGoBack() && currentHost != PLAYER_HOST) {
      webView.goBack()
    } else {
      setPlayerVisibleInternal(false)
    }
    return true
  }

  fun onMainWebViewCreated() {
    activity.runOnUiThread {
      ensureOverlayAttached()
    }
  }

  private fun ensureOverlayAttached() {
    val container = overlay ?: return
    val content = activity.findViewById<ViewGroup>(android.R.id.content) ?: return
    if (container.parent !== content) {
      (container.parent as? ViewGroup)?.removeView(container)
      val index = if (isOverlayVisible) content.childCount else 0
      content.addView(container, index)
      if (BuildConfig.DEBUG) {
        Log.d(TAG, "Attached player overlay to android.R.id.content (visible=$isOverlayVisible)")
      }
    }
    if (isOverlayVisible) {
      if (content.indexOfChild(container) != content.childCount - 1) {
        container.bringToFront()
      }
    } else {
      val mainView = (0 until content.childCount)
        .map { content.getChildAt(it) }
        .firstOrNull { it !== container }
      if (mainView != null && content.indexOfChild(mainView) != content.childCount - 1) {
        mainView.bringToFront()
      }
    }
  }

  @SuppressLint("SetJavaScriptEnabled")
  private fun ensurePlayerWebView() {
    if (playerWebView != null) {
      ensureOverlayAttached()
      return
    }

    val content = activity.findViewById<ViewGroup>(android.R.id.content)
      ?: throw IllegalStateException("Root content view unavailable")

    if (BuildConfig.DEBUG) {
      WebView.setWebContentsDebuggingEnabled(true)
    }

    val container = TouchGatedFrameLayout(activity).apply {
      layoutParams = FrameLayout.LayoutParams(
        FrameLayout.LayoutParams.MATCH_PARENT,
        FrameLayout.LayoutParams.MATCH_PARENT
      )
      setBackgroundColor(Color.parseColor("#09090b"))
      passThrough = true
      alpha = 0f
      translationZ = -100f
      visibility = View.VISIBLE
      descendantFocusability = ViewGroup.FOCUS_BLOCK_DESCENDANTS
      importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
    }

    val column = LinearLayout(activity).apply {
      orientation = LinearLayout.VERTICAL
      layoutParams = FrameLayout.LayoutParams(
        FrameLayout.LayoutParams.MATCH_PARENT,
        FrameLayout.LayoutParams.MATCH_PARENT
      )
    }

    val barHeightPx = dp(48)
    val topBar = LinearLayout(activity).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      setBackgroundColor(Color.parseColor("#18181b"))
      setPadding(dp(16), 0, dp(8), 0)
      layoutParams = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        barHeightPx
      )
    }

    val titleView = TextView(activity).apply {
      text = "YouTube Music"
      setTextColor(Color.WHITE)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
      layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
    }

    val doneButton = Button(activity).apply {
      text = "Done"
      isAllCaps = false
      setTextColor(Color.WHITE)
      setBackgroundColor(Color.TRANSPARENT)
      setOnClickListener {
        setPlayerVisibleInternal(false)
      }
    }

    topBar.addView(titleView)
    topBar.addView(doneButton)

    val webView = BackgroundWebView(activity).apply {
      layoutParams = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        0,
        1f
      )
      setBackgroundColor(Color.BLACK)
      importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
      settings.apply {
        javaScriptEnabled = true
        domStorageEnabled = true
        databaseEnabled = true
        mediaPlaybackRequiresUserGesture = false
        mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        useWideViewPort = true
        loadWithOverviewMode = true
        setSupportMultipleWindows(false)
        userAgentString = buildPlayerUserAgent(activity)
      }
      if (BuildConfig.DEBUG) {
        Log.d(TAG, "Player UA: ${settings.userAgentString}")
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false)
      }
      CookieManager.getInstance().let { cm ->
        cm.setAcceptCookie(true)
        cm.setAcceptThirdPartyCookies(this, true)
      }
      addJavascriptInterface(BridgeHost(), "__melodeskHost__")

      if (bridgeScript.isNotEmpty() &&
        WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)
      ) {
        WebViewCompat.addDocumentStartJavaScript(
          this,
          bridgeScript,
          setOf("https://$PLAYER_HOST")
        )
      }

      webChromeClient = object : WebChromeClient() {
        override fun onPermissionRequest(request: PermissionRequest) {
          val host = request.origin?.host?.lowercase()
          if (host == PLAYER_HOST) {
            val allowed = request.resources.filter {
              it == PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID
            }.toTypedArray()
            if (allowed.isNotEmpty()) {
              request.grant(allowed)
              return
            }
          }
          request.deny()
        }

        override fun onConsoleMessage(consoleMessage: ConsoleMessage): Boolean {
          if (BuildConfig.DEBUG) {
            Log.d(
              TAG,
              "ytm[${consoleMessage.messageLevel()}]: ${consoleMessage.message()}"
            )
          }
          return super.onConsoleMessage(consoleMessage)
        }
      }

      webViewClient = object : WebViewClient() {
        private fun updateHost(url: String?) {
          currentHost = url?.let { runCatching { Uri.parse(it).host }.getOrNull() }
        }

        private fun maybeInjectBridge(view: WebView?, url: String?) {
          updateHost(url)
          if (currentHost == PLAYER_HOST && bridgeScript.isNotEmpty()) {
            view?.evaluateJavascript(bridgeScript, null)
          }
        }

        override fun onPageStarted(
          view: WebView?,
          url: String?,
          favicon: android.graphics.Bitmap?
        ) {
          super.onPageStarted(view, url, favicon)
          updateHost(url)
        }

        override fun onPageCommitVisible(view: WebView?, url: String?) {
          super.onPageCommitVisible(view, url)
          maybeInjectBridge(view, url)
        }

        override fun onPageFinished(view: WebView?, url: String?) {
          super.onPageFinished(view, url)
          maybeInjectBridge(view, url)
          CookieManager.getInstance().flush()
        }

        override fun doUpdateVisitedHistory(view: WebView?, url: String?, isReload: Boolean) {
          super.doUpdateVisitedHistory(view, url, isReload)
          updateHost(url)
        }

        override fun shouldOverrideUrlLoading(
          view: WebView?,
          request: WebResourceRequest
        ): Boolean {
          val uri = request.url
          val scheme = uri.scheme?.lowercase() ?: return true
          val host = uri.host?.lowercase() ?: return true
          if (scheme == "https" && ALLOWED_HOSTS.contains(host)) {
            return false
          }
          if (scheme == "https" || scheme == "http") {
            if (BuildConfig.DEBUG) {
              Log.d(TAG, "Opening external URL outside player WebView: $uri")
            }
            runCatching {
              activity.startActivity(Intent(Intent.ACTION_VIEW, uri))
            }
          }
          return true
        }
      }
    }

    column.addView(topBar)
    column.addView(webView)
    container.addView(column)

    overlay = container
    playerWebView = webView
    currentHost = PLAYER_HOST
    ensureOverlayAttached()
    content.post { ensureOverlayAttached() }
    webView.loadUrl(PLAYER_URL)
  }

  private fun setPlayerVisibleInternal(visible: Boolean) {
    val container = overlay ?: return
    isOverlayVisible = visible
    ensureOverlayAttached()
    val content = activity.findViewById<ViewGroup>(android.R.id.content)
    if (visible) {
      container.passThrough = false
      container.alpha = 1f
      container.translationZ = 100f
      container.descendantFocusability = ViewGroup.FOCUS_AFTER_DESCENDANTS
      container.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
      playerWebView?.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
      container.bringToFront()
      playerWebView?.requestFocus()
    } else {
      container.passThrough = true
      container.alpha = 0f
      container.translationZ = -100f
      container.descendantFocusability = ViewGroup.FOCUS_BLOCK_DESCENDANTS
      container.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
      playerWebView?.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
      if (content != null && content.childCount > 1) {
        val mainView = (0 until content.childCount)
          .map { content.getChildAt(it) }
          .firstOrNull { it !== container }
        mainView?.bringToFront()
        mainView?.requestFocus()
      }
    }
    eventChannel?.send(JSObject().apply {
      put("kind", "visible")
      put("visible", visible)
    })
  }

  private fun destroyPlayerWebView() {
    isOverlayVisible = false
    currentHost = null
    val webView = playerWebView
    playerWebView = null
    val container = overlay
    overlay = null
    if (webView != null) {
      webView.stopLoading()
      webView.loadUrl("about:blank")
      (webView.parent as? ViewGroup)?.removeView(webView)
      webView.destroy()
    }
    if (container != null) {
      (container.parent as? ViewGroup)?.removeView(container)
    }
  }

  private fun buildPlayerUserAgent(context: Context): String {
    val defaultUa = runCatching { WebSettings.getDefaultUserAgent(context) }.getOrNull().orEmpty()
    if (defaultUa.isBlank()) return FALLBACK_CHROME_UA
    val cleaned = defaultUa
      .replace(Regex(";\\s*wv\\b"), "")
      .replace(Regex("\\bVersion/\\d+\\.\\d+\\s+"), "")
      .replace(Regex("\\s+Mobile\\b"), "")
      .replace(Regex("\\s{2,}"), " ")
      .trim()
    return if (cleaned.contains("Chrome/")) cleaned else FALLBACK_CHROME_UA
  }

  private fun dp(value: Int): Int {
    return TypedValue.applyDimension(
      TypedValue.COMPLEX_UNIT_DIP,
      value.toFloat(),
      activity.resources.displayMetrics
    ).toInt()
  }

  companion object {
    private const val TAG = "MelodeskPlayer"
    private const val PLAYER_HOST = "music.youtube.com"
    private const val PLAYER_URL = "https://music.youtube.com/"
    private const val MAX_EVENT_BYTES = 16 * 1024 * 1024
    private const val FALLBACK_CHROME_UA =
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36"

    private val ALLOWED_HOSTS = setOf(
      "music.youtube.com",
      "accounts.google.com",
      "accounts.youtube.com",
      "consent.youtube.com",
      "consent.google.com",
      "myaccount.google.com",
      "gds.google.com",
      "www.google.com",
      "ogs.google.com"
    )

    @Volatile
    var activeInstance: YtmPlayerPlugin? = null
      private set
  }
}
