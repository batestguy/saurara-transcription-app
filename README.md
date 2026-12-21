# Saurara and Saurara Insights

One public repository plans two products and one shared contract. Saurara is an Android app for recording or importing long Hausa/English interviews: the phone makes the original transcript, and a DeepSeek-powered helper team on an owner-run server delivers a polished, editable final copy in English, downloadable as a `.txt` file. Saurara Insights is planned as a static, offline analytics app that reads Saurara exports and produces a one-page Transcript Analytics Brief.

## Project status and repository contents

Phase 0 is documents only; no application code exists yet ([`AGENTS.md`](AGENTS.md)). The decision record is dated 17 December 2026 and was updated after the independent review and contract fix pass on 19 December 2026 ([`DECISIONS.md`](DECISIONS.md)).

Current project files and notes:

- [`Saurara.txt`](Saurara.txt) — phased spec (Phases 0–12), the plan of record.
- [`AGENTS.md`](AGENTS.md) — instructions for anyone working in this repository.
- [`DECISIONS.md`](DECISIONS.md) — Phase 0 decisions and pending items.
- [`LICENCE-AUDIT.md`](LICENCE-AUDIT.md) — starter audit of allowed, refused, and unchecked items.
- [`shared/transcript-export.md`](shared/transcript-export.md) — transcript-export contract in prose.
- [`shared/transcript-export.schema.json`](shared/transcript-export.schema.json) — machine-checkable transcript-export rules.
- [`shared/edit-log.md`](shared/edit-log.md) — edit-log contract in prose.
- [`shared/edit-log.schema.json`](shared/edit-log.schema.json) — machine-checkable edit-log rules.
- [`LICENSE`](LICENSE) — Apache License 2.0.
- [`.agent/`](.agent/) — ticket scratch files; briefs and progress notes are ignored by git.

## Contract, next steps, and safeguards

The planned phone app writes the transcript export; Saurara Insights reads it. The versioned contract is the products' only link. A reader rejects an unknown major version and warns about an unfamiliar minor version. Missing language tags or speaker roles are flagged as limitations, never guessed. See the [transcript-export contract](shared/transcript-export.md) and [edit-log contract](shared/edit-log.md).

**Owner actions**

- Create the free Hugging Face account or organisation for private model storage; its free quota is unverified.
- Put the real [4 GB Android phone](Saurara.txt) in developer mode and set up the emulator.
- Choose the static host for Insights and the name of the single project state file.

**Unverified.** See section 10 of [DECISIONS.md](DECISIONS.md#10-open-risks-carried-into-later-phases) and the [starter licence audit](LICENCE-AUDIT.md).

**Next step.** [Phase 1, the model bake-off](Saurara.txt), begins only after the Phase 0 owner actions are confirmed. Do not start it early.

**Licence.** The repository is under [Apache 2.0](LICENSE). No audio, real transcripts containing personal data, model weights, secrets, or keystores may be committed; see [`AGENTS.md`](AGENTS.md).

**Privacy.** No telemetry and no secrets in the app. Saurara sends transcript text (never audio) to the owner-run helper server and DeepSeek's servers for processing, as its consent screen states; recordings leave the phone only in a consented training upload. Insights makes no run-time network calls.

**Cost.** Metered DeepSeek use is approved by the owner under a spending cap set on the helper server ([`DECISIONS.md`](DECISIONS.md) section 15). Any other paid dependency still needs explicit owner approval.
