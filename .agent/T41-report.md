# T41 report

## Changed
- `STATE.md:7–8` — updated scoring status; removed the network-blocked wording.
- `STATE.md:23–25` — corrected the licence counts and recorded the exact export’s open licence gate.
- `STATE.md:36–41` — added the smoke results and current Phase 1 owner checklist.
- `STATE.md:43–55` — replaced the stale “no virtual device” and setup instructions with the verified AVD status and remaining tests.
- `STATE.md:70–78` — reordered next-session work and retained the pending owner checklist.
- `STATE.md:80–85` — corrected the limits and remaining unproven work.

## Verified
- Before the edit, `STATE.md` was dated 20 December 2026 (morning) and had 85 lines. It still said the smoke run was blocked and no scores existed (lines 8, 35, 76), that no virtual device existed or had booted (lines 37, 44, 77, 83), and that the export licence was unchecked (lines 35, 78).
- The existing note also records Phase 0, Android image installation and D: paths, Docker status, and owner checklist items that must be retained.
- T38 confirms an offline `smoke-t17` run with 2 files per language and 4 CSV rows: English WER 0.0750 (3/40 words), Hausa WER 1.2917 (62/48), combined WER 0.7386 (65/88) and CER 0.2484 (120/483). Confidence is unavailable for all rows. Full-test scores for 621 Hausa and 647 English files remain unproven; these smoke results are not a quality estimate (`.agent/T38-report.md:17,28–38,45–47`).
- T39 confirms the `saurara` AVD exists and cold-booted headlessly to `sys.boot_completed=1` in 231 seconds; acceleration reports WHPX usable. `ANDROID_AVD_HOME=D:\Android\.android\avd` was needed in the shell and is not set in the user environment. Warm boot, windowed UI, and phone performance checks remain undone (`.agent/T39-report.md:3,25–40,42–50`).
- T40 confirms the exact `csukuangfj/sherpa-onnx-whisper-base` export snapshot has no licence tag, README, or LICENSE in the checked API listing; the README fetch exposed no HTTP status. The export remains `to check`, and bundling is not cleared. The source `openai/whisper-base` Apache-2.0 check does not cover the converted export (`.agent/T40-report.md:7–19`).
- `LICENCE-AUDIT.md` closing summary confirms 31 rows: 14 allowed, 0 share-alike note, 1 refused, 0 conflicts, and 16 to check (line 76).
- Direct CSV read confirms 4 data rows (2 `ha_ng`, 2 `en_us`) and `confidence_status=unavailable` in each. The four per-file WER values and row counts reconcile with T38's totals (`evaluation/results/smoke-t17-per-file.csv:1–5`).

## Deviations
- The shell was denied. I used the patch tool, but stopped at the brief’s 8-step checkpoint after writing the update; no post-edit read or `Get-Content STATE.md | Measure-Object -Line` command was run.

## Unproven
- Post-edit line count and grep/read confirmation that every stale phrase is gone were not performed. The owner’s decision on `ANDROID_AVD_HOME`, the full-test scoring run, and the export’s bundling licence remain open.
