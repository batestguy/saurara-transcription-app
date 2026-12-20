# T47 report - T46 fixes S1-S5 in evaluate.py, results unchanged

All five findings applied. Result values and CSV columns unchanged:
the writer code was not touched, the partial re-run reproduces T45's
exact per-row and corpus numbers, and the full-CSV resume appends nothing.

## Changed

- `evaluation/evaluate.py:31` - module docstring (S1+S5): states stored
  rows must be a prefix of the stream in stream order, stream order must
  not change between runs, hand-edited/reordered CSVs are unsupported,
  and resume must use `--local-parquet-dir` because the hub/streaming
  decoder has not been shown to give the same decoded duration/key.
- `evaluation/evaluate.py:160` - `RESUME_KEY_FIELDS`;
  `count_resume_keys` (`:164`) now raises `ValueError` on a short row
  (missing resume-key field) or extra fields instead of treating them
  as "" (S2).
- `evaluation/evaluate.py:196` - new `read_resume_counts()`: raises on
  an empty file, a header != `RESULT_COLUMNS`, short rows (via
  `count_resume_keys`), or a missing trailing newline (S2/S3).
- `evaluation/evaluate.py:462` - `evaluate()` resume block uses
  `read_resume_counts()`; O1 wording (`resume: N stored row(s) ...;
  matching recordings will be skipped`); S1: chose a printed WARNING
  (not a refusal) when resuming without `--local-parquet-dir` (`:469`).
- `evaluation/evaluate.py:602` - `_self_test_resume_loop()` called from
  `self_test()` (S4): stubbed stream+backend, temp dir; (a) second run
  appends zero rows, (b) deleting the first of two same-id/same-reference
  rows (durations 1.000/2.000) re-appends exactly that recording.
- `.agent/T47-progress.md`, `.agent/T47-report.md`.

## Verified

Pinned python, `HF_HUB_OFFLINE=1 HF_DATASETS_OFFLINE=1`, temp dirs under
`C:\Users\TOSHIBA\AppData\Local\Temp\opencode\T47\` (+ `T47-full`).
No network, no full scoring, tracked CSVs untouched.

1. `--self-test` exit 0. Output shows the loop test: run 2
   `resume: 2 stored row(s)` with no scoring lines (zero appended);
   after deleting the first duplicate row, run 3 `resume: 1 ...` with
   exactly one `[Hausa] 1991` scoring line; then `self-test OK`.
2. S1 warning check (stubbed stream/backend, existing valid CSV, no
   `--local-parquet-dir`): printed `WARNING: resuming without
   --local-parquet-dir: resume keys rely on the decoded audio duration,
   and the hub/streaming decoder has not been shown to produce the same
   duration as the local parquet decoder; use --local-parquet-dir for
   resume until that is checked (T47/S1)`, exit 0, nothing scored.
3. Error checks via `evaluate()` on tiny temp CSVs (no scoring):
   bad header -> `ValueError: ... header does not match RESULT_COLUMNS`;
   short row -> `ValueError: ... data row 2 is missing resume-key
   field(s) ['split', 'reference_text', 'audio_duration_s']`;
   no trailing newline -> `ValueError: ... does not end with a newline;
   its last line may be truncated`; empty file -> `ValueError: ...
   is empty (no header)`.
4. Partial-run re-proof (`--limit-per-condition 9 --overwrite`, temp
   dir): run 1 exit 0, 18 rows (1991 at 11.880 s and 10.740 s, same
   WER/CER as T45). Deleted first 1991 row -> 17 rows. Resume:
   `resume: 17 stored row(s) ... matching recordings will be skipped`,
   exactly one scoring line `[Hausa] 1991 WER=1.0000 CER=0.5096`,
   `combined: n_files=18 WER=0.7901 CER=0.3257` (identical to T45),
   re-added row equal to deleted on all fields.
5. Full-CSV copy resume (temp copy under new run name `t47-fullcopy`,
   no `--overwrite`): `resume: 1268 stored row(s) ...`, 0 scoring
   lines, `combined: n_files=1268`, copy still 1,268 rows and
   byte-identical (SHA256 `C2F4572D...37CB` before = after); tracked
   CSV hash unchanged.
6. `git status --short`: ` M evaluation/evaluate.py` (only tracked file
   modified) plus untracked `.agent/T45-report.md`,
   `.agent/T46-report.md`, `.agent/T47-report.md` (ticket reports,
   gitignored/untracked by design, not code). `git diff --stat` vs HEAD
   (includes T45's uncommitted diff): 1 file, 209 insertions,
   7 deletions.

## Deviations

- S1: warning chosen over a refusing guard (brief allows either) - a
  refusal could strand a legitimate hub resume once equivalence is
  shown; the warning states the unproven assumption at resume time.
- Resume console wording changed per optional O1 (`already-scored
  file(s) ... will be skipped` -> `stored row(s) ... matching
  recordings will be skipped`); `resume: N` prefix kept.

## Unproven

- Hub/streaming vs local parquet decoded-duration equivalence (S1) is
  still not checked - by design here, no network allowed; the warning
  is the mitigation until someone runs that comparison.
- Loop-level test uses a stub backend/stream; real-backend resume is
  covered only by checks 4-5 above.
- Truncated-tail handling is proven for a missing final newline and
  short rows, not for a kill mid-write leaving a newline-terminated
  partial last field set beyond the key fields (such a row is caught
  only if a key field or the summary breaks).
- Exact-key duplicate recordings (same duration to 0.001 s) still rely
  on occurrence order (carried over from T45, unchanged).
