package ng.saurara.prototype

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.locks.LockSupport
import kotlin.math.sqrt

/**
 * Records while the screen is off or another app is open. Sound goes straight to a file as 16 kHz mono int16, so what
 * has been said is kept even if the app is closed or the phone switches off. One recording at a time.
 */
class RecordingService : Service() {
    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        try {
            ServiceCompat.startForeground(this, 1, notice(),
                if (Build.VERSION.SDK_INT >= 30) ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE else 0)
            if (thread == null) begin()
        } catch (t: Throwable) {
            Log.e(TAG, "record error=${t.javaClass.simpleName}")
            failed = true
            started.countDown()
            stopSelf()
        }
        return START_NOT_STICKY
    }

    @SuppressLint("MissingPermission")   // the plugin asks first; without it AudioRecord fails and the user is told
    private fun begin() {
        val least = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
        val mic = AudioRecord(MediaRecorder.AudioSource.MIC, RATE, AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT, maxOf(least, RATE * 2 * 4))   // 4 s of room, should writing be slow
        if (mic.state != AudioRecord.STATE_INITIALIZED) { mic.release(); throw IllegalStateException() }
        val awake = getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "saurara:recording")
        going = true
        thread = Thread {
            val bytes = ByteArray(RATE / 10 * 2)
            try {
                awake.acquire(MAX_HOURS * 3600_000L)
                mic.startRecording()
                check(mic.recordingState == AudioRecord.RECORDSTATE_RECORDING)
                started.countDown()
                sound(this).outputStream().use { out ->
                    while (going) {
                        if (rest != paused) turn(mic)
                        if (paused) { LockSupport.parkNanos(1_000_000_000L); continue }
                        val n = mic.read(bytes, 0, bytes.size)
                        if (n < 0) break
                        out.write(bytes, 0, n)
                        written += n
                        loud = loudness(bytes, n)
                        if (filesDir.usableSpace < SPARE_BYTES) { full = true; break }
                    }
                }
            } catch (t: Throwable) {   // what is already in the file is kept
                Log.e(TAG, "record error=${t.javaClass.simpleName}")
                failed = true
            } finally {
                going = false
                paused = false
                mic.release()
                if (awake.isHeld) awake.release()
                Log.i(TAG, "record audio_s=%.1f".format(written / 2.0 / RATE))
                started.countDown()
                ended.countDown()
                thread = null
                stopSelf()
            }
        }.also { it.start() }
    }

    /** Pause or Continue was pressed. A pause really switches the microphone off. Runs on the recording thread. */
    private fun turn(mic: AudioRecord) {
        if (rest) {
            mic.stop()
            loud = 0.0
            paused = true
        } else {
            try { mic.startRecording() } catch (t: IllegalStateException) { Log.e(TAG, "continue error=${t.javaClass.simpleName}") }
            if (mic.recordingState == AudioRecord.RECORDSTATE_RECORDING) paused = false
            else rest = true   // it did not come back: still paused, and the page says so
        }
        getSystemService(NotificationManager::class.java).notify(1, notice())
    }

    private fun loudness(bytes: ByteArray, n: Int): Double {
        var sum = 0.0
        for (i in 0 until n / 2) {
            val v = ((bytes[2 * i + 1].toInt() shl 8) or (bytes[2 * i].toInt() and 0xff)) / 32768.0
            sum += v * v
        }
        return if (n < 2) 0.0 else sqrt(sum / (n / 2))
    }

    private fun notice(): Notification {
        getSystemService(NotificationManager::class.java).createNotificationChannel(
            NotificationChannel("recording", "Recording", NotificationManager.IMPORTANCE_LOW))
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        return NotificationCompat.Builder(this, "recording").setSmallIcon(R.drawable.ic_recording)
            .setContentTitle(if (paused) "Paused" else "Saurara is recording")
            .setContentText(if (paused) "The microphone is off. Tap to open and continue." else "Tap to open and stop.")
            .setContentIntent(open).setOngoing(true).setOnlyAlertOnce(true)
            .setUsesChronometer(!paused).setShowWhen(!paused).setWhen(System.currentTimeMillis() - written * 1000 / 2 / RATE)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE).build()
    }

    /** The app was swiped away: stop, and keep the sound for next time. */
    override fun onTaskRemoved(rootIntent: Intent?) { going = false }

    override fun onDestroy() { going = false }

    companion object {
        private const val TAG = "Saurara"
        private const val RATE = 16000
        private const val MAX_HOURS = 12
        private const val SPARE_BYTES = 200L * 1024 * 1024
        @Volatile private var thread: Thread? = null
        @Volatile var going = false; private set
        @Volatile var paused = false; private set
        @Volatile private var rest = false   // what the user asked for last; the recording thread follows it
        @Volatile var failed = false; private set
        @Volatile var full = false; private set
        @Volatile var loud = 0.0; private set
        @Volatile var written = 0L; private set
        @Volatile private var started = CountDownLatch(0)
        @Volatile private var ended = CountDownLatch(0)

        private fun dir(context: Context) = File(context.noBackupFilesDir, "recording").apply { mkdirs() }
        fun sound(context: Context) = File(dir(context), "sound.pcm")
        /** What the page needs to finish the recording later: language, time of consent. No names. */
        fun note(context: Context) = File(dir(context), "note.json")

        /** Waits until the microphone runs. False when it could not start. Not for the main thread. */
        fun start(context: Context, note: String): Boolean {
            stop()
            sound(context).delete()
            note(context).writeText(note)
            failed = false; full = false; loud = 0.0; written = 0; paused = false; rest = false
            started = CountDownLatch(1); ended = CountDownLatch(1)
            context.startForegroundService(Intent(context, RecordingService::class.java))
            val up = started.await(10, TimeUnit.SECONDS) && !failed
            if (!up) { going = false; discard(context) }
            return up
        }

        /** Switches the microphone off, or on again in the same recording. False when that did not happen. Not for the main thread. */
        fun pause(on: Boolean): Boolean {
            rest = on
            LockSupport.unpark(thread)
            repeat(60) {
                if (!going) return false
                if (paused == on) return true
                Thread.sleep(50)
            }
            rest = paused
            return false
        }

        /** Returns when the last sound is in the file. */
        fun stop() {
            going = false
            LockSupport.unpark(thread)
            if (thread != null) ended.await(5, TimeUnit.SECONDS)
        }

        fun discard(context: Context) { sound(context).delete(); note(context).delete() }
    }
}
