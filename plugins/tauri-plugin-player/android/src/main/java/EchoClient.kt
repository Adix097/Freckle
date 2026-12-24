package com.plugin.player

import android.os.Handler
import android.os.Looper
import android.util.Log
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import kotlin.math.abs

object EchoHub {
    @Volatile
    var client: EchoClient? = null
}

class EchoClient(private val player: Player) {
    private val tag = "FreckleEcho"
    private val main = Handler(Looper.getMainLooper())
    private val io = Executors.newSingleThreadExecutor()
    private val warm = Executors.newSingleThreadExecutor()
    private val rpcHttp = OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(15, TimeUnit.SECONDS)
        .build()
    private val wsHttp = OkHttpClient.Builder().readTimeout(0, TimeUnit.MILLISECONDS).build()
    private val jsonType = "application/json".toMediaType()

    @Volatile
    var active = false
        private set
    var currentIndex = 0
        private set

    @Volatile private var sess = 0
    @Volatile private var conn = 0
    @Volatile private var offset = 0L
    @Volatile private var lastError: String? = null

    private var url = ""
    private var key = ""
    private var code = ""
    private var token = ""
    private var ws: WebSocket? = null
    private var wsOk = false
    private var state: JSONObject? = null
    private var v = -1
    private var loadedEid: String? = null
    private var readySent: String? = null
    private var endedSent: String? = null
    private var localHold = false
    private var lastPlaying = false
    private var lastSeekAt = 0L
    private var lastNudge = 0L
    private var lastBeat = 0L
    private var holdLoadUntil = 0L

    private val again = Runnable { reconcile() }

    private val loop = object : Runnable {
        override fun run() {
            if (!active) return
            reconcile()
            beatIfDue()
            main.postDelayed(this, 250)
        }
    }

    private val hb = object : Runnable {
        override fun run() {
            val w = ws
            if (!active || w == null) return
            w.send("""{"topic":"phoenix","event":"heartbeat","payload":{},"ref":"hb"}""")
            main.postDelayed(this, 25000)
        }
    }

    private val listener = object : Player.Listener {
        override fun onPlayWhenReadyChanged(playWhenReady: Boolean, reason: Int) {
            if (active && !playWhenReady &&
                (reason == Player.PLAY_WHEN_READY_CHANGE_REASON_AUDIO_FOCUS_LOSS ||
                    reason == Player.PLAY_WHEN_READY_CHANGE_REASON_AUDIO_BECOMING_NOISY)
            ) localHold = true
        }

        override fun onPlaybackStateChanged(playbackState: Int) {
            if (active) main.post { reconcile() }
        }

        override fun onPlayerError(error: PlaybackException) {
            if (!active) return
            Log.w(tag, "player error: ${error.errorCodeName}")
            player.currentMediaItem?.mediaId?.let { Streams.forget(it) }
            loadedEid = null
            holdLoadUntil = System.currentTimeMillis() + 3000
        }
    }

    init {
        player.addListener(listener)
    }

    fun start(url: String, key: String, code: String, token: String) {
        stop(false)
        sess++
        this.url = url.trimEnd('/')
        this.key = key
        this.code = code.uppercase()
        this.token = token
        state = null
        v = -1
        loadedEid = null
        readySent = null
        endedSent = null
        localHold = false
        lastPlaying = false
        lastBeat = 0L
        lastNudge = 0L
        holdLoadUntil = 0L
        active = true
        val s = sess
        io.execute { if (s == sess) syncClock() }
        connect()
        main.removeCallbacks(loop)
        main.post(loop)
        Log.i(tag, "started in ${this.code}")
    }

    fun stop(clearPlayer: Boolean = true) {
        val was = active
        active = false
        sess++
        conn++
        main.removeCallbacks(loop)
        main.removeCallbacks(hb)
        main.removeCallbacks(again)
        ws?.cancel()
        ws = null
        wsOk = false
        state = null
        loadedEid = null
        v = -1
        if (was && clearPlayer) {
            player.pause()
            player.clearMediaItems()
        }
        if (was) Log.i(tag, "stopped")
    }

    // ---- network ----

