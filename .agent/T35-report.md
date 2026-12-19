# T35 report

## Changed
- Written: `DECISIONS.md:140–148`, section 12, “Phase 1 compute route chosen 19 December 2026.” New text:
  - **Decision:** For Phase 1 baseline scoring, the owner chose the free Colab account route instead of scoring on the owner's PC.
  - **Why:** The owner's PC has no dedicated graphics card (integrated Intel UHD Graphics 620 only, 8 logical cores, 16 GB of memory), so scoring there would be CPU-only.
  - **Status:** The route is an owner choice; creation of the Colab account is not yet confirmed. Free Colab GPU availability, memory, and time limits remain unverified. No paid service is authorized without explicit owner approval. This choice unblocks T18, the Colab notebook. T17 stays as built and notebook-friendly; its smoke test remains in progress, and no baseline score is reported.
  - **Sources:** Owner choice stated in the 19 December 2026 working session; secretary's machine probe (19 December 2026); `.agent/T13-phase1-plan.md` (U3, T18, free-tier limits); `.agent/T17-report.md` (script status and no baseline score); `evaluation/requirements.txt` (Colab dependency note); section 8 above (cost rule).
- `STATE.md:36` — replaced the claim that the route was not recorded with: “Compute route: the owner chose the free Colab account route for Phase 1 baseline scoring; creation of the account is not confirmed, and free GPU availability, memory, and time limits remain unverified (`DECISIONS.md`, section 12; `.agent/T13-phase1-plan.md`, U3).”
- `STATE.md:37` — updated the owner checklist to say the route was chosen by the owner on 19 Dec, while account creation remains unconfirmed.
- `STATE.md:85` — updated the limit to say the Colab account is not confirmed created and free Colab GPU limits are unverified (`DECISIONS.md`, section 12).

## Verified
- Owner choice and PC facts were stated in the 19 December 2026 working session and secretary's machine probe (19 December 2026); `.agent/T13-phase1-plan.md:30–42,58,84` documents U3, T18, and unverified Colab limits.
- `.agent/T17-report.md:3–16` describes the notebook-friendly script, records its help/self-test/compile checks, and reports no baseline score. `evaluation/requirements.txt:1` notes that Colab may resolve transitive packages differently.
- `DECISIONS.md:88–96` already says no paid service without explicit owner approval. Existing dated decision style uses `Decision`, `Why`, `Status`, and `Sources` (`DECISIONS.md:58–64`).
- Read-back of `DECISIONS.md:140–148` confirms the new dated entry and its limits.
- Follow-up read-back of `STATE.md:37,85` and `DECISIONS.md:148` confirms the requested corrections and removes the working-brief citation. No other `STATE.md` or `DECISIONS.md` lines were edited for this follow-up.
- Privacy scan of `DECISIONS.md` and `STATE.md` found no local home-directory path or local user name.

## Deviations
- The shell request for repository status/history was denied; this limits independent diff verification.
- Removed: no existing DECISIONS.md text; section 12 remains additive. Replaced the obsolete STATE.md wording in lines 36, 37, and 85 with the owner's choice and the outstanding account/free-tier limits.

## Unproven
- Colab account creation and free-tier GPU, memory, and time limits remain unverified.
- A repository diff could not be obtained because the shell request was denied; read-back confirms the requested text, but not a Git-level comparison.
- No `TODO(source)` markers were left.
