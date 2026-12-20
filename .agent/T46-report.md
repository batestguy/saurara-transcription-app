# T46 report: does the T45 resume-key fix make resume safe?

Verdict: PASS WITH NOTES (ship with fixes S1-S4; S5 is a docstring change).

Question: does the new resume key stop a restarted or partial run from skipping an unscored
recording whose file_id repeats, while the existing 1,268-row full-test CSV is still treated as
fully done and no result values change?

Short answer: yes, for a CSV whose rows are a prefix of the stream, which is what a restart
produces. The key uses the same five fields on the reading path and the writing path, and a
recording whose key has no stored row is never skipped. Three things are not shown: the default
(hub) resume path, short or hand-edited rows, and the CSV header. Nothing was executed. The shell
was refused for the self-test and for the real-data key check (see Deviations).

Top finding: S1. The default resume path decodes audio from the hub (evaluation/evaluate.py:374-384).
The key uses the decoded length (:441). No run shows the hub decoder gives the same length as the
local parquet decoder. If it does not, every stored row misses, all 1,268 recordings are re-scored
and appended, and the summary double-counts.

## Changed
Nothing in the repo. Written: .agent/T46-report.md and .agent/T46-progress.md only.

## Verified (by reading, or by a command whose output I saw)
- `git status --short`: ` M evaluation/evaluate.py` and `?? .agent/T45-report.md`. HEAD 9f805ba.
- `git diff evaluation/evaluate.py`: five hunks, all in the resume path or the self-test. 65 lines
  added and 6 removed, which matches T45's stat (T45-report.md:87-88). No hunk touches the writer
  (evaluate.py:422-470), so per-row values are unchanged by the code.
- Key identity, by reading the code:

| field | CSV reading path | stream path | writer |
|---|---|---|---|
| configuration | :163 `r.get("configuration")` | :439 `row["configuration"]` | :452 |
| split | :163 `r.get("split")` | :439 `row["split_name"]` | :453 `row["split_name"]` |
| file_id | :164 `r.get("file_id")` | :439 `fid` (set at :436) | :451 `fid` |
| reference_text | :164 `r.get("reference_text")` | :440 `ex["reference"]` | :455 `ex["reference"]` |
| audio_duration_s | :165 `r.get("audio_duration_s")` | :441 `f"{len/sr:.3f}"` | :449 same expression, :462 `f"{duration:.3f}"` |

- Skip rule (:442-445). Occurrence is counted over every stream item before the skip. The
  synthesised id for a blank file_id uses the enumerate index (:431, :436), which the skip does
  not change, so it is also stable across runs. For a key with c stored rows, positions 0..c-1 are
  skipped and the rest are scored. This is correct when stored rows are a prefix in stream order,
  which is what the script's own append produces.
- The T42 defect is real. The old code keyed on file_id alone (removed lines in the diff). See
  .agent/T42-report.md:46.
- T42-report.md:35 reconciles the tracked CSV: 621 + 647 rows equal the parquet metadata counts. So
  the old defect did not drop recordings from this CSV.
- T45's line references (:31, :141, :405, :442, :516) point at the right code.
- Consumers. `summarize_csv` (:476-496) reads columns by name. `RESULT_COLUMNS` (:72-80) is
  unchanged. A grep for "per-file" over py, R, qmd, md, yml, yaml, ipynb, json and toml found no
  other code reader. The other hits are reports, plus STATE.md:40 and :44, which cite numbers and
  do not read the file.

## Findings

### Blocking
None.

### Should fix

S1. The default resume path is not shown to produce the same key. The hub path is at
evaluation/evaluate.py:374-384 and the local path at :318-373. The key at :441 uses the decoded
length. The default is the hub path (:552-554 help text; :572 passes `local_parquet_dir`, default
None). T45-report.md:106-109 says the streaming path was not run. If the lengths differ, every
stored row misses, every recording is re-scored and appended (duplicates), and `summarize_csv`
(:473, :476-496) double-counts. Fix: compare hub and local lengths on all 1,268 items before any hub
resume and record the result, or state in the docstring that resume must use `--local-parquet-dir`.

