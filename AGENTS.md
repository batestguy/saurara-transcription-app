# AGENTS.md — Saurara (one repo, two chained products, spec stage)

This public repo will hold both products in one place, **two folders, one contract**:

- `app/` — **Saurara**: Android transcription app (Capacitor 9, plain HTML/JS screens,
  native sherpa-onnx plugin, foreground service, transcript editor with edit log). The phone makes
  the locked original transcript; a **DeepSeek helper team** (LangGraph, on an owner-run server)
  produces the polished final English copy; main deliverable is a `.txt` download; NGO exports,
  ODK bridge, consented training upload.
- `insights/` — **Saurara Insights**: static, offline, no-network analytics PWA reading Saurara's
  export contract and rendering a one-page Transcript Analytics Brief.
- `shared/` — the versioned transcript-export and edit-log contracts (JSON Schema 2020-12) and
  the prose contract. **The contract is the only link between the two products.** Insights builds
  on what the app exports; change the contract on both sides together.

Current stage (31 Dec 2026, app 1.3 public as a trial version; details in the handoff at the top of `STATE.md`): Phase 0 documents are done; on owner direction a **whole-loop
prototype** is being built under `app/`, **as a mobile HTML version tried in a browser first; the
Android emulator is no longer used** and the APK after it (`DECISIONS.md` §16; 1.3 is built but has not run on a phone). Emulator steps in
the older `.agent/` plans are superseded. **Pilot first, training later** (§17), with DeepSeek English in the app
(§18): polish, real phone, helper online (done), then Insights, then release. Sharing corrected parts for training is built (§20); **no real recordings until deleting is settled**. `insights/` does not exist yet. Do not invent other
build/test commands — create the scaffolding when a phase needs it.

## Read first

- `STATE.md` — the single state note: what passed, what is partial, what awaits owner input.
  Read it before any work; update it when state changes.
- `DECISIONS.md` (decisions, incl. §13 retraining scope, §14 prototype direction) and
  `LICENCE-AUDIT.md` (per-item licence status; "to check" items are not cleared).
- `Saurara.txt` — the phased spec (source of truth for scope, deliverables, phase order and the
  "Cross-cutting rules" near the end), cleaned 17 Dec 2026 to the one-repo, three-folder shape.
- `.agent/` — per-ticket scratch. `*-brief.md` and `*-progress.md` are gitignored. Ignore stale
  notes from earlier tickets (e.g. `T3-progress.md`) — they are not project state.

## Non-obvious rules an agent will otherwise break

- **One phase at a time.** Stop at each phase's "Hoped achievement" and report before starting the
  next. Do not scaffold future phases early.
- **Out of scope for the first release**: read-back to speaker and Hausa TTS. **In scope since
  21 Dec 2026** (`DECISIONS.md` §15, plan `.agent/T60-ai-helper-plan.md`): the DeepSeek helper
  team (clean-up, mistake finder, speaker-label suggestions, translator, polisher, checker,
  training prep) on an owner-run server that holds the key and a spending cap; name removal before
  training upload; consented upload of recording + corrected text via that server. The consent
  screen (Hausa + English) says transcript text is sent to DeepSeek's servers. Audio is never sent
  to DeepSeek. No separate legal review in the prototype (owner decision) — do not re-raise it.
- **Licence gate.** Allowed: MIT, Apache 2.0, BSD, CC0, CC-BY. CC-BY-SA only with a share-alike
  note in the model card and licence audit. Refuse non-commercial, research-only, or custom
  user-cap licences. Check and date every model, dataset and library **before** adding it; record
  the licence per exact model card (some cards conflict with repo badges).
- **Public repo, never commit**: audio, real transcripts with personal data, model weights,
  tokens/API keys, keystores, no personal names in committed transcripts. Fixtures are synthetic or
  consented mock data only.
- **Privacy invariants**: no secrets or keys in the app, no telemetry in either product (force
  LangSmith tracing off), no network calls in Insights at runtime, transcript text never logged
  (server included). Every helper change is recorded as machine-made in the edit log with helper
  model id + prompt version. Recording and on-phone transcription work without signal; the helper
  step queues.
- **Data discipline**: keep test and training data separate; never train on a test file; mock
  interviews are the held-out real-world test set. Every transcript stores the model version that
  made it.
- **Degrade, don't guess**: missing language tags or speaker roles must be flagged as a limitation
  in export/brief, never inferred. Insights is descriptive only — warn on small samples, never
  imply qualitative coding or statistical significance.
