# Sherpa-onnx pin (probe P1, pinned 20 Dec 2026)

- Version: **v2.0.4** (upstream tag `v2.0.4`, release "v2.0.4")
- Android AAR: https://github.com/k2-fsa/sherpa-onnx/releases/download/v2.0.4/sherpa-onnx-2.0.4.aar
  - File: `sherpa-onnx-2.0.4.aar` (58,117,176 bytes), placed at `app/android/app/libs/sherpa-onnx-2.0.4.aar` (gitignored, never committed)
  - SHA-256: `1A0408DD0B315E20C2F7A340476C56E5581E923F44E0DC38E9F7750640905EFC`
  - Contents verified 20 Dec 2026: `classes.jar` (Kotlin API `com.k2fsa.sherpa.onnx.*`, incl. `OfflineRecognizer`, `OfflineWhisperModelConfig`) and `jni/` native libraries for `x86_64`, `arm64-v8a`, `armeabi-v7a`, `x86` (`libonnxruntime.so`, `libsherpa-onnx-jni.so`, c-api/cxx-api). The identical `.so` set is also published as `sherpa-onnx-v2.0.4-android.tar.bz2` (SHA-256 `F173FD0253ABA5A2258816A72DC2789E34F9A7AC27D29994E347ADB9BDFE7305`).
- Licence: **Apache-2.0** — upstream repository `LICENSE` at tag v2.0.4 is the Apache License 2.0 text (checked 20 Dec 2026). Passes the project licence gate.
- Build wiring: `implementation files("libs/sherpa-onnx-2.0.4.aar")` in `app/android/app/build.gradle`; `abiFilters 'x86_64', 'arm64-v8a'` so only this probe's emulator ABI and the phone ABI are packaged.
- Re-pin procedure: re-download from the URL above, confirm SHA-256, replace the file in `libs/`, update this file. Never commit the AAR.
