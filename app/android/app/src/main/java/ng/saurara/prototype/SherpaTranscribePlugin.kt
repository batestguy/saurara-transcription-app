package ng.saurara.prototype

import android.util.Log
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.k2fsa.sherpa.onnx.OfflineModelConfig
import com.k2fsa.sherpa.onnx.OfflineRecognizer
import com.k2fsa.sherpa.onnx.OfflineOmnilingualAsrCtcModelConfig
import com.k2fsa.sherpa.onnx.OfflineRecognizerConfig
import com.k2fsa.sherpa.onnx.OfflineWhisperModelConfig
import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import java.io.ByteArrayOutputStream
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder

/**
 * TEMPORARY probe P1 (T53): create an offline sherpa-onnx recognizer from the
 * local Whisper-base test model in assets/model, run one short sample clip
 * from assets/sample, return counts only. Transcript text is never logged
 * or returned beyond its character count.
 */
@CapacitorPlugin(name = "SherpaTranscribe")
class SherpaTranscribePlugin : Plugin() {

    @PluginMethod
    fun probeSherpa(call: PluginCall) {
        Thread {
            try {
                val result = runProbe()
                call.resolve(result)
            } catch (t: Throwable) {
                Log.e(TAG, "probe failed: ${t.javaClass.simpleName}")
                call.reject("probe failed: ${t.message}")
            }
        }.start()
    }

    private fun runProbe(): JSObject {
        val whisper = OfflineWhisperModelConfig().apply {
            encoder = "model/base-encoder.int8.onnx"
            decoder = "model/base-decoder.int8.onnx"
            language = "en"
            task = "transcribe"
        }
        val modelConfig = OfflineModelConfig().apply {
            this.whisper = whisper
            tokens = "model/base-tokens.txt"
            numThreads = 2
            provider = "cpu"
        }
        val config = OfflineRecognizerConfig().apply {
            this.modelConfig = modelConfig
        }
        val recognizer = OfflineRecognizer(context.assets, config)
        val created = true
        val samples = readWavAsset("sample/sample-en.wav")
        var sampleChars = 0
        recognizer.createStream().use { stream ->
            stream.acceptWaveform(samples, 16000)
            recognizer.decode(stream)
            val text = recognizer.getResult(stream).text ?: ""
            sampleChars = text.length
        }
        recognizer.release()
        val modelId = "csukuangfj/sherpa-onnx-whisper-base@bb53ee20 (local probe only, licence to check)"
        Log.i(TAG, "recognizerCreated=$created sampleChars=$sampleChars modelId=$modelId")
        return JSObject().apply {
            put("recognizerCreated", created)
            put("sampleChars", sampleChars)
            put("modelId", modelId)
        }
    }

    @PluginMethod
    fun probeOmnilingual(call: PluginCall) {
        Thread {
            try {
                val result = runOmnilingualProbe()
                call.resolve(result)
            } catch (t: Throwable) {
                Log.e(TAG, "omnilingual probe failed: ${t.javaClass.simpleName}")
                call.reject("omnilingual probe failed: ${t.message}")
            }
        }.start()
    }

