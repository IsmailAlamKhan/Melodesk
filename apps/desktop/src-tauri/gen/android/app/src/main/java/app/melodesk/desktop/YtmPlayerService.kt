package app.melodesk.desktop

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.support.v4.media.MediaMetadataCompat
import android.support.v4.media.session.MediaSessionCompat
import android.support.v4.media.session.PlaybackStateCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import androidx.media.app.NotificationCompat.MediaStyle
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/**
 * Foreground mediaPlayback service that keeps audio playing in the background, handles headphone
 * disconnects ([AudioManager.ACTION_AUDIO_BECOMING_NOISY]), holds a partial wake lock, and
 * publishes lock-screen / notification [MediaSessionCompat] controls.
 *
 * Android AudioFocus is intentionally left to Chromium WebView's internal `AudioFocusDelegate`,
 * which already requests `AUDIOFOCUS_GAIN` for `<video>`/`<audio>` playback and pauses when
 * another app takes focus; requesting a separate focus handle here in the same process causes
 * Android's `MediaFocusControl` to dispatch `AUDIOFOCUS_LOSS` back onto this service.
 */
class YtmPlayerService : Service() {
  private var mediaSession: MediaSessionCompat? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private var noisyReceiverRegistered = false

  private var currentTitle: String = ""
  private var currentArtist: String = ""
  private var currentPlaying: Boolean = false
  private var currentArtworkUrl: String? = null
  private var cachedArtworkUrl: String? = null
  private var cachedArtwork: Bitmap? = null
  private var inForeground: Boolean = false

  private val mainHandler = Handler(Looper.getMainLooper())
  private val artExecutor = Executors.newSingleThreadExecutor()