    private fun rpc(fn: String, body: JSONObject): String? = try {
        val b = Request.Builder()
            .url("$url/rest/v1/rpc/$fn")
            .header("apikey", key)
            .post(body.toString().toRequestBody(jsonType))
        if (key.startsWith("eyJ")) b.header("Authorization", "Bearer $key")
        rpcHttp.newCall(b.build()).execute().use { r ->
            val text = r.body?.string()
            if (r.isSuccessful) text else {
                lastError = text
                Log.w(tag, "rpc $fn failed: ${r.code} $text")
                null
            }
        }
    } catch (e: Exception) {
        lastError = e.message
        Log.w(tag, "rpc $fn error: ${e.message}")
        null
    }

    private fun syncClock(samples: Int = 5) {
        var best = Long.MAX_VALUE
        var off = offset
        repeat(samples) {
            val t0 = System.currentTimeMillis()
            val s = rpc("echo_now", JSONObject())?.trim()?.toLongOrNull()
            val t1 = System.currentTimeMillis()
            if (s != null) {
                val rtt = t1 - t0
                if (rtt < best) {
                    best = rtt
                    off = s - (t0 + rtt / 2)
                }
            }
            try { Thread.sleep(120) } catch (_: InterruptedException) {}
        }
        if (best != Long.MAX_VALUE) offset = off
        Log.i(tag, "clock offset $offset ms (best rtt $best ms)")
    }

    fun act(action: String, args: JSONObject = JSONObject()) {
        val s = sess
        val body = JSONObject()
            .put("p_code", code)
            .put("p_token", token)
            .put("p_action", action)
            .put("p_args", args)
        lastBeat = System.currentTimeMillis()
        io.execute {
            if (s != sess) return@execute
            val res = rpc("echo_act", body)
            if (res == null) {
                if (lastError?.contains("not in this room") == true) main.post { if (s == sess) stop() }
                return@execute
            }
            try {
                val snap = JSONObject(res)
                main.post { if (s == sess && active) apply(snap) }
            } catch (e: Exception) {
                Log.w(tag, "bad reply: ${e.message}")
            }
        }
    }

    private fun beatIfDue() {
        val every = if (wsOk) 12_000L else 3_000L
        if (System.currentTimeMillis() - lastBeat >= every) act("beat")
    }

    private fun joinMessage(): String {
        val payload = JSONObject().put(
            "config",
            JSONObject()
                .put("broadcast", JSONObject().put("self", false).put("ack", false))
                .put("presence", JSONObject().put("key", ""))
                .put("private", false)
        )
        if (key.startsWith("eyJ")) payload.put("access_token", key)
        return JSONObject()
            .put("topic", "realtime:echo:$code")
            .put("event", "phx_join")
            .put("payload", payload)
            .put("ref", "1")
            .put("join_ref", "1")
            .toString()
    }

