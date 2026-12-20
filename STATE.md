# STATE.md — the repo's single state note, 20 December 2026 (morning). Read this first; `Saurara.txt` is the spec, `DECISIONS.md` the decisions.

## Where we are

- Phase 0 documents and shared contracts are recorded as in place; `DECISIONS.md` lists the contracts, README, and starter licence audit as done (`DECISIONS.md`, “Status of Phase 0 items”).
- T30 records fixes for B1, S1–S4, S10, O1, and O14; T27 later consolidates the dated Phase 1 licence checks and the current audit counts (`.agent/T30-report.md:5–16`; `.agent/T27-report.md:4–27`).
- Phase 1 has started: its plan has 14 tickets, a test manifest exists, and the baseline scoring report remains in progress (`.agent/T13-phase1-plan.md`; `.agent/T16-report.md`; `.agent/T17-report.md`).
- No Android app code or bake-off score exists yet. The T17 script, help, self-test, compile checks, and Whisper-base model path are proven; the FLEURS smoke run is blocked on network data fetches (`.agent/T17-report.md:25–45`). `evaluation/requirements.txt` pins Python 3.12.13 (`AGENTS.md`, “No code exists yet”; `evaluation/requirements.txt:1`).

## Phase 0 — done and open

- Done: the shared prose contracts and schemas, decisions, README, and starter licence audit are recorded as complete (`DECISIONS.md`, “Status of Phase 0 items”).
- T12 raised S5–S8. The four shared contract files were revised on 19 December, and `DECISIONS.md` section 11 records the decisions (`.agent/T12-report.md`; `.agent/T13-report.md:5–17`; `.agent/T14-report.md:14–23`; `DECISIONS.md`, section 11).
- Missing edit log: an export without `editLog` is invalid; Insights shows a validation error, computes no edit metrics, and does not substitute an empty log (`DECISIONS.md:132`; `.agent/T13-report.md:8`).
- Header fields and language tags: `place`, `interviewer`, and `interviewDate` are optional strings or `null`; `consentRecorded` is required; `languageSetting` is `ha`, `en`, `both`, or `null`; turn `language` is `ha`, `en`, or `mixed` (`DECISIONS.md:128–129`; `.agent/T13-report.md:9–10`).
- Edit types: the closed 1.0 list includes `note` and `header_edit`; a new type requires a minor-version bump to both contracts (`DECISIONS.md:131`; `.agent/T13-report.md:14`).
- Word counts: `wordCount` counts non-empty whitespace-separated text pieces and feeds per-100-word rates, language shares, and edit density; `alignedWordCount` counts word records and feeds word-level confidence. A turn-confidence proxy uses `wordCount` and must be labelled an approximation (`DECISIONS.md:130`; `.agent/T13-report.md:11`).
- Both schemas parse as JSON and pass `jsonschema` 4.26.0 `Draft202012Validator.check_schema` (secretary run, 19 December 2026, about 19:15). This resolves the earlier “validation blocked” note (`.agent/T13-report.md:22–23,33`; `.agent/T14-report.md:38–39`).
- T13 records the 19 December contract tightening for optional findings O2–O11; T14 records the descriptive-only and graceful-queue rules for O13. O12’s later-phase dependency audit remains a later-phase item (`.agent/T12-report.md:115–127`; `.agent/T13-report.md:12–17`; `.agent/T14-report.md:5`).

## Licence gate snapshot

- The audit counts 31 rows: 15 allowed, 0 with a share-alike note, 1 refused, 0 conflict to resolve, and 15 to check. These counts do not approve an unchecked package or checkpoint (`LICENCE-AUDIT.md`, “Closing summary”).
- Whisper base, small, and large-v3 cards were corrected to Apache-2.0; the sherpa-onnx runtime is Apache-2.0. The converted model exports and exact packaged runtime still need their own licence checks (`LICENCE-AUDIT.md` rows 22, 37–40; `.agent/T14-model-licence-notes.md`).
- Silero’s repository licence text is MIT, but coverage of the model weights and exact bundled files remains unconfirmed (`LICENCE-AUDIT.md` row 23; `.agent/T19-vad-licence-note.md`).
- The checked CLEAR Hausa checkpoint is CC-BY-SA-4.0; its required share-alike note is absent, no prebuilt Hausa phone export was found, and conversion is unverified (`LICENCE-AUDIT.md` row 41; `.agent/T14-model-licence-notes.md`).
- The pyannote conversion and exact 3D-Speaker checkpoint remain to check; editor-assigned speaker labels are the fallback (`LICENCE-AUDIT.md` rows 44–45; `.agent/T20-speaker-licence-notes.md`).
- FLEURS and NaijaS2ST are CC-BY-4.0; Common Voice’s exact access route and licence are unresolved; RevAI reverb diarization is refused (`LICENCE-AUDIT.md` rows 43, 52–56; `.agent/T15-dataset-access-notes.md`).

