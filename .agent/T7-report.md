# T7 — Report

## Changed — Written
- `Saurara.txt:1–367` now describes one public repository with `app/`, `insights/` and `shared/`, preserves the product boundaries and target architecture, and defines the shared contract.
- Phases 0–12 now use Goal, Key questions, Deliverables, and Done when (Hoped achievement).
- Updated `.agent/T7-progress.md` throughout; this report records changes incrementally.
- Reworked Phase 0 around one root README, `AGENTS.md`, decisions and licence audit; kept the two shared contract schemas, phone/emulator, test-data policy, Hugging Face setup and hosting plan.
- Reworked Phase 1: Common Voice’s current access route is not assumed; candidate licences, rejected non-commercial diarization, VAD licence conflict, CTC confidence limits, phone measures and evaluation outputs are recorded.
- Reworked Phase 2: retained approved dataset/licence checks, the synthetic-data cap, held-out interviews, language-specific gate, phone export, model card and dated audit.
- Reworked Phase 3: added the verified Android service and audio limits, native import decoding, storage trade-off, model version, recoverable interruptions, and per-recording consent.
- Reworked Phase 4: kept the complete editing workflow, immutable verbatim layer, edit-log fields, undo/redo, export contract, and correction-speed test.
- Reworked Phase 5: marked Opus-MT’s Android runner as an early blocker and retained the translation, all NGO exports, free-trial import checks, quality notes and contract validation.
- Reworked Phases 6–9: kept schema/version errors, missing-data behaviour, metric definitions, descriptive-only safeguards, two offline delivery modes, and ODK’s full-XML PUT rules. Marked comment support and a free Central tier as unverified, with no paid-tier assumption.
- Reworked Phase 10 to validate the one-repository handoff with reviewers and require contract changes to update both products together instead of filing cross-repository issues.
- Reworked Phase 11 as optional later work: local analysis needs no upload; uploads, consent, redaction, relay, deletion and legal review remain outside the first release.
- Reworked Phase 12 for one public repository, with product docs, a dated licence audit, static Insights hosting, a repo tag and an end-to-end sample export.
- Reworked the cross-cutting rules to preserve licence, privacy, offline, data-separation, degradation, versioning, testing and first-release limits while removing the obsolete cross-repository issue workflow.

## Verified — Sources
- Read the full source and final `Saurara.txt`, `.agent/T7-brief.md`, and `AGENTS.md`.
- The final file has Phases 0–12; the structural search found Goal, Key questions, Deliverables, and Done when for every phase.
- The stale-phrase search found no separate-repository wording, cross-repository issue instructions, old Investigate/Achieve/Resources blocks, or final recruiter summary.
- Number sources: the original test sizes and device requirements come from the pre-edit `Saurara.txt` (Phase 0: 75–124; Phase 1: 126–171; Phase 2: 173–214; Phase 3: 216–279; Phase 4: 281–328; Phase 9: 526–571; Phase 10: 573–616). Corrected dates, licences, schema/service values and ODK rules are from `AGENTS.md:9–12, 55–108, 112–117` and `.agent/T7-brief.md:34–56`. No quantities were estimated.

## Deviations — Removed
- Replaced the two-repository and cross-repository issue wording with the one-repository, paired-contract rule.
- Removed phase resource inventories because they were reference lists, not goals or deliverables; kept relevant decisions in Key questions. Removed the final progression/recruiter copy because it added no requirement.
- No phase goal, deliverable, or cross-cutting caveat was intentionally cut.
- Progress-log deviation: the Phase 7–9 and Phase 11/cross-cutting start entries record verification after those sections were rewritten, not before. This missed the requested per-section timing.

## Unproven — Open
- No literal `TODO(source)` remains. Facts were not independently checked online because the ticket forbids network access.
- Still unverified: Hugging Face free quota; current Common Voice access/terms; ODK Central free tier and comment endpoint; Android swipe-away/restart behaviour; and a ready Android runner for Opus-MT. The Silero licence conflict, exact shipped model licences, and later legal review also require checking before use.