- **Contract versioning**: reject unknown major versions, warn on minor versions; show schema
  version in the brief.

## Verified facts to build on (checked 17 Dec 2026 — re-check versions before locking)

**App stack (Phases 3–5)**

- Capacitor 9 requires **Node 24+** and **Android Studio 2026.1.4+**, min Android API 26; target
  SDK is locked per major (9.x → 37). npm 12 blocks dependency install scripts until approved.
- sherpa-onnx on Android: prebuilt JNI `.so` or built AAR; ships VAD, ASR, speaker diarization and
  forced-alignment samples.
- **Confidence warning:** CTC exports (Omnilingual-300M, w2v-BERT examples) return empty
  `ys_log_probs` / `words`. Word-level confidence may be unavailable there; Whisper has
  token-timestamp flags. The export contract must allow "confidence unavailable".
- **Foreground service on Android 14+**: a declared service type is required (`microphone` for
  live capture; `mediaProcessing`/`dataSync` capped at 6h/24h). Task Manager "Stop" kills the whole
  app without a callback. Swipe-away/restart behaviour still unverified.
- Audio: decode imports with native MediaExtractor/MediaCodec to 16 kHz mono PCM; Silero VAD
  expects 16000 Hz.
- Local DB: `@capacitor-community/sqlite` uses SQLCipher even when "unencrypted" — weigh against a
  native Room/SQLite plugin in the plugin layer.
- **Opus-MT translation is a blocker risk**: `Helsinki-NLP/opus-mt-ha-en` exists (Marian) but no
  ready Android runner was verified — de-risk early in Phase 5.
- ODK Collect external apps: `ex:action(extras)` intents; return text via `value` extra or a
  ClipData URI, multi-field via group intent.

**Models, datasets, licences (Phases 1–2)**

- Whisper base/small/large-v3: Apache-2.0; sherpa-onnx int8 exports exist (base int8 ≈160 MB total;
  large-v3 int8 ≈1.7 GB — teacher only, not 4 GB phone).
- Meta Omnilingual CTC 300M: Apache-2.0; sherpa-onnx int8 348 MB; phone-loadable today.
- CLEAR Global w2v-BERT 2.0 Hausa flagship: CC-BY-SA-4.0 (share-alike note required); needs
  sherpa-onnx export; pin which checkpoint and check each licence.
- Gemma 4 E2B: Apache-2.0, but no sherpa-onnx path — laptop/teacher only, excluded from phone.
- RevAI reverb diarization is **non-commercial — refused**. Diarization use pyannote
  segmentation int8 + a 3D-Speaker embedding as candidates, but verify the shipped LICENSE files
  at bundle time; editor-assigned labels remain the fallback.
- Silero VAD: MIT per docs; one badge image says CC BY-NC — resolve against LICENSE text at audit.
- FLEURS Hausa: CC-BY-4.0. NaijaS2ST: CC-BY-4.0. HanwaTTS-v2: MIT with an underlying-rights
  caveat (keep synthetic data under half).
- **Common Voice moved off Hugging Face** (Oct 2025) to Mozilla Data Collective with an account
  and new terms — do not assume the Phase 1/2 HF download path works; re-plan it.

**Insights and ODK (Phases 6–8, 9, 12)**

- Validator: Ajv (MIT) supports 2020-12 via `ajv/dist/2020`; Ajv standalone reduces bundle. A
  hand-written validator is acceptable if the schema stays small.
- Charting: **Vega-Lite (BSD-3)** is the only option verified to cover stacked bars, box plots,
  heatmaps and small multiples offline. ECharts (Apache-2.0) and Chart.js (MIT) are licence-safe
  alternatives with box-plugin caveats to re-check.
- **PWA vs file:// conflict**: service workers cannot register from `file://` (throws; only
  http/https). Phase 8 needs two modes: a self-contained single-file HTML export that opens from
  `file://`, and the installable PWA served over https/localhost (GitHub Pages or Cloudflare
  Pages Free).
- ODK Central: list submissions has no paging/filtering; attachments via the attachments
  subresource; auth via session Bearer token (App Users cannot call admin/edit APIs). Submit
  write-back is **full-XML PUT with a `deprecatedID` node** (409 on stale; re-read current XML /
  instanceId first). `PATCH` only updates `reviewState`. No submission-comment endpoint was
  verified; a free ODK Central tier was not verified (docs promote paid ODK Cloud) — confirm before
  Phase 9.