## Phase 1 — in progress

- The 14-ticket plan starts with licences and test data, then baseline scoring; the remaining tickets cover Colab, results, phone measurements, VAD and speaker tests, confidence handling, the bake-off report, and licence consolidation (`.agent/T13-phase1-plan.md`, ticket table).
- The manifest includes only FLEURS Hausa `ha_ng` test and English `en_us` test. Both are read-speech sets. NaijaS2ST has no verified test split and is excluded; mixed speech is not measured; the planned 5–10 mock interviews do not exist. Phase 1 scores therefore are not real-world interview evidence (`evaluation/test-manifest.csv:2–6`; `DECISIONS.md:58–64`).
- Dated notes exist for model, dataset, VAD, and speaker licence checks; some bundle and weight checks remain open (`.agent/T14-model-licence-notes.md`; `.agent/T15-dataset-access-notes.md`; `.agent/T19-vad-licence-note.md`; `.agent/T20-speaker-licence-notes.md`).
- T17 remains in progress: its script is written; help, self-test, and compile checks pass; the Whisper-base model path is proven on the export sample. The FLEURS smoke run is blocked on data-fetch network failures, so no scores exist. Next: pre-fetch the `ha_ng`/`en_us` test shards with a resumable download or use Colab, then rerun the smoke (`.agent/T17-report.md:25–45`). The Whisper-base export's own licence remains unchecked (`.agent/T14-model-licence-notes.md`). Word-level confidence is unavailable on the sherpa path (`.agent/T17-report.md:31,38`). The Transformers fallback has not been run (`.agent/T17-report.md:34,41–45`).
- Compute route: the owner chose the free Colab account route for Phase 1 baseline scoring; creation of the account is not confirmed, and free GPU availability, memory, and time limits remain unverified (`DECISIONS.md`, section 12; `.agent/T13-phase1-plan.md`, U3).
- Owner checklist: phone developer mode — owner reports set, not independently checked; emulator — system image installed, but no virtual device; acceleration and boot checks remain; Hugging Face account/org — pending and free quota unverified; mock interviews — absent; Colab account — route chosen by the owner 19 Dec (`DECISIONS.md` section 12); account creation not confirmed; Common Voice account — only if that dataset is selected; gated licence scans — pending; Insights host — pending for Phase 8 (`DECISIONS.md:58–84`; `.agent/T13-phase1-plan.md`, U1–U8; `.agent/T36-report.md:75–81`).

## Android tooling on the owner's PC — 20 December 2026 (morning)

