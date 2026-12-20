# T42 — full FLEURS test scoring run (1,268 files, local, offline)

Question: can `evaluation/evaluate.py` score all 621 Hausa (`ha_ng`) + 647 English (`en_us`)
FLEURS test files locally/offline with the cached Whisper-base int8 export and write one real
result row per file? **Yes — completed in one uninterrupted run, 08:27:04 → 10:30:43 (≈2 h 04 min).**

## Changed
- `evaluation/results/whisper-base-fleurs-test-full-per-file.csv` — new, 1,268 data rows (+header = 1,269 lines), single background run, `--num-threads 6`, offline flags set.
- `evaluation/results/probe-t42-per-file.csv` — created for the timing probe, then **deleted** after copying its timing (per brief step 5).
- `.agent/T42-report.md` — this report (incremental skeleton → final).
- `.agent/T42-progress.md` — timestamped start/probe/poll/done lines.
- Scratch only: `C:\Users\TOSHIBA\AppData\Local\Temp\opencode\T42\full-run.log` (+ `.err.log`, `.pid`) and `T42-probe.log`.
- No code changed. `evaluation/evaluate.py` was **not** edited by T42; smoke CSV, manifest, STATE/DECISIONS/LICENCE-AUDIT, `shared/**` untouched by T42.

## Verified
- Probe (4+4, `--limit-per-condition 4 --overwrite`, `HF_HUB_OFFLINE=1 HF_DATASETS_OFFLINE=1`, threads 6): 72.7 s total incl. startup. English corpus WER 0.0909 (8/88); Hausa WER 1.5510 (152/98). Estimate recorded before the full run (~2.5–3.2 h at marginal 7–9 s/file); actual full run was faster (English clips decode much faster): 2 h 04 min ≈ 5.8 s/file average.
- Full-run command (repo root, pinned venv python `...\saurara-eval\venv\Scripts\python.exe`, model snapshot `bb53ee2…`, both offline env flags set): `evaluation/evaluate.py --run-name whisper-base-fleurs-test-full --local-parquet-dir C:\Users\TOSHIBA\AppData\Local\Temp\opencode\saurara-eval\fleurs --model-dir <snapshot> --num-threads 6`, detached via `Start-Process` (PID 20072), stdout/stderr to `T42\full-run.log` / `.err.log`. No restart was needed; no `--overwrite` used.
- Final summary block, verbatim from `full-run.log`:

```
=== OVERALL (corpus WER = sum word edits / sum reference words) ===
English: n_files=647 WER=0.1128 (1644/14571 words) CER=0.0526 (4410/83878 chars)
Hausa: n_files=621 WER=1.5451 (24617/15932 words) CER=0.6880 (59267/86146 chars)
combined: n_files=1268 WER=0.8609 (26261/30503 words) CER=0.3745 (63677/170024 chars)
LIMITATION: Read-speech only (FLEURS ha_ng / en_us test splits).
LIMITATION: Mock interviews do not exist yet: NOT measured; read-speech scores are not real-world interview evidence.
LIMITATION: Mixed speech: no data, NOT measured (gap row in the manifest).
LIMITATION: Test items must never be used for training (Phase 2 hold-out).
Normalisation: casefold-lowercase; Unicode punctuation (category P*) -> space; collapse whitespace runs to one space; strip
Backend/model: sherpa_onnx csukuangfj/sherpa-onnx-whisper-base (whisper-encoder-decoder (seq2seq, not CTC))
```

- Independent recount of the final CSV (pinned venv python, csv module): total 1268 rows; `language_condition` Hausa=621, English=647; `wer`/`cer` present and numeric on all 1,268 rows (0 missing, 0 empty hypotheses/references); `confidence_status` = `unavailable` on all 1,268 rows with detail "backend result carries no per-word probabilities (encoder family: whisper-encoder-decoder (seq2seq, not CTC))"; `model_id` = `csukuangfj/sherpa-onnx-whisper-base` on all rows.
- Per-file ranges: Hausa WER min 0.6923 / median 1.2593 / max 4.3750 (mean 1.5603), CER median 0.6140; English WER min 0.0000 / median 0.0870 / max 1.0357 (mean 0.1147), CER median 0.0331.
- Cross-check against source: pyarrow metadata on both local parquets = 621 (`ha_ng`) and 647 (`en_us`) rows — exactly the CSV counts. The script writes one CSV row per parquet row in a fresh run (its `done` set is only loaded at startup and not updated during the run), so 621+647 rows out = every source row scored once.
- stderr log: 363 sherpa "decode stopped at the token limit" warnings and 70 "waves less than 30 seconds … process only the first 30 seconds" notices — warnings, not errors; no traceback; process exited with the CSV complete.

## Deviations
- Probe CSV deleted after timing was copied (brief allowed either; chose delete for a clean results dir).
- Polls used ~9.3-minute sleeps (560 s) rather than 90–120 s, per the brief's own instruction to poll less often if the run would need >~20 polls; total steps ≈ 30 tool calls vs the ~25-step budget — the overrun is the polling cadence at the shell's 600 s timeout cap, not extra work.
- Mid-run, the project `AGENTS.md` changed (consent-gated retraining-upload scope, Phase 11; NDPA wording). No effect on T42: this run scores a test set only and trains on nothing. Noted here so the change is not mistaken for T42 work.
- `git status` at the end showed unrelated working-tree modifications I did not make (`evaluation/evaluate.py` +72/−5, `evaluation/results/smoke-t17-per-file.csv` +4, `STATE.md`, `DECISIONS.md`, etc., plus untracked T38–T43/T41 reports). T42 wrote only the paths listed under Changed; these pre-date/coincide with parallel tickets. The running process had already loaded `evaluate.py` at 08:27, so any later edit could not have affected this run's output — but the reviewer should confirm who made those edits.
- No script changes for speed; threads raised 4 → 6 as the brief permitted.

## Unproven
- **Resume safety (important):** FLEURS `id` is NOT unique per recording — 331 unique ids for 621 Hausa rows, 350 for 647 English rows (same id+reference reused across speakers/recordings). The script's resume logic keys on `file_id` alone, so a restarted run would skip every row whose id appears in the existing CSV — including never-scored recordings that share an id. This run completed in a single pass with no restart and counts match the parquet totals exactly, so **this CSV is complete**; but do not rely on resume for a future partial run without fixing the key (e.g. configuration + row index/path).
- Hausa scores are very poor (corpus WER 1.5451, CER 0.6880) and are partly shaped by decoder limits visible in the log: 363 token-limit truncations and 70 clips truncated at 30 s. Whether prompt/language settings, decoding options, or a different model would change Hausa materially was not tested — T42 only proves the pipeline runs end-to-end offline and writes honest rows.
- Confidence remains unavailable for every row (Whisper seq2seq via this exporter returns no per-word probabilities) — the wide WER>1 tail on Hausa therefore cannot be triaged by confidence from this run.
- Read-speech (FLEURS) scores only: no mock-interview or mixed-speech evidence exists, per the summary's own LIMITATION lines. Nothing here supports real-world interview accuracy claims.
- Offline-ness rests on the `HF_HUB_OFFLINE=1` / `HF_DATASETS_OFFLINE=1` env flags and local-only paths actually used (parquet dir + cached snapshot); no network monitor was run.
