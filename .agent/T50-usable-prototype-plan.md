# T50 — Smallest usable Saurara prototype: whole-loop plan (planner text, saved verbatim)

Saved by the secretary from the planner's delivered text, 20 December 2026: the planner's file
writes were refused in its session, so the plan arrived inline and is written here verbatim.
Plan text below is the planner's.

## 1. Decision, loop, acceptance test

**Loop in one sentence:** On the `saurara` emulator in airplane mode, the NGO picks the sample Hausa recording (consent screen first), imports it, watches chunk-by-chunk offline transcription finish, corrects at least two turns in the editor (history saved), views marked machine English translation, and exports a DOCX + contract JSON that both open and validate.

**Pattern followed:** T48's retained technical core — Capacitor 9 shell, plain HTML/JS screens, one native Kotlin plugin, prebuilt sherpa-onnx JNI libraries, riskiest-probe-first. **Rejected:** T48's one-screen scope (owner superseded it); also rejected `@capacitor-community/sqlite` (SQLCipher even when "unencrypted", `AGENTS.md`) and a Room codegen stack — see §4 storage. **Model:** pinned Omnilingual CTC 300M sherpa int8 export, revision `6abf1ece…c094`, ~348 MB, Apache-2.0 export LICENSE verified (`.agent/T49-omnilingual-licence-note.md`); retain its LICENSE beside bundled files. The scored Whisper-base export stays local-probe-only, never bundled (`to check`, Hausa unusable).

**Acceptance test (exact commands, fresh PowerShell inheriting `ANDROID_AVD_HOME`):**

```
& "$env:ANDROID_HOME\emulator\emulator.exe" -avd saurara -no-window -no-audio   # background, cold boot ≈231 s
adb wait-for-device; adb shell getprop sys.boot_completed                      # → 1
cd app; npm ci; npx cap sync android
cd android; .\gradlew.bat assembleDebug                                        # exit 0
adb install -r app\build\outputs\apk\debug\app-debug.apk
adb shell settings put global airplane_mode_on 1
adb shell am start -n ng.saurara.prototype/.MainActivity
# consent → Import sample-ha.wav → wait progress → editor: 1 correction + 1 speaker rename, undo once
# → Translation view → Export DOCX + JSON → Share
adb pull /sdcard/Android/data/ng.saurara.prototype/files/exports/sample-export.json $env:TEMP\
python -m jsonschema -i $env:TEMP\sample-export.json ..\shared\transcript-export.schema.json   # exit 0 (or builder-recorded equivalent Draft202012Validator command in report)
adb shell settings put global airplane_mode_on 0
git status --short                                                             # no audio/.onnx/.so/node_modules
```

**Expected emulator screens:** consent passed → progress `chunk n/N` completes → editor shows Hausa turns, model line, and a "Confidence unavailable — check the whole text" banner (never underlining, never invented scores) → translation view shows English under "`Machine translation`"-marked Hausa turns → exported DOCX/ZIP opens on the PC (builder unzips and opens it) and JSON validates. One local-only consented/synthetic Hausa clip (~30–60 s, 16 kHz mono WAV) exercises all five steps; recording and the 60-minute test are phone gates (§5, P5), not emulator acceptance.

## 2. Minimal screen set

1. **Library + New (consent-gated):** saved transcripts list (title, date, model id/version, status); "New recording" opens the consent sheet first — Hausa+English permission text, language setting (`ha/en/both`), optional place/interviewer — stored per recording before Record/Import unlock. Record and Import buttons. *Why a list at all:* persistence must be reopenable or §4 storage is pointless.
2. **Transcription progress:** chunk `n/N`, current chunk time range, Cancel, plain error + Resume; mirrors the foreground-service notification.
3. **Editor:** header panel (title/place/interviewer/date/language setting); turns with speaker label (editable), role dropdown, start time, text box, turn-language tag (`ha/en/mixed/not set`) shown when setting is `both`; Split/Merge, Add note ([inaudible]/[crosstalk] presets + free text), Undo/Redo, turn-level Play; confidence-unavailable banner when applicable.
4. **Translation:** per turn — verbatim on top, English below marked "Machine translation — check before use"; English turns shown once, marked "Original English"; untagged/untranslated turns flagged, never guessed; Regenerate button; explicit unavailable-reason state if P3 failed (loop then incomplete, §5).
5. **Export:** format checkboxes (defaults §3), Share button, and a limitations summary printed into every export: model id+version, schema 1.0, confidence availability + reason, language-tag availability, speaker-role availability.

## 3. Minimum each piece needs — and deliberate trims

