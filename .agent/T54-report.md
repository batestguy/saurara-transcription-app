# T54 report — Colab Omnilingual notebook

## Changed
- `evaluation/colab-omnilingual.ipynb` — written (77,106 bytes at last generation), 9 cells in brief order: top markdown, Setup, Fetch, Code, probe markdown, Probe, full-run markdown, Full run, Finish. Generated programmatically from current `evaluation/evaluate.py` + `evaluation/test-manifest.csv` (base64-embedded).
- `.agent/T54-report.md`, `.agent/T54-progress.md` — this report/progress.
- Scratch only: `C:\Users\TOSHIBA\AppData\Local\Temp\opencode\T54\build_notebook.py`, `verify_notebook.py`.
- No other repo files touched. No commit/push.

## Verified
- Notebook JSON parses, nbformat 4 minor 5; every code cell passes `ast.parse` after stripping `%`/`!` lines.
- Embedded copies byte-identical to repo files (evaluate.py 37,527 bytes sha256 2b1276ea…; manifest 3,184 bytes sha256 bfcddaa3… — full hashes in appendix below).
- Brief literals present: pinned revision/sizes/sha256, FLEURS URLs and byte sizes, expected probe numbers, full run-name, Drive/download finish cell. Probe cell has `--overwrite` + limit 4 + 2 threads; full-run cell has no overwrite/limit argument.
- Local inputs present at exact brief sizes; venv python 3.12.13, sherpa-onnx 2.0.4, pyarrow 26.0.1.

## Deviations
- Stopped on owner's instruction before completing the local 4+4 probe dry-run; that run returned no output and a failure exit, so no probe numbers were produced in this ticket.
- Two cosmetic regenerations during checking (Drive literal path / download comment) — no functional change.

## Unproven
- Local probe dry-run NOT completed: expected Hausa WER 0.3980/CER 0.0818, English WER 0.1818/CER 0.0726 remain unverified this ticket (they are T52's numbers, quoted in the notebook).
- Colab-only behaviour untested: download URLs/resume logic, pip install cell, `google.colab.files.download`, Drive mount/copy cell, free-CPU runtime timing (2–4 h estimate is from T52 RTF, not measured on Colab).
## Inputs checked (step 1)
- Read T52 report (probe Hausa WER 0.3980 CER 0.0818; English WER 0.1818 CER 0.0726; combined 0.2957/0.0775; revision 6abf1ece...), T49 licence note (model repo, sizes, sha256), T38 lines 29-31 (FLEURS URLs+sizes), evaluate.py main() args, T42 full-run shape.
- Local: venv python 3.12.13, sherpa-onnx 2.0.4, pyarrow 26.0.1; model dir and both parquet files present at exact brief sizes (365352120, 86423, 769629837, 401722686).
- Generated `evaluation/colab-omnilingual.ipynb` programmatically from the current `evaluation/evaluate.py` and `evaluation/test-manifest.csv` (base64-embedded copies, sha256 asserted in the notebook's Code cell).
## Verified (notebook checks, before probe re-run)
- Generator + verifier in scratch `...\Temp\opencode\T54\` (`build_notebook.py`, `verify_notebook.py`).
- Notebook JSON parses, nbformat 4 (minor 5), 9 cells in brief order (top markdown, Setup, Fetch, Code, probe markdown, Probe, full-run markdown, Full run, Finish).
- Every code cell passes `ast.parse` after stripping `%`/`!` magic lines.
- Embedded copies byte-identical: EVALUATE_PY_B64 37527 bytes sha256 2b1276ea382e936b1b027cbae0de5676c53070d5073770cadf15cccb6c72dc9c == repo `evaluation/evaluate.py`; MANIFEST_B64 3184 bytes sha256 bfcddaa3d652749f88af0f6767c62a05caa540092b993d3f77842a7e5535aaca == repo `evaluation/test-manifest.csv`. Probe cell carries `--overwrite`/`--limit-per-condition 4`/`--num-threads 2`; full-run cell carries no `--overwrite` arg and no limit (the words appear only in its comment).
