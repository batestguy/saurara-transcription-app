# Saurara app

## Browser version (current way of working, 22 Dec 2026)

From the repo root, then open <http://localhost:8765> in Chrome (phone view: F12, then Ctrl+Shift+M):

```
& ".local\saurara-eval\venv\Scripts\python.exe" app/dev-server/server.py
```

Short overview for the NGO: `../docs/architecture.html`.

`www/` holds the screens the APK will also load. `dev-server/server.py` stands in for the phone's
speech engine, using the pinned Omnilingual model under `.local/`. Recordings are kept in the
browser's own storage; clearing site data deletes them. Each part of a transcript can be played,
corrected and ticked as checked; the model's original text is kept unchanged. Not connected yet: the helper team
(clean-up, translation), training upload, the native plugin. `www/probe-translate.html` is the old
P3 probe page and works only inside the APK.

# Native shell — probe P1 record

The emulator is no longer used (`DECISIONS.md` §16); the emulator steps below are history. The
build commands still apply.

Capacitor 9.2.0 shell (appId `ng.saurara.prototype`) with one temporary native
plugin method, `SherpaTranscribe.probeSherpa()`, which creates an offline
sherpa-onnx recognizer from the local Whisper-base test model and recognizes
one short sample clip, returning counts only (`{recognizerCreated,
sampleChars, modelId}`). Transcript text is never logged or displayed.

Probe P1 result (20 Dec 2026): **passed** on the `saurara` x86_64 emulator —
`recognizerCreated=true`, `sampleChars=107`. See `.agent/T53-report.md`.

## Environment (pinned)

- Node v24.15.0. Use the full npm path — plain `npm` on this machine resolves
  to a silent stub: `& "$env:ProgramFiles\nodejs\npm.cmd" ...` and
  `& "$env:ProgramFiles\nodejs\npx.cmd" ...`.
- Gradle must run on JDK 21+: `$env:JAVA_HOME="D:\Android\android-studio\jbr"`
  (OpenJDK 25 bundled with Android Studio). The JDK on PATH (17) is too old.
- `ANDROID_HOME=D:\Android\Sdk`, `ANDROID_AVD_HOME=D:\Android\.android\avd`.

## Local-only files (gitignored — never commit)

- `android/app/libs/sherpa-onnx-2.0.4.aar` — pinned engine, see `SHERPA-PIN.md`.
- `android/app/src/main/assets/model/` — Whisper-base sherpa export
  (encoder/decoder/tokens). **Local probe only, licence `to check` — never bundle.**
- `android/app/src/main/assets/sample/sample-en.wav` — 6.6 s test clip.

## Build and run (exact commands, fresh PowerShell)

```
# 1. Start the emulator (background; cold boot ~3-4 min)
& "$env:ANDROID_HOME\emulator\emulator.exe" -avd saurara -no-window -no-audio
& "$env:ANDROID_HOME\platform-tools\adb.exe" wait-for-device
& "$env:ANDROID_HOME\platform-tools\adb.exe" shell getprop sys.boot_completed   # -> 1

# 2. Sync web assets and build
cd app
& "$env:ProgramFiles\nodejs\npx.cmd" cap sync android
$env:JAVA_HOME="D:\Android\android-studio\jbr"
cd android
.\gradlew.bat assembleDebug                                                     # exit 0

# 3. Install, launch, read the probe result (~26 s recognition on the emulator)
& "$env:ANDROID_HOME\platform-tools\adb.exe" install -r app\build\outputs\apk\debug\app-debug.apk
& "$env:ANDROID_HOME\platform-tools\adb.exe" logcat -c
& "$env:ANDROID_HOME\platform-tools\adb.exe" shell am start -n ng.saurara.prototype/.MainActivity
Start-Sleep -Seconds 45
& "$env:ANDROID_HOME\platform-tools\adb.exe" logcat -d | Select-String T53_PROBE
# expect: recognizerCreated=true  sampleChars=107  modelId=csukuangfj/sherpa-onnx-whisper-base@bb53ee20 (local probe only, licence to check)

# 4. Screenshot (kept outside git) and stop the emulator cleanly
& "$env:ANDROID_HOME\platform-tools\adb.exe" exec-out screencap -p > $env:TEMP\t53-probe.png
& "$env:ANDROID_HOME\platform-tools\adb.exe" emu kill

# 5. Check nothing heavy is staged by accident
git status --short --untracked-files=all -- app   # no .onnx/.wav/.so/.aar/node_modules/build outputs
```

Fresh-clone setup (once): `npm install` in `app/`, then `npx cap sync android`
after restoring the local-only files above from `SHERPA-PIN.md` (engine) and
the cached model snapshot (test model).

Notes: `gradle-wrapper.properties` raises the wrapper download timeout
(`networkTimeout=180000`, `retries=3`) because this machine's connection to
services.gradle.org times out at the generated 10 s default. AGP 9.4 provides
built-in Kotlin support — do not apply `org.jetbrains.kotlin.android`
explicitly (it fails with a duplicate `kotlin` extension error).