- **Editor:** turns in order; text editing per turn saved on blur/Save-turn; **every** change appends a contract edit record (`correction/insertion/deletion` by word diff, `wordIndex` = first changed word; `speaker_rename`, `role_relabel`, `speaker_reassign`, `header_edit` with the contract's closed field list, `note`, `turn_split/turn_merge`) and bumps `transcriptRevision` by one; undo/redo append **compensating** edits (old/new swapped), never delete entries (`shared/edit-log.md`). Split/merge is in despite not being in the brief's minimum list: chunks are not speaker turns, and without split the NGO cannot assign speakers at all.
- **Translation:** Hausa→English byte-identical pass-through for turns tagged `en`; turns tagged `ha` (or all turns when setting is `ha`) translated on device; every translated span labelled machine translation in view **and** DOCX. Translation lives in a DB sidecar keyed by turn index — never overwrites verbatim turns, never enters the contract JSON, generates no edit-log entries.
- **Exports (minimum):** contract JSON (`transcript-export` 1.0 with embedded `editLog` — empty `edits: []` if none, omitting it is invalid); **DOCX** English (default) and side-by-side variant (same writer, one toggle); **PDF** English; **SRT**. Share sheet via FileProvider.
- **Trimmed, why:** word-level tap-to-play (CTC gives no word timings — turn-level Play from chunk timestamps stays, word-level would be fabricated); **tidy** (filler rules risk altering the verbatim layer; pure loss for a first loop); NVivo TSV / MAXQDA / ATLAS.ti / VTT (Phase 5 requires clean import into each tool's trial — unverifiable here, so deferred, not faked); editor search/bulk/shortcuts; anything implying confidence the CTC model cannot supply.

## 4. Decisions real use forces

- **Consent:** per-recording gate (§2.1), Hausa+English, `consentRecorded` boolean stored at transcript root; blocks transcription until given. Upload/retraining consent is **not** collected in this prototype (Phase 11 safeguards undesigned; `AGENTS.md`).
- **Recording & long interviews:** record AAC/.m4a (16 kHz mono target) via MediaRecorder; decode imports and recordings alike with MediaExtractor/MediaCodec to 16 kHz mono PCM. Split the recording at silences into ≤~30 s chunks; transcribe chunk-by-chunk inside a foreground service (declared `microphone` type while recording, `mediaProcessing` while processing; 6 h cap documented as a limitation); checkpoint the transcript blob after **every** chunk so process death resumes from chunk `n+1`. Task Manager "Stop" kills without callback — recorded, not solved.
- **Storage:** one SQLite database via plain Android `SQLiteOpenHelper` inside the Kotlin plugin — tables `projects`, `transcripts` (id, title, dates, `consentRecorded`, language setting, **speech model id+version**, revision, JSON payload blob), plus audio/export file paths. The blob *is* the contract shape (turns + editLog), saved atomically per edit/chunk; rejects Room (codegen weight for four tables) and the SQLCipher plugin. Audio copies under app-internal files; models under `files/models/…` (gitignored, side-loaded in dev).
- **Speakers:** no diarization in the prototype (candidates' licences still `to check`; RevAI refused). One default speaker; NGO renames/reassigns/splits in the editor. Roles stay `not_set` until a human sets them — availability flags say so.
- **Confidence:** Omnilingual CTC may return no word confidence → export `words: []`, `alignedWordCount: 0`, both levels `unavailable` with reason "CTC model does not provide word confidence", `confidenceThreshold: null`; editor shows the banner, no underlining. Never substitute 0/1 (`DECISIONS.md` §3). Language tags likewise omitted → `languageTagAvailability: unavailable`, never inferred; in `both` mode untagged turns are simply not translated (§3).

## 5. Build order — riskiest probe first (Steps; file + proving command each)

| # | Work (files touched) | Check / expected |
|---|---|---|
| P1 | Pin prebuilt sherpa-onnx (`app/SHERPA-PIN.md`: version, URL, SHA-256, Apache-2.0); temp plugin method recognizer-create only (`SherpaTranscribePlugin.kt`) | `.\gradlew.bat assembleDebug` exit 0; probe returns `recognizerCreated=true` on x86_64 API 37.2 emulator. **Fail → stop**, owner chooses source-built AAR vs ARM image |
| P2 | Omnilingual Hausa probe: decode (`AudioDecode.kt`) + recognizer config (`RecognizerHolder.kt`, config-only model swap) on local Hausa sample; requires T52 score on file | Recognizer returns non-empty Hausa text + model id/version; builder records sample chars and any T52 WER. Empty/garbled → stop before screen work |
| P3 | Translation runner probe per T51 verdict (`TranslationRunner.kt/.md` pin: exact model card, licence row, runner, size); ASR recognizer released before translating (2 GB-RAM emulator) | English output for the sample's Hausa turns, `en` clip passes through unchanged. Both candidate routes fail → **stop and report**; no fake translation |
| P4 | DOCX/PDF probe on device (`ExportWriter.kt`: hand-written minimal OOXML zip; PDF via `PdfDocument`) | `assembleDebug` exit 0; pulled DOCX unzips/opens on PC, PDF has ≥1 page |
| P5 | Foreground-service probe on **real phone** (`TranscriptionService.kt`, manifest service types) | 2-min recording, screen off, completes; halfway `force-stop`/process-death resumes; Stop/swipe behaviour recorded verbatim. Emulator cannot pass this (no-audio, 2 GB) |
| B1 | Capacitor 9 scaffold (`app/package.json`, `capacitor.config.json`, `www/index.html`, `js/main.js`, `css/style.css`; generated `android/`) | `npm ci`, `npx cap sync android` exit 0 (Node 24.15.0 / npm 11.16.0) |
| B2 | Consent + library + record/import (`js/main.js`, plugin capture methods) | Screens render; consent=false blocks transcription (screenshot) |
| B3 | Storage + chunked transcription + progress (`TranscriptStore.kt`, `SilenceSplit.kt` or licence-cleared VAD, `TranscriptionService.kt`) | §1 import run completes; kill mid-run, relaunch, Resume finishes without duplicating turns |
| B4 | Editor + edit log (`js/editor.js`, edit application in plugin) | §1 edits + undo produce a log whose revisions chain 0→n and validate |
| B5 | Translation view (`js/translate-view.js`) | Marked English per §2.4 on the sample |
| B6 | Export + share (`js/export.js`, `ExportWriter.kt`) | §1 acceptance commands all pass; update `app/README.md` with exact commands; no commit without owner instruction |

P3 may run parallel with P2 (independent plugin) once P1 passes. Silero VAD enters only if its shipped licence text clears the weights (`to check` today); otherwise `SilenceSplit.kt` (RMS threshold) is the prototype splitter — recorded as a limitation, not hidden.

## 6. Deferred (one line each, why)

Insights (Phase 6–8: needs validated exports only, which this loop produces) · ODK bridge (Phase 9: blocked on unverified free tier) · Upload/retraining link (Phase 11 safeguards undesigned) · Model manager/downloads/checksum/rollback (fixed side-loaded folder suffices for one pinned model) · Tidy, NVivo/MAXQDA/ATLAS.ti/VTT, diarization, word-level tap-to-play, editor search (reasons §3) · 60-minute phone test (post-prototype phone gate P5, not acceptance).

## 7. Owner-only decisions (recommended default each)

1. AppId `ng.saurara.prototype` — default yes (costly to change post-publish). 2. Ship test build as APK +148–348 MB model copied from assets on first run vs separate side-load — default assets-copy for the NGO test, revisit at packaging. 3. Supply one consented Hausa mock clip for acceptance, kept outside git — default yes; if none exists, builder-recorded neutral sentences, and the "real-world usable" claim is explicitly withheld. 4. `SQLiteOpenHelper` storage (§4) — default yes. 5. Export defaults: DOCX-English pre-checked, PDF/SRT opt-in — default yes. 6. RMS splitter fallback if VAD licence unresolved — default yes for prototype only. 7. Approve final Hausa consent wording before any real interview — default: builder drafts, owner signs off; no real recording until then. 8. If P3 fails both routes: stop for a new licence-checked model/runner choice — default stop, never cloud translation (offline invariant, $0/month).

## 8. Risks, do-not-do, out of scope

**Risks:** 1. **FATAL — Omnilingual Hausa quality is unproven (T52 pending).** The loop can run perfectly and still produce unusable Hausa; the only scored alternative is licence-blocked and Hausa-poor, so there is no silent fallback. P2/T52 is the gate. 2. **Fatal to step 5 — no verified on-device translation route/licence yet (T51 pending);** Marian tokenization on a 2 GB x86_64 emulator may fail even if the phone could run it. 3. Emulator ≠ phone (memory, ABI, mic, battery, service kills) — "usable" is proven only for the import path until P5. *Rule conflict note:* the owner's whole-loop direction overrides T13 §5/T48 scope and phase order; it does **not** override `AGENTS.md` invariants — licence gate, no committed audio/weights/secrets, consent before real recordings, degrade-don't-guess all still win, and any collision stops the build.

**Do not do:** bundle the Whisper export; invent confidence scores, language tags, speaker roles, or translations in an unavailable state; touch `shared/` contracts or `insights/` (a contract gap means stop and bump minor on both sides together); write transcript text to logs; add telemetry, network calls, secrets, or paid dependencies; scaffold Phase 6+ features "while in there."

**Out of scope:** everything in §6; read-back, Hausa TTS, DeepSeek, redaction, relay; training on any test file; committing audio, models, `.so` files, or build outputs.