  private val noisyReceiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context?, intent: Intent?) {
      if (intent?.action == AudioManager.ACTION_AUDIO_BECOMING_NOISY && currentPlaying) {
        onMediaAction?.invoke("pause", null)
      }
    }
  }

  override fun onCreate() {
    super.onCreate()
    isServiceActive = true
    ensureChannel()
    val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager
    wakeLock = pm?.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Melodesk:PlaybackWakeLock")

    mediaSession = MediaSessionCompat(this, "MelodeskMediaSession").apply {
      setCallback(object : MediaSessionCompat.Callback() {
        override fun onPlay() {
          onMediaAction?.invoke("play", null)
        }

        override fun onPause() {
          onMediaAction?.invoke("pause", null)
        }

        override fun onSkipToNext() {
          onMediaAction?.invoke("next", null)
        }

        override fun onSkipToPrevious() {
          onMediaAction?.invoke("previous", null)
        }

        override fun onSeekTo(pos: Long) {
          onMediaAction?.invoke("seek", pos.coerceAtLeast(0L) / 1000.0)
        }
      })
      isActive = true
    }

    val filter = IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY)
    ContextCompat.registerReceiver(this, noisyReceiver, filter, ContextCompat.RECEIVER_NOT_EXPORTED)
    noisyReceiverRegistered = true
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_PLAY -> onMediaAction?.invoke("play", null)
      ACTION_PAUSE -> onMediaAction?.invoke("pause", null)
      ACTION_TOGGLE -> onMediaAction?.invoke("toggle", null)
      ACTION_NEXT -> onMediaAction?.invoke("next", null)
      ACTION_PREVIOUS -> onMediaAction?.invoke("previous", null)
      ACTION_STOP -> {
        releaseWakeLock()
        inForeground = false
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        stopSelf()
        return START_NOT_STICKY
      }
      ACTION_UPDATE -> {
        currentTitle = intent.getStringExtra(EXTRA_TITLE).orEmpty()
        currentArtist = intent.getStringExtra(EXTRA_ARTIST).orEmpty()
        currentPlaying = intent.getBooleanExtra(EXTRA_PLAYING, false)
        val artUrl = intent.getStringExtra(EXTRA_ARTWORK_URL)?.takeIf { it.startsWith("https://") }
        currentArtworkUrl = artUrl
        if (artUrl != cachedArtworkUrl) {
          cachedArtwork = null
          cachedArtworkUrl = artUrl
          if (artUrl != null) {
            fetchArtwork(artUrl)
          }
        }
        applyPlaybackState()
      }
    }
    return START_NOT_STICKY
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onDestroy() {
    isServiceActive = false
    inForeground = false
    releaseWakeLock()
    if (noisyReceiverRegistered) {
      try {
        unregisterReceiver(noisyReceiver)
      } catch (_: IllegalArgumentException) {
      }
      noisyReceiverRegistered = false
    }
    mediaSession?.isActive = false
    mediaSession?.release()
    mediaSession = null
    artExecutor.shutdownNow()
    super.onDestroy()
  }

  private fun applyPlaybackState() {
    updateMediaSession()
    val notification = buildNotification()
    if (currentPlaying) {
      acquireWakeLock()
      val fgType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
      } else {
        0
      }
      ServiceCompat.startForeground(this, NOTIFICATION_ID, notification, fgType)
      inForeground = true
    } else {
      releaseWakeLock()
      if (!inForeground) {
        val fgType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
          ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
        } else {
          0
        }
        ServiceCompat.startForeground(this, NOTIFICATION_ID, notification, fgType)
        inForeground = true
      } else {
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
        nm?.notify(NOTIFICATION_ID, notification)
      }
    }
  }

  private fun updateMediaSession() {
    val session = mediaSession ?: return
    val state = if (currentPlaying) PlaybackStateCompat.STATE_PLAYING else PlaybackStateCompat.STATE_PAUSED
    val actions = PlaybackStateCompat.ACTION_PLAY or
      PlaybackStateCompat.ACTION_PAUSE or
      PlaybackStateCompat.ACTION_PLAY_PAUSE or
      PlaybackStateCompat.ACTION_SKIP_TO_NEXT or
      PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS or
      PlaybackStateCompat.ACTION_SEEK_TO

    session.setPlaybackState(
      PlaybackStateCompat.Builder()
        .setActions(actions)
        .setState(state, PlaybackStateCompat.PLAYBACK_POSITION_UNKNOWN, if (currentPlaying) 1.0f else 0.0f)
        .build()
    )

    val metaBuilder = MediaMetadataCompat.Builder()
      .putString(MediaMetadataCompat.METADATA_KEY_TITLE, currentTitle.ifEmpty { "Melodesk" })
      .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, currentArtist)
    cachedArtwork?.let {
      metaBuilder.putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, it)
    }
    session.setMetadata(metaBuilder.build())
  }

  private fun buildNotification(): Notification {
    val openIntent = Intent(this, MainActivity::class.java).apply {
      flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
    }
    val contentPending = PendingIntent.getActivity(
      this,
      0,
      openIntent,
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
    )

    val prevAction = NotificationCompat.Action(
      android.R.drawable.ic_media_previous,
      "Previous",
      serviceActionIntent(ACTION_PREVIOUS, 1)
    )
    val playPauseAction = if (currentPlaying) {
      NotificationCompat.Action(
        android.R.drawable.ic_media_pause,
        "Pause",
        serviceActionIntent(ACTION_PAUSE, 2)
      )
    } else {
      NotificationCompat.Action(
        android.R.drawable.ic_media_play,
        "Play",
        serviceActionIntent(ACTION_PLAY, 3)
      )
    }
    val nextAction = NotificationCompat.Action(
      android.R.drawable.ic_media_next,
      "Next",
      serviceActionIntent(ACTION_NEXT, 4)
    )

    val style = MediaStyle()
      .setShowActionsInCompactView(0, 1, 2)
    mediaSession?.sessionToken?.let { style.setMediaSession(it) }

    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(R.drawable.ic_notification)
      .setContentTitle(currentTitle.ifEmpty { "Melodesk" })
      .setContentText(currentArtist)
      .setLargeIcon(cachedArtwork)
      .setContentIntent(contentPending)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(currentPlaying)
      .setOnlyAlertOnce(true)
      .addAction(prevAction)
      .addAction(playPauseAction)
      .addAction(nextAction)
      .setStyle(style)
      .build()
  }

  private fun serviceActionIntent(action: String, requestCode: Int): PendingIntent {
    val intent = Intent(this, YtmPlayerService::class.java).setAction(action)
    return PendingIntent.getService(
      this,
      requestCode,
      intent,
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
    )
  }

  private fun ensureChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val manager = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
      if (manager.getNotificationChannel(CHANNEL_ID) == null) {
        val channel = NotificationChannel(
          CHANNEL_ID,
          "Playback",
          NotificationManager.IMPORTANCE_LOW
        ).apply {
          description = "YouTube Music and audio playback controls"
          setShowBadge(false)
        }
        manager.createNotificationChannel(channel)
      }
    }
  }

  private fun fetchArtwork(url: String) {
    artExecutor.execute {
      try {
        val conn = (URL(url).openConnection() as HttpURLConnection).apply {
          connectTimeout = 5000
          readTimeout = 5000
          instanceFollowRedirects = true
        }
        val bmp = conn.inputStream.use { BitmapFactory.decodeStream(it) }
        conn.disconnect()
        if (bmp != null) {
          mainHandler.post {
            if (currentArtworkUrl == url && isServiceActive) {
              cachedArtwork = bmp
              updateMediaSession()
              val nm = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
              nm?.notify(NOTIFICATION_ID, buildNotification())
            }
          }
        }
      } catch (_: Exception) {
      }
    }
  }

  private fun acquireWakeLock() {
    val wl = wakeLock ?: return
    if (!wl.isHeld) {
      wl.acquire(4 * 60 * 60 * 1000L)
    }
  }

  private fun releaseWakeLock() {
    val wl = wakeLock ?: return
    if (wl.isHeld) {
      try {
        wl.release()
      } catch (_: RuntimeException) {
      }
    }
  }

  companion object {
    private const val CHANNEL_ID = "melodesk_playback"
    private const val NOTIFICATION_ID = 1001

    private const val ACTION_UPDATE = "app.melodesk.desktop.action.UPDATE"
    private const val ACTION_PLAY = "app.melodesk.desktop.action.PLAY"
    private const val ACTION_PAUSE = "app.melodesk.desktop.action.PAUSE"
    private const val ACTION_TOGGLE = "app.melodesk.desktop.action.TOGGLE"
    private const val ACTION_NEXT = "app.melodesk.desktop.action.NEXT"
    private const val ACTION_PREVIOUS = "app.melodesk.desktop.action.PREVIOUS"
    private const val ACTION_STOP = "app.melodesk.desktop.action.STOP"

    private const val EXTRA_TITLE = "title"
    private const val EXTRA_ARTIST = "artist"
    private const val EXTRA_PLAYING = "playing"
    private const val EXTRA_ARTWORK_URL = "artworkUrl"

    @Volatile
    var isServiceActive: Boolean = false
      private set

    @Volatile
    var onMediaAction: ((action: String, seconds: Double?) -> Unit)? = null

    fun update(
      context: Context,
      title: String,
      artist: String,
      playing: Boolean,
      artworkUrl: String?
    ) {
      if (!isServiceActive && !playing && title.isEmpty()) {
        return
      }
      val intent = Intent(context, YtmPlayerService::class.java).apply {
        action = ACTION_UPDATE
        putExtra(EXTRA_TITLE, title)
        putExtra(EXTRA_ARTIST, artist)
        putExtra(EXTRA_PLAYING, playing)
        putExtra(EXTRA_ARTWORK_URL, artworkUrl)
      }
      if (playing) {
        ContextCompat.startForegroundService(context, intent)
      } else if (isServiceActive) {
        context.startService(intent)
      }
    }

    fun stop(context: Context) {
      if (!isServiceActive) return
      val intent = Intent(context, YtmPlayerService::class.java).setAction(ACTION_STOP)
      context.startService(intent)
    }
  }
}
