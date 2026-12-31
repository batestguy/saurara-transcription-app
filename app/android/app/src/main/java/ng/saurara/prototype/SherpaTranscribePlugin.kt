package ng.saurara.prototype

import android.Manifest
import android.app.Activity
import android.content.ClipData
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.DocumentsContract
import android.util.Base64
import android.util.Log
import android.view.WindowManager
import android.webkit.MimeTypeMap
import androidx.activity.result.ActivityResult
import androidx.core.content.FileProvider
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import com.k2fsa.sherpa.onnx.OfflineModelConfig
import com.k2fsa.sherpa.onnx.OfflineOmnilingualAsrCtcModelConfig
import com.k2fsa.sherpa.onnx.OfflineRecognizer
import com.k2fsa.sherpa.onnx.OfflineRecognizerConfig
import java.io.File
import java.io.IOException
import java.io.OutputStream
import java.io.RandomAccessFile
import java.util.concurrent.Executors

/**
 * What the pages need from the phone: recording, speech to text, saving and sending files, keeping the screen on.
 * Called only from app/www/js/engine.js. The log gets counts and timings, never sound or text.
 */
@CapacitorPlugin(name = "SherpaTranscribe", permissions = [
    Permission(alias = "mic", strings = [Manifest.permission.RECORD_AUDIO]),
    Permission(alias = "notice", strings = [Manifest.permission.POST_NOTIFICATIONS])])
class SherpaTranscribePlugin : Plugin() {
    private val worker = Executors.newSingleThreadExecutor()   // one decode at a time, in order
    private var recognizer: OfflineRecognizer? = null          // touched only on the worker
    private val tape = Executors.newSingleThreadExecutor()     // recording has its own, so it never waits for a decode

    /** note: text kept beside the sound, handed back by recorded(). Asks for the microphone the first time. */
    @PluginMethod
    fun startRecording(call: PluginCall) {
        // The notice is only shown on Android 13 and later if allowed. Recording works without it.
        val ask = if (Build.VERSION.SDK_INT >= 33) arrayOf("mic", "notice") else arrayOf("mic")
        if (getPermissionState("mic") == PermissionState.GRANTED) record(call)
        else requestPermissionForAliases(ask, call, "micAnswered")
    }

    @PermissionCallback
    private fun micAnswered(call: PluginCall) {
        if (getPermissionState("mic") == PermissionState.GRANTED) record(call)
        else call.reject("Allow the microphone, or upload a file.")
    }

    private fun record(call: PluginCall) = tape.execute {
        try {
            if (RecordingService.start(context, call.getString("note") ?: "{}")) call.resolve()
            else call.reject("The microphone could not start. Close other apps that use it.")
        } catch (t: Throwable) {
            Log.e(TAG, "record error=${t.javaClass.simpleName}")
            call.reject("The microphone could not start. Close other apps that use it.")
        }
    }

    /** on: true switches the microphone off, false switches it on again in the same recording. */
    @PluginMethod
    fun pauseRecording(call: PluginCall) = tape.execute {
        val on = call.getBoolean("on", false) == true
        if (RecordingService.pause(on)) call.resolve()
        else call.reject(if (on) "It could not pause. It is still recording." else "The microphone could not start. Close other apps that use it.")
    }

    /** going is false once recording has ended by itself, for example because the phone is full. */
    @PluginMethod
    fun recordingState(call: PluginCall) = call.resolve(JSObject().put("going", RecordingService.going)
        .put("loud", RecordingService.loud).put("seconds", RecordingService.written / 2.0 / RATE)
        .put("full", RecordingService.full).put("paused", RecordingService.paused))

    /** Ends the recording if one is going, and says what is kept: bytes (0 when nothing) and the note. */
    @PluginMethod
    fun recorded(call: PluginCall) = tape.execute {
        try {
            RecordingService.stop()
            val sound = RecordingService.sound(context)
            val note = RecordingService.note(context)
            val bytes = if (sound.exists() && note.exists()) sound.length() / 2 * 2 else 0
            call.resolve(JSObject().put("bytes", bytes).put("note", if (bytes > 0) note.readText() else "{}"))
        } catch (t: Throwable) {
            Log.e(TAG, "recorded error=${t.javaClass.simpleName}")
            call.reject("The recording could not be read.")
        }
    }

    /** A piece of the kept sound, as base64. */
    @PluginMethod
    fun recordedPiece(call: PluginCall) = tape.execute {
        try {
            val from = call.getDouble("from")!!.toLong()
            RandomAccessFile(RecordingService.sound(context), "r").use {
                val piece = ByteArray(minOf(PIECE_BYTES.toLong(), it.length() - from).toInt())
                it.seek(from)
                it.readFully(piece)
                call.resolve(JSObject().put("pcm", Base64.encodeToString(piece, Base64.NO_WRAP)))
            }
        } catch (t: Throwable) {
            Log.e(TAG, "piece error=${t.javaClass.simpleName}")
            call.reject("The recording could not be read.")
        }
    }

