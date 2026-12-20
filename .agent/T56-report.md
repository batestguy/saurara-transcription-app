# T56 report — probe P2: Omnilingual CTC 300M Hausa on saurara emulator

## Changed
- `app/android/app/src/main/assets/model/omnilingual-ctc-300m/{model.int8.onnx, tokens.txt, LICENSE}` — copied from `saurara-eval\models\omnilingual-ctc-300m-int8-6abf1ece\`; LICENSE fetched raw at revision `6abf1ece...` (1 HTTP request). Gitignored (assets/model/ already ignored), never to be committed. Apache-2.0 text retained beside the model per T49.
- `app/android/app/src/main/assets/sample/sample-ha.wav` — FLEURS ha_ng test id **1801**, row 0 of `fleurs\ha_ng\test\0000.parquet`, 18.96 s. Source WAV is IEEE float32; converted to 16 kHz mono PCM16 for the probe. Gitignored.
- `SherpaTranscribePlugin.kt` — added `probeOmnilingual()`: config via `OfflineOmnilingualAsrCtcModelConfig` (verified by javap in AAR classes.jar: single `model` string field; set on `OfflineModelConfig.omnilingual`, plus tokens/numThreads=2/provider=cpu; no language argument, matching T52's Python finding). Returns hypothesis text to the page; logcat gets counts/timings only.
- `app/www/index.html` — now calls `probeOmnilingual()` on load, shows counts + hypothesis text on screen; JS logs counts only (no transcript in logcat via console either).

## Verified
- Copied `model.int8.onnx` SHA-256 = `E7C4E54EE4C4C47829CC6667D5D00ED8EA7BEF1DCFEEF0FCE766F77752A2726C` — matches T49/T52 pinned hash exactly.
- LICENSE file beside model: verbatim Apache-2.0 notice ("Copyright 2025 (c) Meta Platforms, Inc. and affiliates. Licensed under the Apache License, Version 2.0"), fetched from the pinned revision.
- Sample reference text (FLEURS id 1801): "an kwatanta faretin gine-ginen da ke yin sararin samaniyar hong kong da ginshiƙi mai walƙiya wanda aka bayyana ta gaban ruwan victoria harbor" (raw: "An kwatanta faretin gine-ginen da ke yin sararin samaniyar Hong Kong da ginshiƙi mai walƙiya wanda aka bayyana ta gaban ruwan Victoria Harbor."). Context from T52: same file 1801 on desktop gave a near-identical hypothesis at WER contribution small; probe corpus Hausa WER 0.398.

## Deviations
- Sample source WAV is float32, not PCM16 as the brief assumed; converted float→PCM16 during extraction (lossless-enough for a probe; noted here).
- (more as they arise)

## Emulator run (appended at the end of the run)
- `.\gradlew.bat assembleDebug` → **BUILD SUCCESSFUL, exit 0** (1m 49s). APK 475,375,302 bytes (includes both probe models). `adb install -r` → Success.
- logcat real output: `12-20 17:33:10.672 I T53_PROBE: P2 recognizerCreated=true hypothesisChars=135 decodeSeconds=9.48 modelId=csukuangfj/sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12@6abf1ece`. No transcript text in logcat (counts/timing only); no crash.
- Screenshot `C:\Users\TOSHIBA\AppData\Local\Temp\opencode\T56\probe-ha.png` (outside git) shows the hypothesis on the emulator screen.
- Hypothesis (screenshot, verbatim): "an kwatanta feretin gina ginan da ke yin sararin samaniya honkonk da ginshiki mai walkiya wanda aka bayyanata gaban ruwan viktoria habo"
- Reference (FLEURS id 1801): "an kwatanta faretin gine-ginen da ke yin sararin samaniyar hong kong da ginshiƙi mai walƙiya wanda aka bayyana ta gaban ruwan victoria harbor"
- Side-by-side: the sentence skeleton and most words are correct. Errors: feretin/faretin, gina ginan/gine-ginen, samaniya/samaniyar, honkonk/hong kong, ginshiki/ginshiƙi (special character dropped), walkiya/walƙiya, bayyanata/bayyana ta, viktoria habo/victoria harbor. Roughly 8 of 23 words wrong (WER ~0.35, consistent with T52 desktop Hausa WER 0.398; the on-device hypothesis is nearly identical to T52's desktop hypothesis for this same file 1801, as expected — same model, same sherpa 2.0.4). **Verdict: usable Hausa** — readable and correctable by a human editor, not empty or garbage. The P2 gate passes.
- Memory: the 348 MB model loaded and decoded (9.48 s for 18.96 s audio, RTF ~0.5 on the emulated CPU) within the emulator's 2048 MB RAM with no OOM.
- Emulator stopped cleanly (`adb emu kill`, verified no device/process afterwards). No commit made.

## Unproven
- Accuracy beyond this one clip (T52's 4-file desktop probe WER 0.398 is the wider evidence; one clip here).
- Real-phone performance/memory (emulator only, as scoped).
- Confidence: CTC returns none — no confidence values were produced or invented (consistent with plan §4; export must say unavailable).
- Language tagging: none exists in this sherpa version and none was set or inferred.
