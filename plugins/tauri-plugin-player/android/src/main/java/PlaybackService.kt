package com.plugin.player

import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.util.Log
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.ForwardingPlayer
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.datasource.DataSpec
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.datasource.ResolvingDataSource
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService
import java.io.IOException

class PlaybackService : MediaSessionService() {
    private var session: MediaSession? = null
    private var exo: ExoPlayer? = null
    private var echo: EchoClient? = null
    private val handler = Handler(Looper.getMainLooper())
    private val attempts = HashMap<String, Int>()
    private var lastId = ""
    private var lastAt = 0L

    private val ticker = object : Runnable {
        override fun run() {
            val p = exo
            if (p != null && p.isPlaying && echo?.active != true) Store.saveQueue(this@PlaybackService, p)
            handler.postDelayed(this, 5000)
        }
    }

    private fun log(item: MediaItem) {
        val now = System.currentTimeMillis()
        if (item.mediaId == lastId && now - lastAt < 3000) return
        lastId = item.mediaId
        lastAt = now
        Store.logStart(this, item)
    }

    override fun onCreate() {
        super.onCreate()
        val http = DefaultHttpDataSource.Factory()
            .setUserAgent(UA)
            .setAllowCrossProtocolRedirects(true)
            .setConnectTimeoutMs(15_000)
            .setReadTimeoutMs(25_000)
        val resolver = object : ResolvingDataSource.Resolver {
            override fun resolveDataSpec(dataSpec: DataSpec): DataSpec {
                if (dataSpec.uri.scheme != "freckle") return dataSpec
                val id = dataSpec.uri.lastPathSegment ?: throw IOException("Bad track id")
                try {
                    return dataSpec.withUri(Uri.parse(Streams.url(id)))
                } catch (e: Exception) {
                    throw IOException(e.message ?: e.toString(), e)
                }
            }
        }
        val player = ExoPlayer.Builder(this)
            .setMediaSourceFactory(
                DefaultMediaSourceFactory(this).setDataSourceFactory(ResolvingDataSource.Factory(http, resolver))
            )
            .setAudioAttributes(
                AudioAttributes.Builder()
                    .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
                    .setUsage(C.USAGE_MEDIA)
                    .build(),
                true
            )
            .setHandleAudioBecomingNoisy(true)
            .setWakeMode(C.WAKE_MODE_NETWORK)
            .build()
        exo = player

        player.addListener(object : Player.Listener {
            override fun onMediaItemTransition(mediaItem: MediaItem?, reason: Int) {
                if (mediaItem != null && player.playWhenReady) log(mediaItem)
                if (echo?.active != true) Store.saveQueue(this@PlaybackService, player)
            }

            override fun onIsPlayingChanged(isPlaying: Boolean) {
                if (isPlaying) {
                    player.currentMediaItem?.let {
                        attempts.remove(it.mediaId)
                        log(it)
                    }
                }
                if (echo?.active != true) Store.saveQueue(this@PlaybackService, player)
            }

            override fun onPlayerError(error: PlaybackException) {
                if (echo?.active == true) return
                val item = player.currentMediaItem
                val id = item?.mediaId.orEmpty()
                val n = (attempts[id] ?: 0) + 1
                Log.w("FreckleStream", "error ${error.errorCodeName} on $id (try $n): ${error.cause?.message ?: error.message}")
                if (id.isNotEmpty()) Streams.forget(id)
                if (id.isNotEmpty() && n <= 2) {
                    attempts[id] = n
                    val index = player.currentMediaItemIndex
                    val pos = player.currentPosition.coerceAtLeast(0)
                    handler.postDelayed({
                        if (player.currentMediaItem?.mediaId == id) {
                            player.seekTo(index, pos)
                            player.prepare()
                            player.play()
                        }
                    }, 600L * n)
                    return
                }
                attempts.remove(id)
                Diag.failTitle = item?.mediaMetadata?.title?.toString().orEmpty()
                Diag.failMsg = error.errorCodeName
                Diag.failAt = System.currentTimeMillis()
                if (player.hasNextMediaItem()) {
                    player.seekToNextMediaItem()
                    player.prepare()
                    player.play()
                }
            }
        })

        val client = EchoClient(player)
        echo = client
        EchoHub.client = client

        // Inside an Echo, buttons from the notification and lock screen go to the room,
        // never straight to the player.
        val routed = object : ForwardingPlayer(player) {
            private fun e(): EchoClient? = echo?.takeIf { it.active }

            override fun play() {
                e()?.intentPlay() ?: super.play()
            }

            override fun pause() {
                e()?.intentPause() ?: super.pause()
            }

            override fun setPlayWhenReady(playWhenReady: Boolean) {
                val c = e()
                if (c == null) super.setPlayWhenReady(playWhenReady)
                else if (playWhenReady) c.intentPlay()
                else c.intentPause()
            }

            override fun seekToNext() {
                e()?.intentNext() ?: super.seekToNext()
            }

            override fun seekToNextMediaItem() {
                e()?.intentNext() ?: super.seekToNextMediaItem()
            }

            override fun seekToPrevious() {
                e()?.intentPrev() ?: super.seekToPrevious()
            }

            override fun seekToPreviousMediaItem() {
                e()?.intentPrev() ?: super.seekToPreviousMediaItem()
            }

            override fun seekTo(positionMs: Long) {
                e()?.intentSeek(positionMs) ?: super.seekTo(positionMs)
            }

            override fun seekTo(mediaItemIndex: Int, positionMs: Long) {
                e()?.intentSeek(positionMs) ?: super.seekTo(mediaItemIndex, positionMs)
            }

            override fun getAvailableCommands(): Player.Commands {
                val base = super.getAvailableCommands()
                if (echo?.active != true) return base
                return base.buildUpon().addAll(
                    Player.COMMAND_PLAY_PAUSE,
                    Player.COMMAND_SEEK_IN_CURRENT_MEDIA_ITEM,
                    Player.COMMAND_SEEK_TO_NEXT,
                    Player.COMMAND_SEEK_TO_NEXT_MEDIA_ITEM,
                    Player.COMMAND_SEEK_TO_PREVIOUS,
                    Player.COMMAND_SEEK_TO_PREVIOUS_MEDIA_ITEM
                ).build()
            }

            override fun isCommandAvailable(command: Int): Boolean = availableCommands.contains(command)
        }

        session = MediaSession.Builder(this, routed).build()
        handler.postDelayed(ticker, 5000)
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? = session

    // Stay in the foreground for the whole Echo, even while it is paused,
    // so the connection to the room is not cut off.
    override fun onUpdateNotification(session: MediaSession, startInForegroundRequired: Boolean) {
        super.onUpdateNotification(session, startInForegroundRequired || (echo?.active == true))
    }

    override fun onTaskRemoved(rootIntent: Intent?) {
        val p = exo
        if (p != null && echo?.active != true) Store.saveQueue(this, p)
        echo?.stop(false)
        pauseAllPlayersAndStopSelf()
    }

    override fun onDestroy() {
        handler.removeCallbacks(ticker)
        echo?.stop(false)
        EchoHub.client = null
        echo = null
        session?.run {
            player.release()
            release()
        }
        session = null
        exo = null
        super.onDestroy()
    }
}