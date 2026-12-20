# T57 report — probe P3: opus-mt-ha-en offline translation on saurara emulator

## Changed
- `app/TRANSLATION-PIN.md` — model source/licence, runner library+licence, tokenizer approach, export record with sizes+sha256.
- `app/android/app/build.gradle` — added `onnxruntime-android:1.32.0` (declared before sherpa AAR) + `packaging.jniLibs.pickFirsts` for `libonnxruntime.so` (all ABIs).
- `app/android/app/src/main/jniLibs/{x86_64,arm64-v8a}/libonnxruntime.so` — copies of ORT 1.32.0's library (project jniLibs take precedence in the merge; gitignored by `*.so`).
- `app/android/app/src/main/assets/translation/{encoder_model.onnx, decoder_model.onnx, source-vocab.tsv, target-vocab.tsv}` — local int8 ONNX export + tokenizer tables, gitignored, never committed.
- `SherpaTranscribePlugin.kt` — added `probeTranslate()` + `MarianTranslator` (Kotlin unigram Viterbi tokenizer from dumped SPM tables; ORT encoder pass + full-prefix greedy decoder loop; decoder start token 58088, EOS 0). Logs counts/timing only.
- `app/www/index.html` — calls `probeTranslate()`, shows English on screen, logs counts only.

## Verified
- No ready ONNX export exists for opus-mt-ha-en (Xenova repo absent; HF search: only Helsinki originals + CTranslate2 conversions). Local export route used per brief.
- Export chain works: pinned checkpoint → safetensors → optimum ONNX → int8 (encoder sha256 `6600a28c...b477911`, decoder `d3774b9d...85b1ab`). Python fp32 reference translation obtained (138 chars).
- Tokenizer tables verified offline: SPM encoding of the test sentence via the dumped tables reproduces HF reference input ids exactly (38 ids incl. EOS).
- `.\gradlew.bat assembleDebug` → **BUILD SUCCESSFUL, exit 0** (after 3 fixes: LongBuffer tensor overload — no Object+shape overload exists; duplicate `libonnxruntime.so` from two AARs — pickFirsts; wrong copy initially picked — sherpa's older ORT lacks `OrtGetApiBase`, fixed by project jniLibs copies; ORT Result iteration yields Map.Entry — fixed `.value` cast).
- On emulator: install Success; logcat `P3 translatorReady=true englishChars=87 decodeSeconds=30.43 inputTokens=38 outputTokens=64 modelId=Helsinki-NLP/opus-mt-ha-en@71a171f8 (local ONNX int8 export, Apache-2.0)`. No text in logcat. Screenshot `T57\probe-en.png` (outside git) shows on-device English: "The construction of the universe was described as the ark of the universe and its first".
- vs fp32 reference ("The building of the universe was described as the beginning of the largest size of the largest size of it, with its roots revealed before the water of Ballas."): first clause faithful; int8 greedy decoding diverges ("ark") and stops early (EOS at token 64 vs 37-token complete reference). Input to both was the P2 ASR hypothesis text (itself imperfect Hausa).

## Deviations
- Optimum 2.1 exported a non-merged decoder (no KV cache); Kotlin loop re-runs the full decoder prefix each step — fine at probe scale (30 s on emulator), wasteful at length; merged-decoder export needs `accelerate`/postprocessing (not installed; noted for later).
- Machine's stored HF token is expired: downloads ran anonymously via a scratch `HF_HOME` override (no credential files touched).
- Checkpoint needed bin→safetensors conversion (legacy format, shared embeddings) before optimum/transformers would load it on torch-only.
- Steps ran over the brief's ~25 soft stop after English appeared partway; two further known-fix cycles (native lib selection, Result entry cast) were completed rather than stopping mid-diagnosis. No further cycles after English appeared.

## Unproven
- Translation completeness/quality at int8: output truncated at 87 chars vs 138-char fp32 reference. Whether fp32 ONNX, beam search, or merged-decoder KV cache fixes this is untested. **Plain verdict: the English is sensible and shows the gist — correct enough to show a person the start of the sentence, but incomplete; do not present int8 output as a finished translation.**
- Generic tokenizer: Viterbi matched Python on this one ASCII sentence; 483 SPM pieces absent from vocab.json were dropped (chars needing them fall back to <unk>); untested on accented Hausa (ƙ, ɓ, ɗ) text.
- Sherpa P1/P2 probes under the now-merged ORT 1.32 `libonnxruntime.so`: not re-run in this ticket — must be re-verified before the combined app uses both stacks.
- Real-phone speed/memory (30.4 s for one sentence on the emulator CPU; phone gate remains). The speech recognizer was not resident during this probe (separate calls/process runs), so combined RAM use is untested.
- No commit made (per brief).
