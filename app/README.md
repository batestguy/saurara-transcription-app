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
corrected and ticked as checked; the model's original text is kept unchanged. Sharing for training works only in the phone app.
"Send corrected text" shows only in browsers that can send files.

**On a drawn phone:** http://localhost:8765/phone. For the English page also start the helper, and once make the samples:

```
.local\saurara-eval\venv\Scripts\python.exe app/dev-server/make_samples.py
.local\saurara-agent-spike\venv\Scripts\python.exe app/helper-server/server.py
```

The helper starts with stored sample answers only (no key, no cost). `--live --max-usd 0.50` makes real DeepSeek calls.
On a phone the English comes from the online helper, below.

## Phone app (Android, 64-bit)

`www/js/engine.js` is the only file that differs in behaviour; on a phone it calls
`SherpaTranscribePlugin.kt`. Needs the local-only files `android/app/libs/sherpa-onnx-2.0.4.aar`
(`SHERPA-PIN.md`) and `android/app/src/main/assets/model/omnilingual-ctc-300m/` (`model.int8.onnx`,
`tokens.txt`, `LICENSE`). PowerShell, from `app/`:

```
$env:JAVA_HOME="D:\Android\android-studio\jbr"; $env:ANDROID_HOME="D:\Android\Sdk"
& "$env:ProgramFiles\nodejs\npx.cmd" cap sync android
cd android; .\gradlew.bat assembleRelease
& "$env:ANDROID_HOME\platform-tools\adb.exe" install -r app\build\outputs\apk\release\app-release.apk
& "$env:ANDROID_HOME\platform-tools\adb.exe" logcat -s Saurara   # counts and timings only
```

The release build is signed with the key in `.local/keys/` (`release.properties` and the `.p12` file). Keep a copy
somewhere safe: without it, installed apps can never be updated.

## Put the English helper online (Cloudflare, free plan)

`helper-online/` holds the online helper. Free tests: `node app/helper-online/test.mjs team`, and `doors` against
`wrangler dev`. Wrangler 4.177.0 is installed in `.local/wrangler/`. From `app/helper-online/`, signed in with `wrangler login`:

```
wrangler d1 create saurara-helper                 # put the id it prints in wrangler.jsonc
wrangler d1 execute saurara-helper --remote --file schema.sql
wrangler deploy                                   # put the address it prints in www/js/engine.js (HELPER)
wrangler secret put DEEPSEEK_API_KEY              # typed in, never in a file
node codes.mjs "Name of the NGO" 2.50             # prints a code and the SQL that registers it
wrangler d1 execute saurara-helper --remote --command "<that SQL>"
```

Switch a code off: `UPDATE codes SET on_now = 0 WHERE name = '...'`. See spending: `SELECT name, spent, max_usd FROM codes`.
`TOTAL_MAX_USD` in `wrangler.jsonc` caps all codes together.

### Open sharing for training

Needs a **private** Hugging Face dataset whose `.gitattributes` has `*.json filter=lfs diff=lfs merge=lfs -text`, and a fine-grained token that
may write to that dataset only. Put `owner/name` in `HF_DATASET` (`wrangler.jsonc`), run `schema.sql` again, `wrangler secret put HF_TOKEN`, deploy.
Free test: `wrangler dev` with `--var HF_URL:http://127.0.0.1:8793 --var HF_TOKEN:stand-in-token --var HF_DATASET:jjmb/test --var SHARE_MAX_GB:0.002`, then `node test-share.mjs`.

# Native shell — probe P1 record

The emulator is no longer used (`DECISIONS.md` §16); the emulator steps below are history. The
build commands above replace the ones below, and the probe code was removed on 29 December 2026.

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
