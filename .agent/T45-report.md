# T45 report - resume safety when recording IDs repeat

Answer: yes, after this fix. A restarted/partial run keys "already done"
on more than `file_id`, so an unscored recording is never skipped just
because another recording shares its id; and the existing 1,268-row CSV
(no new column) is still recognised as fully done.

## Changed

- `evaluation/evaluate.py:31` - docstring "Resumable" paragraph rewritten:
  no longer says a rerun "skips file_ids already present"; states the new
  key (configuration, split, file_id, reference_text, audio_duration_s)
  plus occurrence order, and that no extra CSV column is needed.
- `evaluation/evaluate.py:141` - new pure helpers `resume_key(...)` and
  `count_resume_keys(rows)` (stdlib-only, so `--help`/`--self-test` still
  work anywhere). Occurrences are counted per key in CSV row order.
- `evaluation/evaluate.py:405` - in `evaluate()`, the old
  `done = {row["file_id"] ...}` set is replaced by
  `done_counts = count_resume_keys(...)`; the console line still prints
  `resume: N already-scored file(s) ...` (N = number of stored rows).
- `evaluation/evaluate.py:442` - stream loop now builds the same key per
  recording (duration formatted exactly as written to the CSV, `.3f`),
  counts its occurrence in stream order, and skips only when that
  occurrence is already in `done_counts`. The `samples is None` check
  moved just above the key build (it is needed to form the key).
- `evaluation/evaluate.py:516` - `self_test()` gains T45 asserts: two
  rows with same file_id + reference but different durations get distinct
  keys, and deleting the first leaves the second's key intact.
- `.agent/T45-progress.md`, `.agent/T45-report.md` - this ticket's files.

Design choice, and why not file_id-occurrence alone: repeated FLEURS ids
are the same sentence read by different speakers - in the local parquet,
ALL 215 repeated ha_ng ids and ALL 297 repeated en_us ids share identical
reference text, so (file_id, occurrence) is the only separator in the
brief's suggested scheme, and deleting the first of a pair would shift
occurrences and lose the wrong one. `audio_duration_s` is already stored
per row and separates the speakers (recomputed durations match the
tracked CSV for all 1,268 rows, 0 mismatches; exact
(file_id, reference, duration) keys repeat only 4 times in en_us and
0 in ha_ng, where occurrence order covers them). Keys use only existing
`RESULT_COLUMNS`, so the CSV format and all existing values are unchanged.

## Verified

All scoring runs: pinned interpreter
`C:\Users\TOSHIBA\AppData\Local\Temp\opencode\saurara-eval\venv\Scripts\python.exe`,
`HF_HUB_OFFLINE=1 HF_DATASETS_OFFLINE=1`, `--local-parquet-dir
C:\Users\TOSHIBA\AppData\Local\Temp\opencode\saurara-eval\fleurs`,
`--model-dir ...\hf-cache\hub\models--csukuangfj--sherpa-onnx-whisper-base\snapshots\bb53ee20...`,
temp results dirs under `C:\Users\TOSHIBA\AppData\Local\Temp\opencode\T45\`.
No network. No full scoring re-run. Tracked CSVs untouched (full CSV
SHA256 before = after = `C2F4572D4161E9BC6EB1AF06CA4359E25C9E6D8D6DD4A8A6351B71B54E8D37CB`).

Preflight (parquet id/transcription columns only): ha_ng 621 rows / 331
unique ids, first duplicate at index 8 (id 1991, first at 6); en_us 647 /
350, first duplicate at index 26. Tracked full CSV matches the parquet
stream order AND `reference_text` exactly for all 621 + 647 rows.

1. Partial-run falsifying test (`--limit-per-condition 9 --overwrite`,
   temp `--results-dir`, run 1 exit 0): scored 18 rows (9 Hausa + 9
   English). Hausa `file_id` 1991 appears twice - durations 11.880 s and
   10.740 s, same reference text - confirming a repeat inside the scored
   set. Deleted the FIRST 1991 row (data index 6, 11.880 s), leaving one
   1991 row (17 rows). Re-ran the same command WITHOUT `--overwrite`:
   console printed `resume: 17 already-scored file(s) ... will be
   skipped`, then exactly one scoring line `[Hausa] 1991 WER=1.0000
   CER=0.5096 conf=unavailable`, summary back to `combined: n_files=18`.
   Recount: 18 rows; the re-added row equals the deleted row on ALL
   fields (reference_text, audio_duration_s 11.880, hypothesis_text).
   This deletes the first occurrence, which even a plain
   (file_id, occurrence) scheme would get wrong. Old code would have
   skipped it - reasoned from the old code (done set held `1991` from the
   kept row, old lines 368/398), not re-demonstrated against old code.
2. Existing full-CSV compatibility: copied the tracked 1,268-row CSV
   unchanged to the temp results dir under the same run name, resumed
   WITHOUT `--overwrite` (no limit). Printed `resume: 1268
   already-scored file(s) ... will be skipped`, scored 0 files (0
   `[Hausa]`/`[English]` scoring lines in the log), summary
   `combined: n_files=1268`, copy still 1,268 rows and byte-identical
   (SHA256 unchanged). Run streamed/decoded the parquet to test skips;
   it did not score anything.
3. `--self-test`: exit 0, output `self-test OK: normalisation, WER/CER
   (incl. empty ref), corpus rates` (now incl. the T45 resume-key
   asserts). `--help` OK.
4. `git status --short`: ` M evaluation/evaluate.py` plus untracked
   `.agent/T45-report.md` (progress file is gitignored).
   `git diff --stat`: `evaluation/evaluate.py | 71 +++... 1 file changed,
   65 insertions(+), 6 deletions(-)`. No tracked results CSV modified.

## Deviations

- Key includes `audio_duration_s` (and reference_text) on top of the
  brief's suggested (config/split, file_id, occurrence), because repeated
  ids share identical references: without the duration, deleting the
  first of a duplicate pair would shift occurrences and the resume would
  rescore the kept twin while skipping the deleted one. Still no new CSV
  column, per the brief's preference.
- Deleted the first (middle-of-file) occurrence of the duplicated id
  rather than the last - the harder case, and the one the brief calls
  "ideally" (file_id still present on a kept row). It passes.
- Did not re-run the pre-fix code to demonstrate the old skip; reasoned
  from the old lines instead (keeps the diff to the fixed file only).

## Unproven

- The transformers-backend and streaming-`datasets` paths were not run
  (only the sherpa local-parquet path, as in T42). The key logic is
  backend-agnostic and the duration is computed from the decoded samples
  the same way on both paths, but that is reasoning, not a run.
- Two recordings identical on (configuration, split, file_id,
  reference_text, duration to 0.001 s) - 4 such exact keys exist in
  en_us - still rely on occurrence order: if exactly one of that exact
  pair's rows were deleted from a CSV, the survivor would be miscounted.
  No such case was constructed; an interrupted (prefix-only) CSV, which
  is the real restart case, is unaffected.
- A CSV whose rows were reordered or hand-edited (other than single-row
  deletion) is not handled - occurrence reconstruction assumes stored
  rows are in stream order, true for anything this script appends.
- sherpa token-limit warnings seen during run 1 are pre-existing backend
  behaviour on long Hausa utterances, unrelated to this fix.
