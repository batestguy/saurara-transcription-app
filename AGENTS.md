# AGENTS.md — Saurara (spec stage)

This folder is **planning-only**. It contains one document: `Saurara.txt`, the combined 12-phase
workflow for two products that will become **two separate repositories**:

- **Saurara** — offline Android app (Capacitor + native sherpa-onnx plugin, foreground-service
  transcription, transcript editor with edit log, tidy + Opus-MT English translation, NGO exports,
  ODK bridge).
- **Saurara Insights** — static, offline, no-network analytics PWA that reads Saurara's transcript
  and edit-log export contracts and renders a one-page Transcript Analytics Brief.

There is no code, no build/test/lint tooling, no package manifest and no git repository yet. Do not
invent commands; create the repo scaffolding when Phase 0 asks for it.

## Read first

- `Saurara.txt` — the source of truth for scope, phase order, deliverables and the shared contract.
  Read the "Cross-cutting rules" section (near the end) before any work that touches scope or
  dependencies.
- `.agent/` — per-ticket scratch (`T<n>-brief.md`, `T<n>-progress.md`, `T<n>-report.md`). Ignore
  `*-brief.md` and `*-progress.md` in git once git exists. Anything already there may be a stale
  note from an unrelated ticket — not project state.

## Non-obvious rules an agent will otherwise break

- **One phase at a time.** Stop at each phase's "Hoped achievement" and report before starting the
  next. Do not scaffold future phases early.
- **Contract is the only coupling.** Do not modify one product from the other; log cross-repo needs
  as issues with a proposed minimal change. Both products live in *separate* repos, not here.
- **Out of scope for the first release** (do not build, even if they look natural): read-back to
  speaker, Hausa TTS, DeepSeek layer, training uploads, upload consent, redaction, relay. Only a
  minimal per-recording consent screen stays in Saurara.
- **Licence gate.** Allowed: MIT, Apache 2.0, BSD, CC0, CC-BY. CC-BY-SA only with a share-alike note
  in the model card and audit. Refuse non-commercial, research-only, or custom user-cap licences.
  Check and date every model, dataset and library before adding it; model weights are never
  committed.
- **Never commit**: audio, real transcripts with personal data, model weights, tokens/API keys,
  keystores. Fixtures are synthetic or consented mock data only.
- **Privacy/offline invariants**: no secrets in the Android app, no telemetry in either product, no
  network calls in Insights at runtime, transcript text never logged. Online features fail
  gracefully and queue.
- **Data discipline**: keep test and training data separate; never train on a test file; mock
  interviews are the held-out real-world test set. Every transcript stores the model version that
  made it.
- **Degrade, don't guess**: missing language tags or speaker roles must be flagged as a limitation
  in the export/brief, not inferred. Insights is descriptive only — warn on small samples, never
  imply qualitative coding or statistical significance.
- **Versioning**: reject unknown contract major versions, warn on minor.

## Where the build actually starts

Phase 0 outputs only documents (README, Apache 2.0 licence, decisions doc, licence audit, contract
schema/contract docs) in each of the two future repos. Tests are required for evaluation, gate,
exports, parser, metrics and (if ever built) redaction. Follow the ordered "Achieve" list of the
current phase as the definition of done.
