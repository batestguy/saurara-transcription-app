# AGENTS.md — Saurara (one repo, two chained products, spec stage)

This public repo will hold both products in one place, **two folders, one contract**:

- `app/` — **Saurara**: offline Android transcription app (Capacitor 9, plain HTML/JS screens,
  native sherpa-onnx plugin, foreground service, transcript editor with edit log, tidy +
  Opus-MT English translation, NGO exports, ODK bridge).
- `insights/` — **Saurara Insights**: static, offline, no-network analytics PWA reading Saurara's
  export contract and rendering a one-page Transcript Analytics Brief.
- `shared/` — the versioned transcript-export and edit-log contracts (JSON Schema 2020-12) and
  the prose contract. **The contract is the only link between the two products.** Insights builds
  on what the app exports; change the contract on both sides together.

No code exists yet. Phase 0 is documents only. Do not invent build/test commands — create the
scaffolding when a phase needs it.

## Read first

- `Saurara.txt` — the phased spec (source of truth for scope, deliverables, phase order and the
  "Cross-cutting rules" near the end), cleaned 17 Dec 2026 to the one-repo, three-folder shape.
- `.agent/` — per-ticket scratch. `*-brief.md` and `*-progress.md` are gitignored. Ignore stale
  notes from earlier tickets (e.g. `T3-progress.md`) — they are not project state.

## Non-obvious rules an agent will otherwise break

- **One phase at a time.** Stop at each phase's "Hoped achievement" and report before starting the
  next. Do not scaffold future phases early.
- **Out of scope for the first release** (do not build even if they look natural): read-back to
  speaker, Hausa TTS, DeepSeek layer, redaction, and relay. In scope is a consent-gated retraining
  contribution: after transcription, correction, and export, the app links to a free online upload
  service run by the owner; only after NGO consent may the service receive the voice recording and
  corrected transcript for future training. The service, not the app, handles uploads; the app must
  not store service secrets. Do not activate uploads until Phase 11 safeguards are designed and
  reviewed. Keep the minimal per-recording consent screen (Hausa + English).
- **Licence gate.** Allowed: MIT, Apache 2.0, BSD, CC0, CC-BY. CC-BY-SA only with a share-alike
  note in the model card and licence audit. Refuse non-commercial, research-only, or custom
  user-cap licences. Check and date every model, dataset and library **before** adding it; record
  the licence per exact model card (some cards conflict with repo badges).
- **Public repo, never commit**: audio, real transcripts with personal data, model weights,
  tokens/API keys, keystores, no personal names in committed transcripts. Fixtures are synthetic or
  consented mock data only.
- **Privacy/offline invariants**: no secrets in the app, no telemetry in either product, no network
  calls in Insights at runtime, transcript text never logged. Online features fail gracefully and
  queue.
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
- NDPA 2023 Part VIII governs any out-of-Nigeria data storage; resolve this before the Phase 11
  upload path goes live.

## Working environment

- Owner has a Windows PC + a real Android phone; use Android Studio's free emulator for UI work
  and the real phone for the Phase 1/3 speed/battery/foreground gates.
- Create the free Hugging Face account/org in Phase 0 (private model storage; free org quota still
  unverified). Set up ODK Central at Phase 9 once its account option is settled.
- No package manifest, lockfile or tests exist yet. When `app/` is scaffolded, pin Node 24+ and
  record the exact commands in this file.

## Next step

Phase 0 only: write the contract docs + JSON Schemas in `shared/`, a decisions document, starter
licence audit, and README. No app code.