    private fun connect() {
        val s = sess
        val c = ++conn
        ws?.cancel()
        val host = url.removePrefix("https://").removePrefix("http://")
        val req = Request.Builder().url("wss://$host/realtime/v1/websocket?apikey=$key&vsn=1.0.0").build()
        ws = wsHttp.newWebSocket(req, object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) {
                if (c != conn) return
                webSocket.send(joinMessage())
                main.post {
                    if (c == conn) {
                        main.removeCallbacks(hb)
                        main.postDelayed(hb, 25000)
                    }
                }
            }

            override fun onMessage(webSocket: WebSocket, text: String) {
                if (c == conn) handleWs(text, s, c)
            }

            override fun onClosed(webSocket: WebSocket, status: Int, reason: String) {
                main.post { if (c == conn && s == sess) wsDown(s) }
            }

            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                Log.w(tag, "socket failure: ${t.message}")
                main.post { if (c == conn && s == sess) wsDown(s) }
            }
        })
    }

    private fun wsDown(s: Int) {
        conn++
        wsOk = false
        main.removeCallbacks(hb)
        ws?.cancel()
        ws = null
        main.postDelayed({ if (s == sess && active) connect() }, 3000)
    }

    private fun handleWs(text: String, s: Int, c: Int) {
        try {
            val o = JSONObject(text)
            when (o.optString("event")) {
                "phx_reply" -> {
                    if (o.optString("topic") == "realtime:echo:$code") {
                        val ok = o.optJSONObject("payload")?.optString("status") == "ok"
                        Log.i(tag, "joined channel: $ok")
                        main.post {
                            if (c == conn && s == sess) {
                                wsOk = ok
                                if (ok) lastBeat = 0L
                            }
                        }
                    }
                }
                "broadcast" -> {
                    val p = o.optJSONObject("payload") ?: return
                    if (p.optString("event") != "state") return
                    val snap = p.optJSONObject("payload") ?: return
                    main.post { if (s == sess && active) apply(snap) }
                }
                "phx_close", "phx_error" -> main.post { if (c == conn && s == sess) wsDown(s) }
            }
        } catch (e: Exception) {
            Log.w(tag, "bad socket message: ${e.message}")
        }
    }

    // ---- state ----

    private fun apply(p: JSONObject) {
        val nv = p.optInt("v", 0)
        if (nv < v) return
        v = nv
        val st = p.optJSONObject("state") ?: return
        val playing = st.optBoolean("playing")
        if (playing && !lastPlaying) localHold = false
        lastPlaying = playing
        state = st
        reconcile()
    }

    private fun reconcile() {
        if (!active) return
        val st = state ?: return
        val queue = st.optJSONArray("queue") ?: return
        val cur = if (st.isNull("current")) null else st.optString("current", "").ifEmpty { null }
        val wall = System.currentTimeMillis()
        val now = wall + offset

        var idx = -1
        if (cur != null) {
            for (i in 0 until queue.length()) {
                if (queue.getJSONObject(i).optString("eid") == cur) {
                    idx = i
                    break
                }
            }
        }
        if (idx < 0) {
            currentIndex = 0
            if (loadedEid != null) {
                player.pause()
                player.clearMediaItems()
                loadedEid = null
            }
            return
        }
        currentIndex = idx

        val song = queue.getJSONObject(idx).getJSONObject("song")
        val durS = song.optLong("duration", 0)
        val dur = if (durS > 0) durS * 1000 else 4L * 3600 * 1000
        val starting = st.optJSONObject("starting")
        val at = st.optLong("at")
        val pos0 = st.optLong("pos")
        val playingFlag = st.optBoolean("playing")
        val startsIn = if (playingFlag) at - now else 0L
        val playingNow = playingFlag && startsIn <= 0
        val raw = pos0 + if (playingNow) now - at else 0L
        val desired = raw.coerceIn(0L, dur)

        if (playingNow && raw >= dur && wall - lastNudge > 1500) {
            lastNudge = wall
            act("sync")
        }
        if (starting != null && now > starting.optLong("deadline") + 400 && wall - lastNudge > 1500) {
            lastNudge = wall
            act("sync")
        }

        if (loadedEid != cur) {
            if (wall < holdLoadUntil) return
            loadedEid = cur
            readySent = null
            endedSent = null
            player.setMediaItem(Store.toItem(song), desired)
            player.playWhenReady = false
            player.prepare()
            lastSeekAt = wall
            warmNext(queue, idx)
        }

        val wantPlay = playingNow && !localHold
        if (player.playWhenReady != wantPlay) player.playWhenReady = wantPlay

        val ps = player.playbackState
        if (ps == Player.STATE_READY && wall > lastSeekAt + 2500 && !(localHold && playingNow)) {
            val limit = if (playingNow) 700 else 300
            if (abs(player.currentPosition - desired) > limit) {
                player.seekTo(desired)
                lastSeekAt = wall
            }
        }

        if (starting != null && starting.optString("eid") == cur && readySent != cur && ps == Player.STATE_READY) {
            readySent = cur
            act("ready", JSONObject().put("eid", cur))
        }
        if (ps == Player.STATE_ENDED && playingFlag && starting == null && endedSent != cur) {
            endedSent = cur
            act("next", JSONObject().put("from", cur))
        }

        main.removeCallbacks(again)
        if (startsIn in 1..1500) main.postDelayed(again, startsIn)
    }

    private fun warmNext(queue: JSONArray, idx: Int) {
        if (idx + 1 >= queue.length()) return
        val id = queue.getJSONObject(idx + 1).getJSONObject("song").optString("id")
        if (id.isEmpty()) return
        warm.execute {
            try { Streams.url(id) } catch (_: Exception) {}
        }
    }

    // ---- controls from the notification and lock screen ----

    private fun curEid(): String? = state?.takeIf { !it.isNull("current") }?.optString("current")

    fun intentPlay() {
        localHold = false
        lastSeekAt = 0L
        act("play")
        main.post { reconcile() }
    }

    fun intentPause() = act("pause")

    fun intentNext() {
        curEid()?.let { act("next", JSONObject().put("from", it)) }
    }

    fun intentPrev() {
        curEid()?.let { act("prev", JSONObject().put("from", it)) }
    }

    fun intentSeek(ms: Long) = act("seek", JSONObject().put("pos", ms))
}