    /** Called when the page has saved the recording itself. */
    @PluginMethod
    fun forgetRecording(call: PluginCall) = tape.execute { RecordingService.discard(context); call.resolve() }

    /** pcm: base64 of 16 kHz mono int16 little-endian sound, at most 40 s. Returns text and modelId. */
    @PluginMethod
    fun transcribe(call: PluginCall) {
        val pcm = call.getString("pcm") ?: return call.reject("No sound was given.")
        worker.execute {
            try {
                val samples = toSamples(pcm)
                val engine = recognizer ?: openRecognizer().also { recognizer = it }
                val started = System.nanoTime()
                val stream = engine.createStream()
                val text = try {
                    stream.acceptWaveform(samples, RATE)
                    engine.decode(stream)
                    engine.getResult(stream).text.trim()
                } finally {
                    stream.release()
                }
                Log.i(TAG, "transcribe audio_s=%.1f took_s=%.1f chars=%d".format(
                    samples.size / RATE.toDouble(), (System.nanoTime() - started) / 1e9, text.length))
                call.resolve(JSObject().put("text", text).put("modelId", MODEL_ID))
            } catch (e: NoRoom) {
                call.reject("This phone is too full. Free about 400 MB, then continue.")
            } catch (t: Throwable) {   // class name only: a message could carry content
                Log.e(TAG, "transcribe error=${t.javaClass.simpleName}")
                call.reject("The speech engine could not run on this phone.")
            }
        }
    }

    private fun toSamples(pcm: String): FloatArray {
        val bytes = Base64.decode(pcm, Base64.DEFAULT)
        require(bytes.isNotEmpty() && bytes.size % 2 == 0 && bytes.size <= RATE * 2 * MAX_SECONDS)
        return FloatArray(bytes.size / 2) { i ->
            ((bytes[2 * i + 1].toInt() shl 8) or (bytes[2 * i].toInt() and 0xff)) / 32768f
        }
    }

    private class NoRoom : IOException()

    private fun openRecognizer(): OfflineRecognizer {
        val started = System.nanoTime()
        val dir = File(context.noBackupFilesDir, "speech")
        val model = File(dir, "$REVISION.onnx")
        if (!model.exists()) {
            // Read from a file, the model is held in memory once; read from inside the app package, twice.
            dir.deleteRecursively()   // an older model, or a copy that was cut short
            dir.mkdirs()
            val size = context.assets.openFd("$ASSETS/model.int8.onnx").use { it.length }
            if (dir.usableSpace < size + SPARE_BYTES) throw NoRoom()
            copy("tokens.txt", File(dir, "tokens.txt"))
            val part = File(dir, "part")
            copy("model.int8.onnx", part)
            if (part.length() != size || !part.renameTo(model)) throw IOException("copy")
        }
        val config = OfflineRecognizerConfig(
            modelConfig = OfflineModelConfig(
                omnilingual = OfflineOmnilingualAsrCtcModelConfig(model.absolutePath),
                tokens = File(dir, "tokens.txt").absolutePath,
                numThreads = (Runtime.getRuntime().availableProcessors() / 2).coerceIn(2, 4),
                provider = "cpu",
            )
        )
        return OfflineRecognizer(null, config).also {
            Log.i(TAG, "model ready took_s=%.1f".format((System.nanoTime() - started) / 1e9))
        }
    }

    private fun copy(asset: String, to: File) =
        context.assets.open("$ASSETS/$asset").use { from -> to.outputStream().use { from.copyTo(it, 1 shl 20) } }

    /** Opens Android's own "save as" screen. Returns saved=false when the user backs out. */
    @PluginMethod
    fun saveText(call: PluginCall) {
        if (call.getString("text") == null) return call.reject("No text was given.")
        val ask = Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType("text/plain").putExtra(Intent.EXTRA_TITLE, call.getString("name", "transcript.txt"))
        try {
            startActivityForResult(call, ask, "textPlaceChosen")
        } catch (t: Throwable) {
            Log.e(TAG, "save error=${t.javaClass.simpleName}")
            call.reject("This phone could not open the save screen.")
        }
    }

    @ActivityCallback
    fun textPlaceChosen(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val place = result.data?.data
        if (result.resultCode != Activity.RESULT_OK || place == null) {
            call.resolve(JSObject().put("saved", false))
            return
        }
        try {
            context.contentResolver.openOutputStream(place, "wt")!!.use { it.write(call.getString("text")!!.toByteArray()) }
            call.resolve(JSObject().put("saved", true))
        } catch (t: Throwable) {
            Log.e(TAG, "save error=${t.javaClass.simpleName}")
            call.reject("The file was not saved.")
        }
    }