- Data sent abroad: owner decision 21 Dec 2026 — no separate legal review in the prototype; the
  consent screen states that text goes to DeepSeek's servers (`DECISIONS.md` §15).

## Working environment

- Owner has a Windows PC + a real Android phone; use the browser version for UI and feature work
  (no emulator, §16) and the real phone for the Phase 1/3 speed/battery/foreground gates.
- Create the free Hugging Face account/org in Phase 0 (private model storage; free org quota still
  unverified). Set up ODK Central at Phase 9 once its account option is settled.
## Layout and commands (as built)

- **Browser version:** `.local\saurara-eval\venv\Scripts\python.exe app/dev-server/server.py`, then
  open http://localhost:8765. No build step, no dependencies in `app/www/`. Only
  `app/www/js/engine.js` may differ between browser and APK. The server is development-only,
  listens on 127.0.0.1 and logs counts only.
- **Drawn phone:** http://localhost:8765/phone (`app/dev-server/preview/`, never packaged).
- `app/helper-server/server.py` — the only program that may hold the DeepSeek key (§15, §18). Default is
  sample answers without cost; `--live --max-usd X` spends money, so only with the owner's approval.
- `app/helper-online/` — the same helper as a Cloudflare Worker, for the phone app (`app/README.md`). Its instructions are generated
  from `spike.py`; change them there, run `write-prompts.py`, then `test.mjs team`.
- `app/` — Capacitor 9.2.0 shell, `applicationId` `ng.saurara.app` (Kotlin package still `ng.saurara.prototype`). Web UI in `app/www/`; native code
  in `app/android/app/src/main/java/ng/saurara/prototype/` (`SherpaTranscribePlugin.kt` is the
  plugin the pages call for speech to text, saving the `.txt` and keeping the screen on).
  Engine pin: `app/SHERPA-PIN.md` (`app/TRANSLATION-PIN.md` is history: the on-phone translator was
  removed 29 Dec 2026). The APK build commands are in `app/README.md`; its emulator steps are
  history (§16).
- Toolchain gotchas (Windows PowerShell): plain `npm` on PATH is a silent stub — use
  `& "$env:ProgramFiles\nodejs\npm.cmd"` / `npx.cmd` (Node v24.15.0). Gradle needs
  `$env:JAVA_HOME="D:\Android\android-studio\jbr"` (PATH JDK 17 is too old for AGP 9.4). Do not
  apply the `org.jetbrains.kotlin.android` plugin (AGP has built-in Kotlin). Build:
  `npx cap sync android` in `app/`, then `.\gradlew.bat assembleDebug` in `app/android/`.
- Local-only, gitignored, must be restored on a fresh clone: the sherpa-onnx AAR in
  `android/app/libs/` and the Omnilingual model under `android/app/src/main/assets/model/`.
  The plugin logs counts and timings only — never log transcript text.
- `app/tools/translation-export/` — scripts that exported opus-mt-ha-en to ONNX (contain
  machine-specific temp paths).
- `evaluation/evaluate.py` — resumable WER/CER scorer on FLEURS test splits from
  `evaluation/test-manifest.csv`; results to `evaluation/results/<run-name>-per-file.csv`.
  Quick check: `python evaluation/evaluate.py --self-test` (stdlib only). Full runs use the
  pinned py3.12 venv (`evaluation/requirements.txt`) under the gitignored `.local/saurara-eval/`
  (venv and the Omnilingual model; FLEURS shards and caches were deleted 31 Dec 2026, download again if needed; moved from `%TEMP%` to D: on 21 Dec 2026).
  Options: `--backend`, `--model-dir`, `--run-name`,
  `--limit-per-condition`, `--local-parquet-dir`, `--overwrite`.
- **Where things live (owner, 21 Dec 2026):** everything for this project stays on D: inside the
  workspace — local-only data, models, caches and venvs under `.local/` (gitignored), never in
  `%TEMP%` on C:. **Heavy tests (full evaluation runs, anything GPU-bound) run on Google Colab GPU**,
  not on this PC, so the computer is not slowed; only self-tests, dry runs and small checks run here.
- No unit test suite exists for the app; verification is a run of the browser version.

## Next step

See `STATE.md` "Current state" — it is kept current; this file is not a progress log.