    /**
     * TEMPORARY probe P2 (T56): create an offline recognizer from the
     * Omnilingual CTC 300M int8 model in assets/model/omnilingual-ctc-300m,
     * decode assets/sample/sample-ha.wav, return the hypothesis text to the
     * page. Logcat gets counts/timings only — never the transcript text.
     * No language argument exists in this sherpa version; none is set.
     */
    private fun runOmnilingualProbe(): JSObject {
        val omnilingual = OfflineOmnilingualAsrCtcModelConfig(
            "model/omnilingual-ctc-300m/model.int8.onnx"
        )
        val modelConfig = OfflineModelConfig().apply {
            this.omnilingual = omnilingual
            tokens = "model/omnilingual-ctc-300m/tokens.txt"
            numThreads = 2
            provider = "cpu"
        }
        val config = OfflineRecognizerConfig().apply {
            this.modelConfig = modelConfig
        }
        val recognizer = OfflineRecognizer(context.assets, config)
        val created = true
        val samples = readWavAsset("sample/sample-ha.wav")
        var hypothesis = ""
        var decodeSeconds = 0.0
        recognizer.createStream().use { stream ->
            stream.acceptWaveform(samples, 16000)
            val t0 = System.nanoTime()
            recognizer.decode(stream)
            decodeSeconds = (System.nanoTime() - t0) / 1_000_000_000.0
            hypothesis = recognizer.getResult(stream).text ?: ""
        }
        recognizer.release()
        val modelId =
            "csukuangfj/sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12@6abf1ece"
        Log.i(
            TAG,
            "P2 recognizerCreated=$created hypothesisChars=${hypothesis.length} " +
                "decodeSeconds=${"%.2f".format(decodeSeconds)} modelId=$modelId"
        )
        return JSObject().apply {
            put("recognizerCreated", created)
            put("hypothesisChars", hypothesis.length)
            put("hypothesisText", hypothesis)
            put("decodeSeconds", Math.round(decodeSeconds * 100.0) / 100.0)
            put("modelId", modelId)
        }
    }

    /** Minimal PCM16 mono 16 kHz WAV reader for the probe sample. */
    private fun readWavAsset(path: String): FloatArray {
        val bytes = context.assets.open(path).use { input ->
            val out = ByteArrayOutputStream()
            input.copyTo(out)
            out.toByteArray()
        }
        var dataStart = -1
        var i = 12
        while (i + 8 <= bytes.size) {
            val chunkId = String(bytes, i, 4, Charsets.US_ASCII)
            val chunkSize = ByteBuffer.wrap(bytes, i + 4, 4).order(ByteOrder.LITTLE_ENDIAN).int
            if (chunkId == "data") { dataStart = i + 8; break }
            i += 8 + chunkSize + (chunkSize % 2)
        }
        require(dataStart >= 0) { "no data chunk in WAV" }
        val count = (bytes.size - dataStart) / 2
        val samples = FloatArray(count)
        val buf = ByteBuffer.wrap(bytes, dataStart, count * 2).order(ByteOrder.LITTLE_ENDIAN)
        for (n in 0 until count) {
            samples[n] = buf.short.toInt() / 32768f
        }
        return samples
    }

    // ---------------- Probe P3 (T57): Marian translation via ONNX Runtime ----------------

    @PluginMethod
    fun probeTranslate(call: PluginCall) {
        Thread {
            try {
                call.resolve(runTranslateProbe())
            } catch (t: Throwable) {
                Log.e(TAG, "translate probe failed: ${t.javaClass.simpleName}")
                call.reject("translate probe failed: ${t.message}")
            }
        }.start()
    }

    private fun runTranslateProbe(): JSObject {
        val t0 = System.nanoTime()
        val translator = MarianTranslator(context.assets, context.cacheDir)
        val english = translator.translate(HAUSA_TEST)
        val seconds = (System.nanoTime() - t0) / 1_000_000_000.0
        val modelId = "Helsinki-NLP/opus-mt-ha-en@71a171f8 (local ONNX int8 export, Apache-2.0)"
        Log.i(
            TAG,
            "P3 translatorReady=true englishChars=${english.length} " +
                "decodeSeconds=${"%.2f".format(seconds)} inputTokens=${translator.lastInputTokenCount} " +
                "outputTokens=${translator.lastOutputTokenCount} modelId=$modelId"
        )
        return JSObject().apply {
            put("translatorReady", true)
            put("englishText", english)
            put("englishChars", english.length)
            put("decodeSeconds", Math.round(seconds * 100.0) / 100.0)
            put("inputTokens", translator.lastInputTokenCount)
            put("outputTokens", translator.lastOutputTokenCount)
            put("modelId", modelId)
        }
    }

