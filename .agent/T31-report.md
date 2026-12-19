# T31 report

## Changed
- Added at `DECISIONS.md:57-63`, beside section 5, “Test-data policy”:
  > **Decision:** On 19 December 2026, the owner chose to proceed with Phase 1 scoring on read-speech test sets only: FLEURS Hausa (`ha_ng`, `test`) and FLEURS English (`en_us`, `test`). The 5–10 hand-checked mock interviews do not exist yet. They remain the reserved real-world holdout when they exist and must never be used for training. NaijaS2ST Hausa is excluded until a held-out split is defined. Common Voice remains unresolved pending its registered-account route.
  >
  > **Why:** The selected FLEURS test sets contain read speech only. There is no mixed-speech test data, so that condition is recorded as not measured.
  >
  > **Status:** This is a limitation of every Phase 1 result. Every Phase 1 score is read-speech only and is not real-world interview evidence.
  >
  > **Sources:** Owner decision (19 December 2026); `evaluation/test-manifest.csv` (FLEURS, NaijaS2ST, mixed-speech and mock-interview rows); `.agent/T13-phase1-plan.md` (“U2”, “Risks”).

## Verified
- `functions.read` of `DECISIONS.md` (lines 42–79) returned the new entry at lines 57–63, the existing section 5 at lines 47–55, and the next heading, `## 6. Private model storage`, at line 65.
- The applied patch only inserted lines; it did not replace or remove existing lines.
- The source facts were checked in `evaluation/test-manifest.csv:2-6` and `.agent/T13-phase1-plan.md:35-45,80-84`; the owner’s requested scope is in `.agent/T31-brief.md:16-28`.
- Checkpoint: the requested entry is written and reread. Remaining checks are Git status, diff, and recent history; shell access was denied.

## Deviations
- None. No licence facts were restated. Removed: no existing claims or caveats.

## Unproven
- Repository status and recent commit history are unverified because shell access was denied.
- No source audio or dataset contents were inspected; this ticket only records the owner’s scope decision.
- A Git diff could not be run because shell access was denied.
