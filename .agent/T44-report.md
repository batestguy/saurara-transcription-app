## Changed
- `STATE.md:7–10,33–50,59–61,80–95` — replaced stale smoke-only/full-test-pending status with the completed baseline, its limits, the scope update, current emulator-setting note, and next-session priorities.
- `DECISIONS.md:152` — added the dated 20 December compute-route update to section 12; preserved the 19 December decision and section 13.
- Removed ignored brief citations from `STATE.md` and the section 12 addendum; the claims now cite tracked sources.

## Verified
- Re-read the updated `STATE.md`. The required terms `1,268`, `0.1128`, `1.5451`, `0.8609`, `0.3745`, `unavailable`, and `resume` are present. Exact searches for the obsolete full-test-pending, T17-in-progress, and AVD-pending wording returned no matches (`STATE.md:7–8,41–47,80–91`).
- Before editing, section 12 contained only the 19 December Colab choice (`DECISIONS.md:142–150`); section 13 already recorded the 20 December consent-gated contribution and open safeguards (then `DECISIONS.md:152–160`).
- Read `.agent/T42-report.md`: it records the full CSV totals and corpus scores, unavailable confidence values, Hausa warnings, the resume-key defect, and the read-speech-only limit (`.agent/T42-report.md:22–24,33–36,45–50`).
- Read `.agent/T38-report.md`: the four-row run was a smoke only, not a Hausa quality estimate (`.agent/T38-report.md:45–47`).
- Read `.agent/T39-report.md`: the emulator was discoverable with `ANDROID_AVD_HOME` set in that shell, but not yet in the user's environment at that point (`.agent/T39-report.md:32–43,50`).
- Read `.agent/T43-report.md`: it records the 20 December scope change and says safeguards remain open (`.agent/T43-report.md:5–7,19–24`); it does not report a later AVD environment check.
- Read `AGENTS.md:14–15`; it confirms no app code exists yet and Phase 0 is documents only.
- Read `.agent/T13-phase1-plan.md:66,73`; the multi-model bake-off report remains planned after the single-model Whisper-base baseline.
- The full-test figures and section 12 run addendum cite `.agent/T42-report.md`: corpus results (`.agent/T42-report.md:22–24`), row/model/confidence details (`.agent/T42-report.md:8,30,33`), Hausa ranges and warnings (`.agent/T42-report.md:34,36,47`), read-speech/resume limitations (`.agent/T42-report.md:25–28,46,49`), and run details (`.agent/T42-report.md:5,17`).
- The AVD notes cite `.agent/T39-report.md:32–43` and “secretary verified 20 Dec”; the scope update points to `DECISIONS.md` section 13 and `.agent/T43-report.md:5–7,19–24`.
- Exact searches found no `.agent/T44-brief.md` citations in `STATE.md` or `DECISIONS.md`; the final read confirmed the replacement sources.
- The final section 12 read shows the new addendum at `DECISIONS.md:152`. Section 13's heading and safeguards text remain unchanged at `DECISIONS.md:154–162`.
- No source placeholders remain in `STATE.md`, `DECISIONS.md`, or this report.

## Deviations
- Removed the stale claims that the full-test score was pending, smoke was the only result, T17 remained in progress, and the AVD user setting was pending. T42 completed the single-model baseline, while T13 keeps the multi-model bake-off report planned. The AVD note now cites T39 and records secretary verification on 20 December; the older smoke artifact and its historical role remain noted.
- The first broad `STATE.md` patch did not match and made no change. I re-read the target ranges, then applied smaller edits.
- The shell request for `git status --short`, `git log --oneline -10`, and a combined top-level listing was denied. The top-level directory was then read directly; repository status and log remain unchecked.

## Unproven
- The current `ANDROID_AVD_HOME` user-setting note carries the attribution “secretary verified 20 Dec”; the T39 report itself confirms only the earlier shell-level setting. I did not independently check the environment during this citation-only correction.
- T42 used local shards, a cached model, and offline flags, but no network monitor was run. The Hausa decoder limits' effect remains uninvestigated. The exact scoring-export licence and interview-speech quality remain unproven.