    companion object {
        private const val TAG = "T53_PROBE"
        // The exact Hausa sentence the P2 probe produced on-device (see T56 report).
        private const val HAUSA_TEST =
            "an kwatanta feretin gina ginan da ke yin sararin samaniya honkonk " +
                "da ginshiki mai walkiya wanda aka bayyanata gaban ruwan viktoria habo"
    }
}

/**
 * Minimal unigram (SentencePiece-style) tokenizer driven by dumped
 * (id, score, piece) tables, plus a greedy Marian encoder/decoder runner
 * on ONNX Runtime. Probe-grade: metaspace pre-tokenization + Viterbi.
 */
private class MarianTranslator(
    private val assets: android.content.res.AssetManager,
    private val cacheDir: File
) {
    var lastInputTokenCount = 0
    var lastOutputTokenCount = 0

    private fun loadVocab(asset: String): Pair<Map<String, Pair<Int, Float>>, Map<Int, String>> {
        val byPiece = HashMap<String, Pair<Int, Float>>()
        val byId = HashMap<Int, String>()
        assets.open(asset).bufferedReader(Charsets.UTF_8).useLines { lines ->
            for (line in lines) {
                val parts = line.split("\t", limit = 3)
                if (parts.size < 3) continue
                val id = parts[0].toIntOrNull() ?: continue
                val score = parts[1].toFloatOrNull() ?: 0f
                val piece = parts[2].replace("\\t", "\t").replace("\\n", "\n")
                byPiece[piece] = id to score
                byId[id] = piece
            }
        }
        return byPiece to byId
    }

    private fun encode(text: String, byPiece: Map<String, Pair<Int, Float>>): List<Int> {
        val s = "▁" + text.replace(" ", "▁")
        val n = s.length
        val maxLen = byPiece.keys.maxOf { it.length }
        val minScore = byPiece.values.minOf { it.second.toDouble() }
        val best = DoubleArray(n + 1) { Double.NEGATIVE_INFINITY }
        val prevPos = IntArray(n + 1) { -1 }
        val prevId = IntArray(n + 1) { -1 }
        best[0] = 0.0
        for (i in 0 until n) {
            if (best[i] == Double.NEGATIVE_INFINITY) continue
            var matched = false
            val upTo = minOf(maxLen, n - i)
            for (len in 1..upTo) {
                val hit = byPiece[s.substring(i, i + len)] ?: continue
                matched = true
                val sc = best[i] + hit.second
                if (sc > best[i + len]) {
                    best[i + len] = sc; prevPos[i + len] = i; prevId[i + len] = hit.first
                }
            }
            if (!matched) {
                val sc = best[i] + (minScore - 10.0)
                if (sc > best[i + 1]) {
                    best[i + 1] = sc; prevPos[i + 1] = i; prevId[i + 1] = 2 // <unk>
                }
            }
        }
        val out = ArrayList<Int>()
        var cur = n
        while (cur > 0) {
            val id = prevId[cur]
            if (id < 0) break
            out.add(id); cur = prevPos[cur]
        }
        out.reverse()
        out.add(0) // EOS </s>, as in the Python reference tokenization
        return out
    }

    private fun decode(ids: List<Int>, byId: Map<Int, String>): String {
        val sb = StringBuilder()
        for (id in ids) {
            val p = byId[id] ?: continue
            if (p == "<s>" || p == "</s>" || p == "<pad>") continue
            sb.append(p)
        }
        return sb.toString().replace("▁", " ").trim()
    }

    private fun assetFile(asset: String): File {
        val f = File(cacheDir, asset.substringAfterLast('/'))
        if (!f.exists() || f.length() == 0L) {
            assets.open(asset).use { input ->
                f.outputStream().use { out -> input.copyTo(out) }
            }
        }
        return f
    }

    fun translate(hausa: String): String {
        val (srcByPiece, _) = loadVocab("translation/source-vocab.tsv")
        val (_, tgtById) = loadVocab("translation/target-vocab.tsv")
        val inputIds = encode(hausa, srcByPiece)
        lastInputTokenCount = inputIds.size

        val env = OrtEnvironment.getEnvironment()
        val options = OrtSession.SessionOptions().apply { setIntraOpNumThreads(2) }
        val encSession = env.createSession(assetFile("translation/encoder_model.onnx").absolutePath, options)
        val decSession = env.createSession(assetFile("translation/decoder_model.onnx").absolutePath, options)
        try {
            // Encoder pass (once).
            val encHidden: FloatArray
            val encLen = inputIds.size
            run {
                val idsTensor = OnnxTensor.createTensor(
                    env, java.nio.LongBuffer.wrap(inputIds.map { it.toLong() }.toLongArray()), longArrayOf(1, encLen.toLong())
                )
                val maskTensor = OnnxTensor.createTensor(
                    env, java.nio.LongBuffer.wrap(LongArray(encLen) { 1L }), longArrayOf(1, encLen.toLong())
                )
                val inputs = mapOf<String, OnnxTensor>("input_ids" to idsTensor, "attention_mask" to maskTensor)
                val result = encSession.run(inputs)
                try {
                    var fb: java.nio.FloatBuffer? = null
                    for (v in result) {
                        fb = (v.value as OnnxTensor).floatBuffer
                    }
                    val buf = fb!!.duplicate()
                    encHidden = FloatArray(buf.remaining())
                    buf.get(encHidden)
                } finally {
                    result.close()
                    idsTensor.close(); maskTensor.close()
                }
            }
            val hiddenTensor = OnnxTensor.createTensor(
                env,
                java.nio.FloatBuffer.wrap(encHidden.copyOf()),
                longArrayOf(1, encLen.toLong(), 512)
            )
            val encMaskTensor = OnnxTensor.createTensor(
                env, java.nio.LongBuffer.wrap(LongArray(encLen) { 1L }), longArrayOf(1, encLen.toLong())
            )
            try {
                // Greedy decoding: full-prefix decoder each step (probe-scale input).
                val prefix = ArrayList<Int>()
                prefix.add(58088) // Marian decoder start token (<pad>)
                var nextId = -1
                for (step in 0 until 128) {
                    val idsTensor = OnnxTensor.createTensor(
                        env,
                        java.nio.LongBuffer.wrap(prefix.map { it.toLong() }.toLongArray()),
                        longArrayOf(1, prefix.size.toLong())
                    )
                    val inputs = mapOf<String, OnnxTensor>(
                        "encoder_attention_mask" to encMaskTensor,
                        "input_ids" to idsTensor,
                        "encoder_hidden_states" to hiddenTensor
                    )
                    val result = decSession.run(inputs)
                    try {
                        var fb: java.nio.FloatBuffer? = null
                        for (v in result) {
                            fb = (v.value as OnnxTensor).floatBuffer
                        }
                        val buf = fb!!.duplicate()
                        val vocabSize = 58089
                        val offset = (prefix.size - 1) * vocabSize
                        var bestScore = Float.NEGATIVE_INFINITY
                        var bestId = 0
                        val arr = FloatArray(buf.remaining())
                        buf.get(arr)
                        for (j in 0 until vocabSize) {
                            val sc = arr[offset + j]
                            if (sc > bestScore) { bestScore = sc; bestId = j }
                        }
                        nextId = bestId
                    } finally {
                        result.close()
                        idsTensor.close()
                    }
                    if (nextId == 0) break // EOS
                    prefix.add(nextId)
                }
                lastOutputTokenCount = prefix.size - 1
                return decode(prefix, tgtById)
            } finally {
                hiddenTensor.close(); encMaskTensor.close()
            }
        } finally {
            encSession.close(); decSession.close(); options.close()
        }
    }
}