- Installed under `D:\Android\`: Android Studio 2026.2.3.7 unpacked; SDK command-line tools 1.1.17205650, platform-tools 37.0.3, emulator 37.3.10, and SDK licences; settings folder `D:\Android\.android` (`.agent/T29-report.md`; `.agent/T33-report.md:7–14,27–33`). The Android 37.2 Google APIs x86_64 system image is installed at `D:\Android\Sdk\system-images\android-37.2\google_apis\x86_64`, version 8.0.0; T36 reports its size as 8,414.7 MB (`.agent/T36-report.md:35–46`).
- User environment variables: `ANDROID_HOME=D:\Android\Sdk`, `ANDROID_SDK_ROOT=D:\Android\Sdk`, `ANDROID_USER_HOME=D:\Android\.android`. The old C:-drive copies and downloaded zip files are gone. After image installation, free space was 70.37 GB on C: and 22.54 GB on D: (`.agent/T33-report.md:13–17,25–38`; `.agent/T36-report.md:45–47`).
- Docker's configured WSL location is `D:\DockerData\DockerDesktopWSL`; its data disk is `D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx` (9.32 GB). Docker Desktop was not running, so no live test was done (`.agent/T37-report.md`).
- Not done: no virtual device exists; acceleration (`-accel-check`) was not run; the emulator has never booted; Windows Hypervisor Platform status is unknown (`.agent/T36-report.md:75–81`).
- Resume from a fresh PowerShell window; set the environment values in that window if needed. Follow the D:-based sequence recorded in `.agent/T29-report.md`, “To resume later,” and `.agent/T33-report.md`, “Resume commands for later.”

  1. Create the virtual device:
     `& D:\Android\Sdk\cmdline-tools\latest\bin\avdmanager.bat create avd -n saurara -k "system-images;android-37.2;google_apis;x86_64" --device "pixel_6"`
     Set `hw.ramSize=2048` in its `config.ini` as noted in T29.
  2. Check acceleration:
     `& D:\Android\Sdk\emulator\emulator.exe -accel-check`
  3. Run the headless boot check, then stop it:
     `& D:\Android\Sdk\emulator\emulator.exe -avd saurara -no-snapshot -no-boot-anim -no-window`
     `& D:\Android\Sdk\platform-tools\adb.exe wait-for-device`
     `& D:\Android\Sdk\platform-tools\adb.exe shell getprop sys.boot_completed` (expect `1`)
     `& D:\Android\Sdk\platform-tools\adb.exe emu kill`
- Use the emulator for UI work; use the real phone for speed, battery, and foreground-service tests (`AGENTS.md`, “Working environment”).
- Resume references: `.agent/T29-report.md` (“To resume later” and “Moved to D:”); `.agent/T33-report.md` (“Resume commands for later”).

## Where the record lives

- `DECISIONS.md` — dated owner choices and contract decisions.
- `LICENCE-AUDIT.md` — dated licence checks and unresolved gates.
- `shared/` — the transcript-export and edit-log prose contracts and schemas.
- `evaluation/` — the test manifest, scoring script, and pinned requirements.
- `.agent/` — ticket reports; briefs and progress notes are git-ignored (`AGENTS.md:17–22`).
- Cross-session ticket ledger: `%USERPROFILE%\.config\opencode\runtime\ledger.jsonl` (outside this repository).
- Recent edits: T30 corrected Phase 0 review findings and public-source wording (`.agent/T30-report.md:5–16`).
- Recent edits: T31 recorded the read-speech-only Phase 1 decision and its limits (`.agent/T31-report.md:4–16`).
- Recent edits: T32 recorded the owner-reported phone setting and incomplete emulator setup (`.agent/T32-report.md:4–16`).
- Recent edits: T27 consolidated dated model, dataset, runtime, VAD, and speaker licence findings (`.agent/T27-report.md:4–27`).

## Start of next session

- Read this `STATE.md`, then the dated entries in `DECISIONS.md`; read the in-progress `.agent/T17-report.md`.
- First, resume T17: pre-fetch the FLEURS `ha_ng`/`en_us` test shards with a resumable download or use Colab, then rerun the smoke; no scores exist yet (`.agent/T17-report.md:1–8,32–42`).
- Second, create the Android virtual device, then run the acceleration and boot checks; the system image is installed (`.agent/T36-report.md:75–81`).
- Third, complete the licence check for the exact Whisper-base export before using it for scoring (`.agent/T17-report.md:23,44`; `.agent/T14-model-licence-notes.md`).

## Unproven / limits of this note

- No Android app code or bake-off scores are recorded. The current evaluation covers read speech only; mixed speech and mock interviews are not measured (`evaluation/test-manifest.csv:2–6`).
- The emulator has never booted and Windows Hypervisor Platform status is unknown. The phone’s developer-mode status is owner-reported, not independently checked (`.agent/T29-report.md:37–45,62–66`; `.agent/T32-report.md:4–16`).
- The Hugging Face account/org and free quota remain unconfirmed; the Colab account is not confirmed created, and free Colab GPU limits are unverified (`DECISIONS.md`, section 12; `.agent/T13-phase1-plan.md`, U1 and U3).
- Schema `check_schema` passed, but synthetic exports and runtime validation cases remain untested (`.agent/T13-report.md:33`).