    /** Opens Android's own list of places to send a text file. Only text is ever sent this way. */
    @PluginMethod
    fun shareText(call: PluginCall) {
        val text = call.getString("text") ?: return call.reject("No text was given.")
        try {
            shared().deleteRecursively()   // the copy from last time
            shared().mkdirs()
            val file = File(shared(), File(call.getString("name") ?: "").name.ifBlank { "transcript.txt" })
            file.writeText(text)
            val place = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
            val send = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_STREAM, place)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            send.clipData = ClipData.newRawUri("", place)   // carries the permission through the list
            activity.startActivity(Intent.createChooser(send, null))
            call.resolve()
        } catch (t: Throwable) {
            Log.e(TAG, "share error=${t.javaClass.simpleName}")
            call.reject("It could not be sent. Download it instead.")
        }
    }

    /** The recording was deleted, so the copy made for sending goes too. */
    @PluginMethod
    fun forgetShared(call: PluginCall) { shared().deleteRecursively(); call.resolve() }

    private fun shared() = File(context.cacheDir, "shared")

    private var sound: OutputStream? = null   // the sound file being saved, and where it is; touched only on tape
    private var soundPlace: Uri? = null

    /** Opens the "save as" screen for a sound file. After saved=true the page sends soundPiece()s, then closeSound(). */
    @PluginMethod
    fun openSound(call: PluginCall) {
        // Android adds a second ending to the name when the type is not the one it knows for .wav, so it is asked.
        val type = MimeTypeMap.getSingleton().getMimeTypeFromExtension("wav") ?: "audio/x-wav"
        val ask = Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType(type).putExtra(Intent.EXTRA_TITLE, call.getString("name", "recording.wav"))
        try {
            startActivityForResult(call, ask, "soundPlaceChosen")
        } catch (t: Throwable) {
            Log.e(TAG, "sound error=${t.javaClass.simpleName}")
            call.reject("This phone could not open the save screen.")
        }
    }

    @ActivityCallback
    fun soundPlaceChosen(call: PluginCall?, result: ActivityResult) {
        val place = result.data?.data
        if (call == null) return
        if (result.resultCode != Activity.RESULT_OK || place == null) {
            call.resolve(JSObject().put("saved", false))
            return
        }
        tape.execute {
            try {
                endSound(false)   // one left open when the page was closed half way
                soundPlace = place
                sound = context.contentResolver.openOutputStream(place, "wt")!!
                call.resolve(JSObject().put("saved", true))
            } catch (t: Throwable) {
                Log.e(TAG, "sound error=${t.javaClass.simpleName}")
                endSound(false)
                call.reject(NOT_SAVED)
            }
        }
    }

    /** wav: the next piece of the file, as base64. */
    @PluginMethod
    fun soundPiece(call: PluginCall) = tape.execute {
        try {
            sound!!.write(Base64.decode(call.getString("wav")!!, Base64.DEFAULT))
            call.resolve()
        } catch (t: Throwable) {
            Log.e(TAG, "sound error=${t.javaClass.simpleName}")
            call.reject(NOT_SAVED)
        }
    }

    /** whole: true when every piece was sent. Otherwise the unfinished file is deleted. */
    @PluginMethod
    fun closeSound(call: PluginCall) = tape.execute {
        if (endSound(call.getBoolean("whole", false) == true)) call.resolve() else call.reject(NOT_SAVED)
    }

    private fun endSound(whole: Boolean): Boolean {
        val place = soundPlace ?: return !whole
        val closed = try { sound?.close(); true } catch (t: Throwable) { false }
        sound = null
        soundPlace = null
        if (whole && closed) return true
        try { DocumentsContract.deleteDocument(context.contentResolver, place) } catch (t: Throwable) {
            Log.e(TAG, "sound left error=${t.javaClass.simpleName}")
        }
        return !whole
    }

    @PluginMethod
    fun keepAwake(call: PluginCall) {
        val on = call.getBoolean("on", false) == true
        activity.runOnUiThread {
            val flag = WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
            if (on) activity.window.addFlags(flag) else activity.window.clearFlags(flag)
            call.resolve()
        }
    }

    override fun handleOnDestroy() {
        worker.execute { recognizer?.release(); recognizer = null }
        worker.shutdown()
        tape.execute { endSound(false) }
        tape.shutdown()
    }

    private companion object {
        const val TAG = "Saurara"
        const val RATE = 16000
        const val MAX_SECONDS = 40
        const val PIECE_BYTES = RATE * 2 * 30
        const val NOT_SAVED = "The sound was not saved. The phone may be full."
        const val SPARE_BYTES = 50L * 1024 * 1024
        const val ASSETS = "model/omnilingual-ctc-300m"
        // The same model and id as app/dev-server/server.py and evaluation/evaluate.py.
        const val REVISION = "6abf1ece20cd2308bdb7d13cd78ec1c44fa4c094"
        const val MODEL_ID = "csukuangfj/sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12@$REVISION"
    }
}
