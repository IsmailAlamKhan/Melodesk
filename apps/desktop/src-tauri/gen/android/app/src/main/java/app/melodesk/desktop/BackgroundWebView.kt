package app.melodesk.desktop

import android.content.Context
import android.util.AttributeSet
import android.view.View
import android.webkit.WebView

/**
 * WebView subclass that keeps YouTube Music's Chromium renderer and JS timers running when the
 * Activity is backgrounded or the screen turns off while [YtmPlayerService] holds a mediaPlayback
 * foreground service.
 */
class BackgroundWebView @JvmOverloads constructor(
  context: Context,
  attrs: AttributeSet? = null,
  // Not 0: the WebView style is what makes it focusable by touch. Without it a tapped text field
  // gets no focus, so no keyboard opens (Google's sign-in page).
  defStyleAttr: Int = android.R.attr.webViewStyle
) : WebView(context, attrs, defStyleAttr) {
  @Volatile
  var keepAliveInBackground: Boolean = true

  override fun onWindowVisibilityChanged(visibility: Int) {
    if (keepAliveInBackground) {
      super.onWindowVisibilityChanged(View.VISIBLE)
    } else {
      super.onWindowVisibilityChanged(visibility)
    }
  }

  override fun onVisibilityChanged(changedView: View, visibility: Int) {
    if (keepAliveInBackground) {
      super.onVisibilityChanged(changedView, View.VISIBLE)
    } else {
      super.onVisibilityChanged(changedView, visibility)
    }
  }
}
