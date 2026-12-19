# T9 report

## Changed
Drafted the dated decisions document and its Phase 0 status list.
- Drafted the contract-only-link decision in `DECISIONS.md:7–15`, citing both shared contracts.
- Drafted repository shape and Phase 0 scope in `DECISIONS.md:17–25`; the state-file rule is recorded, with its unspecified name left pending owner confirmation.
- Drafted version and missing-data rules in `DECISIONS.md:27–35`, including the model-version, no-inference, and unavailable-confidence requirements.
- Drafted Insights' static-hosting plan and two offline modes in `DECISIONS.md:37–45`; the hosting provider remains pending owner confirmation.
- Drafted training/test separation and public-repository privacy rules in `DECISIONS.md:47–55`.
- Drafted the private model-storage plan in `DECISIONS.md:57–65`, marking setup pending and the free quota unverified without a number.
- Drafted the device matrix in `DECISIONS.md:67–75`; the phone and emulator setup remain unconfirmed.
- Drafted the `$0/month` target and approval rule in `DECISIONS.md:77–85`; this is a target, not a claim about actual current spend.
- Drafted first-release exclusions and the retained bilingual consent screen in `DECISIONS.md:87–95`.
- Drafted five phase-specific open risks in `DECISIONS.md:97–111`, marking what remains unverified or needs checking.
- Drafted the Phase 0 status list in `DECISIONS.md:113–130`, separating completed items, project work, owner confirmations, and unverified checks.

## Verified
- Read `Saurara.txt`: lines 1–19 define the two products and contract-only link; lines 44–50 set the version and degradation rules; lines 56–76 define Phase 0; lines 356–368 repeat the cross-cutting limits.
- Read `AGENTS.md`: lines 3–16 confirm the repository shape and document-only stage; lines 28–48 set release, privacy, test-data, and version rules; lines 68–107 record the listed technical and licence risks; lines 109–121 say the owner’s accounts/devices are not confirmed and the free Hugging Face quota is unverified.
- Read `shared/transcript-export.md`: lines 3–21 define the contract-only handoff and require the producing model version; lines 8–13 set major/minor handling; lines 55–61 and 80–89 prohibit inferring missing roles or language; lines 104–116 define confidence limits.
- Read `shared/edit-log.md`: lines 3–5 confirm the embedded and standalone log share one shape; lines 7–16 set its major/minor rule; lines 86–90 confirm transcript-sensitive content stays local and is not logged or sent by Insights.
- Read `.agent/T7-report.md`: lines 31–33 list the open risks to carry forward: Opus-MT Android runner; Common Voice access/terms; Silero licence conflict and exact shipped model licences; ODK Central free tier/comment endpoint; Android swipe-away/restart; Hugging Face quota; later legal review.
- Checked for an existing root `DECISIONS.md` with `glob("DECISIONS.md")`; output: `No files found`.
- Read the root directory: it contains `.agent/`, `.git/`, `shared/`, `.gitignore`, `AGENTS.md`, `LICENSE`, and `Saurara.txt`; no root README, decisions document, licence audit, `app/`, or `insights/` is present.
- Read the `shared/` directory: `transcript-export.md`, `edit-log.md`, `transcript-export.schema.json`, and `edit-log.schema.json` are present.
- Read `DECISIONS.md`: the first review found the device-matrix section after the closing status list and wording that could imply the planned product folders already exist; both need correction before final review.
- Final read of `DECISIONS.md` confirmed numbered sections 1–10 are in order and the Phase 0 status list is last at lines 113–130. The heading/status/placeholder search returned 21 matches and no `TODO(source)` match.
- Number sources in `DECISIONS.md`: the date is recorded in `AGENTS.md` lines 20 and 50; the phone capacity in `Saurara.txt` Phase 0 and `AGENTS.md` lines 111–112; the Common Voice date in `AGENTS.md` lines 87–88; the cost target in `.agent/T9-brief.md` line 62; phase references in `Saurara.txt` and `AGENTS.md`.

## Deviations
- The first draft placed the device-matrix section after the closing status list. Final review caught and moved it into order. The repository wording now describes a plan, because `app/` and `insights/` are not present yet. No source-backed caveat was removed.

## Unproven
- No external checks were run because this ticket forbade network access. The Hugging Face account or organisation, quota, device setup, final host, and state-file name remain unconfirmed; the README and starter licence audit are absent; the open risks in `DECISIONS.md:97–111` remain unresolved. No `TODO(source)` remains.