S2. Short or partly written rows. At :163-165 a missing field reads as None, and `resume_key`
turns it into "", which matches nothing. So a short row is not counted, its recording is re-scored
and appended (:450-470, mode "a" at :409), and the same stream position ends up in the file twice.
If the last line was cut off mid-write, the new row is glued onto it, because there is no check for
a trailing newline. This is pre-existing in part: a short row already breaks the summary, because
`int(float(None))` at :131-132 is reached through :473. Likelihood is low. Fix: raise on rows with
missing fields in `count_resume_keys`, and check the last byte of the file before appending.

S3. The header is not checked on resume. At :409 and :422-426, mode "a" never compares the
existing header with `RESULT_COLUMNS` (:72-80). A zero-byte or header-less file gets rows with no
header. A reordered header gets misaligned rows, because DictWriter writes in `RESULT_COLUMNS`
order. This is pre-existing, but T45's claim that existing CSVs resume depends on this header.
Fix: compare `DictReader.fieldnames` with `RESULT_COLUMNS` before resuming, and raise on mismatch.

S4. The self-test does not exercise the loop. The new asserts at :516-530 check only the two
helpers, on hand-written rows. Nothing checks that a second run appends zero rows, or that deleting
the first of a duplicated id re-scores that row. T45 ran both checks by hand on real data
(T45-report.md:59-81), but neither is kept in the repo. Fix: a stdlib-only test that monkeypatches
`iter_condition_examples` with a tiny fixture and a stub backend, runs `evaluate()` twice, and
asserts zero rows on the second run.

S5. The occurrence assumption is not written in the code. The docstrings at :143-149 and :158-159
say that identical recordings fall back to stream order. They do not say that stored rows must be a
prefix in stream order, that stream order must not change between runs, or that hand edits break
this. T45 says so only in its own report (Unproven 2 and 3, T45-report.md:110-118). Fix: two
sentences in the docstring.

### Optional

O1. :406-407 prints the number of stored rows as "will be skipped". Some stored rows may not match
any stream item. Wording only.

O2. :437-438 the no-audio check now runs before the skip. An already-stored recording with no audio
now raises, where the old code skipped it. Probably better. Say so in the commit message.

O3. Wording. The brief calls the four pairs "byte-identical". T45 calls them "exact (file_id,
reference, duration) keys" (T45-report.md:39). The five fields match. The audio itself is not shown
to match. Also, "repeat only 4 times" (T45-report.md:39) is ambiguous: four keys each seen twice, or
four extra rows. Use the precise term.

O4. T45's counts (215, 297, 331, 350, 4, 0) were not re-derived. They are internally consistent:
621 - 331 = 290 extra ha_ng rows; 647 - 350 = 297 extra en_us rows, which fits 297 ids seen twice
plus 53 seen once. T42-report.md:46 gives the same 331 and 350.

## Deviations
- The shell refused `Get-Date` (step 4), the pinned-Python key comparison (step 11) and
  `evaluate.py --self-test` (step 12). I did not retry, per the brief. Those checks are "not
  executed", not "passed".
- Progress lines use step numbers, not HH:MM, because the clock was refused.
- I went over budget: about 16 tool calls against a budget of about 10, and past the "stop at about
  7" point. The two decisive checks were refused, so the extra calls went to reading. I did not
  inspect T45's raw console log (.agent/T45-progress.md), which the brief does not ask for.

## Unproven
- The self-test passes. T45 says exit 0 (T45-report.md:82-84). I did not run it. By reading, the
  asserts at :524-530 are correct.
- Every stored row matches its stream key, in order, across all 1,268 positions. T45 says so
  (T45-report.md:54-57). Not re-derived.
- The resume run scored 0 files (T45-report.md:74-81). Transcribed by the builder; the raw log was
  not checked.
- The header of the 1,268-row CSV equals `RESULT_COLUMNS`. Not inspected. T17-report.md:15 gives the
  smoke file's header as 26 columns, the same count.
- The hub decoder gives the same length as the local decoder (S1).
- Behaviour after a real kill in the middle of a write (S2).
- Whether the four exact-key pairs have identical audio (O3).

## Single check before believing it
With the pinned Python, rebuild the resume key from the local parquet for every ha_ng and en_us test
item, and compare the keys in order with the 1,268 stored rows. Expect 621 and 647 equal pairs and
zero items that would be re-scored. This is the check the shell refused.

Verdict: PASS WITH NOTES. Ship with fixes S1-S4. The key is sound by reading; nothing was executed.
