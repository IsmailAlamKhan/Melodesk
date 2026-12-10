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
  defStyleAttr: Int = 0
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
