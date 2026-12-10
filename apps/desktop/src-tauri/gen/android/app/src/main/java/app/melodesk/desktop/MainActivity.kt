package app.melodesk.desktop

import android.Manifest
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.View
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)

    val contentView = findViewById<View>(android.R.id.content)
    if (contentView != null) {
      contentView.setBackgroundColor(surfaceColor())
      ViewCompat.setOnApplyWindowInsetsListener(contentView) { view, insets ->
        val bars = insets.getInsets(
          WindowInsetsCompat.Type.systemBars() or
            WindowInsetsCompat.Type.displayCutout() or
            WindowInsetsCompat.Type.ime()
        )
        view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
        WindowInsetsCompat.CONSUMED
      }
      ViewCompat.requestApplyInsets(contentView)
    }

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      val granted = ContextCompat.checkSelfPermission(
        this,
        Manifest.permission.POST_NOTIFICATIONS
      ) == PackageManager.PERMISSION_GRANTED
      if (!granted) {
        ActivityCompat.requestPermissions(
          this,
          arrayOf(Manifest.permission.POST_NOTIFICATIONS),
          NOTIFICATION_PERMISSION_REQUEST
        )
      }
    }

    val backCallback = object : OnBackPressedCallback(true) {
      override fun handleOnBackPressed() {
        if (YtmPlayerPlugin.activeInstance?.handleBackPressed() == true) {
          return
        }
        // Keep the Activity and background playback service alive instead of finishing on Back.
        moveTaskToBack(true)
      }
    }
    onBackPressedDispatcher.addCallback(this, backCallback)
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    // Override Wry's macOS `transparent: true` so Android SkiaGL treats the main WebView as opaque.
    val bg = surfaceColor()
    webView.setBackgroundColor(bg)
    webView.post { webView.setBackgroundColor(bg) }
    // Android 15 (API 35) emulator images bundle Chromium WebView 124, whose SkiaGL tile
    // compositor recycles 576px tiles under Goldfish/Ranchu EGL emulation. Fall back to a
    // software layer only for that emulator+WebView combo; real devices stay GPU-accelerated.
    val isEmulator =
      Build.HARDWARE.contains("ranchu") || Build.HARDWARE.contains("goldfish")
    val webViewMajor =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        WebView.getCurrentWebViewPackage()?.versionName?.substringBefore('.')?.toIntOrNull()
      } else {
        null
      }
    if (isEmulator && webViewMajor == 124) {
      webView.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
    }
    YtmPlayerPlugin.activeInstance?.onMainWebViewCreated()
  }

  private fun surfaceColor(): Int {
    val night = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
      Configuration.UI_MODE_NIGHT_YES
    return Color.parseColor(if (night) "#0e0b14" else "#faf6ff")
  }

  companion object {
    private const val NOTIFICATION_PERMISSION_REQUEST = 1001
  }
}
