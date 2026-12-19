# T5 Report — Android build path, Phases 3–5 + ODK (Phase 9)

## Changed
- Researched Capacitor, sherpa-onnx, foreground service, audio, storage, Opus-MT Hausa, exports, ODK intent in primary docs (≤25 fetches).

## Verified (accessed 2026-12-17)
- **Capacitor 9**: Node 24+, Android Studio 2026.1.4+, SDK API 26+; target SDK locked per major (9.x→37, 8.x→36, 7.x→35). https://capacitorjs.com/docs/getting-started/environment-setup ; https://capacitorjs.com/docs/android/setting-target-sdk
- **sherpa-onnx Android**: JNI `.so` (prebuilt releases for Windows) or built AAR (`SherpaOnnxAar`); samples: `SherpaOnnxVadAsr`, `SherpaOnnxSpeakerDiarization`, forced-alignment word times. https://k2-fsa.github.io/sherpa/onnx/android/build-sherpa-onnx.html ; https://raw.githubusercontent.com/k2-fsa/sherpa-onnx/master/android/README.md
- **Foreground service**: API 34+ needs declared type + permission; `microphone` needs granted RECORD_AUDIO; `mediaProcessing`/`dataSync` capped 6h/24h (target 35+, `onTimeout`→stopSelf), timer resets on foreground. Android 13+ Task-Manager Stop kills whole app, no callback. https://developer.android.com/develop/background-work/services/fgs/service-types ; /timeout ; /handle-user-stopping
- **Audio (INFERENCE)**: decode imports natively (MediaExtractor/MediaCodec) to 16 kHz mono PCM; Silero VAD expects 16000 Hz. https://k2-fsa.github.io/sherpa/onnx/vad/index.html
- **Storage**: `@capacitor-community/sqlite` uses SQLCipher even unencrypted (export note), pinned web deps, Android quirks; alternative native Room in plugin. https://raw.githubusercontent.com/capacitor-community/sqlite/master/README.md
- **Translation**: `Helsinki-NLP/opus-mt-ha-en` exists, Marian, Apache-2.0; CTranslate2 converts OPUS-MT (Python shown, no Android guide fetched) — **blocker risk: no ready phone runner verified**. https://huggingface.co/Helsinki-NLP/opus-mt-ha-en ; https://opennmt.net/CTranslate2/guides/opus_mt.html
- **Exports**: ATLAS.ti imports VTT/SRT natively; MAXQDA help lists VTT/SRT. https://doc.atlasti.com/ManualWin.v9/Transcription/ImportingAutoTranscripts.html ; https://maxqda.com/help/import/transcripts
- **ODK**: `ex:action(extras)` single-field; return `value` extra (text) or ClipData URI + RESULT_OK (audio/file); multi-field via group `body::intent`. https://docs.getodk.org/collect-external-apps/

## Deviations
- Shell denied; progress via edits. NVivo/docx/pdf-lib from snippets only.

## Unproven
- ASR word timestamps/confidences API; plain-HTML Capacitor path; recording plugin vs AudioRecord; Android 13+ storage/notification permissions; restart-after-death/swipe-away; NVivo TSV official spec; ha-en speed/size on 4 GB phone; sherpa/Hausa model licences.
