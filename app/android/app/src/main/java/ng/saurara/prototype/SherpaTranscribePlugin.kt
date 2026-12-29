package ng.saurara.prototype

import android.app.Activity
import android.content.Intent
import android.util.Base64
import android.util.Log
import android.view.WindowManager
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import com.k2fsa.sherpa.onnx.OfflineModelConfig
import com.k2fsa.sherpa.onnx.OfflineOmnilingualAsrCtcModelConfig
import com.k2fsa.sherpa.onnx.OfflineRecognizer
import com.k2fsa.sherpa.onnx.OfflineRecognizerConfig
import java.io.File
import java.io.IOException
import java.util.concurrent.Executors

/**
 * What the pages need from the phone: speech to text, saving a text file, keeping the screen on.
 * Called only from app/www/js/engine.js. The log gets counts and timings, never sound or text.
 */
@CapacitorPlugin(name = "SherpaTranscribe")
class SherpaTranscribePlugin : Plugin() {
    private val worker = Executors.newSingleThreadExecutor()   // one decode at a time, in order
    private var recognizer: OfflineRecognizer? = null          // touched only on the worker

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
    }

    private companion object {
        const val TAG = "Saurara"
        const val RATE = 16000
        const val MAX_SECONDS = 40
        const val SPARE_BYTES = 50L * 1024 * 1024
        const val ASSETS = "model/omnilingual-ctc-300m"
        // The same model and id as app/dev-server/server.py and evaluation/evaluate.py.
        const val REVISION = "6abf1ece20cd2308bdb7d13cd78ec1c44fa4c094"
        const val MODEL_ID = "csukuangfj/sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12@$REVISION"
    }
}
