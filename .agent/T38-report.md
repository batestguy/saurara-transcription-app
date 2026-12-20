# T38 report — FLEURS local parquet + smoke-t17 rerun

Status: DONE. Both shards downloaded resumably (single curl each, no resume needed),
local reading works, and the smoke run produced 4 real rows offline.

## Changed
- evaluation/evaluate.py:276 iter_condition_examples() gains local_parquet_dir; :283-352 local branch reads <dir>/<config>/<split>/*.parquet via pyarrow batches + minimal RIFF WAV decode (:301 comment); hub streaming remains default at :353ff
- evaluation/evaluate.py:352 evaluate() (+param :355, pass-through :394)
- evaluation/evaluate.py:475 main() adds --local-parquet-dir at :493, passed at :513
- evaluation/results/smoke-t17-per-file.csv: 4 data rows appended (was header-only)
- Downloads outside repo: C:\Users\TOSHIBA\AppData\Local\Temp\opencode\saurara-eval\fleurs\ha_ng\test\0000.parquet (769,629,837 bytes) and ...\en_us\test\0000.parquet (401,722,686 bytes); logs in ...\Temp\opencode\T38\
- Note: git status also shows LICENCE-AUDIT.md modified and .agent/T39-report.md, T40-report.md untracked — not mine (parallel work), untouched by T38.

## Verified
- Preflight: venv python 3.12.13 OK; curl 8.0.1; Whisper-base snapshot bb53ee204431c90d314c1cc08d28d23e5b7927cc under hf-cache\hub\models--csukuangfj--sherpa-onnx-whisper-base\snapshots\; smoke CSV header-only before run; C: 70.1 GB free.
- Downloads: ha_ng DONE 07:35:53 size=769629837 curl_exit=0; en_us DONE 07:37:09 size=401722686 curl_exit=0 — both exactly the expected byte counts, one curl invocation each (well under 16-request budget; no HEAD checks needed).
- Parquet opens (pyarrow): ha_ng 621 rows, en_us 647 rows; cols=[id,num_samples,path,audio,transcription,raw_transcription,gender,lang_id,language,lang_group_id].
- Failures found and worked around without installs: datasets local-parquet audio decode needs torchcodec (absent); stdlib wave rejects format 3 (IEEE float). Local branch therefore parses RIFF chunks itself (verified fmt=(3, mono, 16000 Hz, 32-bit)).
- `evaluate.py --help` exit 0 (shows --local-parquet-dir); `--self-test` OK; `py_compile` exit 0.
- Smoke command (venv python, HF_HUB_OFFLINE=1 HF_DATASETS_OFFLINE=1, so zero network):
  `python evaluation/evaluate.py --run-name smoke-t17 --limit-per-condition 2 --local-parquet-dir C:\...\saurara-eval\fleurs --model-dir C:\...\snapshots\bb53ee204431c90d314c1cc08d28d23e5b7927cc`
  Exit 0. Output summary (verbatim):
  ```
  [Hausa] 1801 WER=1.0000 CER=0.3262 conf=unavailable
  [Hausa] 1833 WER=1.5833 CER=0.5185 conf=unavailable
  [English] 1904 WER=0.0526 CER=0.0101 conf=unavailable
  [English] 1675 WER=0.0952 CER=0.0278 conf=unavailable
  English: n_files=2 WER=0.0750 (3/40 words) CER=0.0193 (4/207 chars)
  Hausa: n_files=2 WER=1.2917 (62/48 words) CER=0.4203 (116/276 chars)
  combined: n_files=4 WER=0.7386 (65/88 words) CER=0.2484 (120/483 chars)
  ```
  (Full run printed the 3 SKIP manifest lines and LIMITATION lines; one sherpa token-limit warning on a Hausa file.)
- Per-file rows in evaluation/results/smoke-t17-per-file.csv (file_id, condition, wer, cer, ref_words, confidence_status):
  - 1801, Hausa, 1.000000, 0.326241, 24, unavailable
  - 1833, Hausa, 1.583333, 0.518519, 24, unavailable
  - 1904, English, 0.052632, 0.010101, 19, unavailable
  - 1675, English, 0.095238, 0.027778, 21, unavailable
  confidence_detail: "backend result carries no per-word probabilities (encoder family: whisper-encoder-decoder (seq2seq, not CTC))" — honest for this export.

## Deviations
- Local reading uses pyarrow + hand-written RIFF float decode instead of datasets.load_dataset("parquet",...), because datasets audio decoding requires torchcodec (not installed; installs forbidden). Brief allowed either route ("e.g.").
- Model dir passed explicitly (--model-dir to the cached snapshot) so the offline run needs no hub lookup; brief anticipated this ("check --help ... for the exact model-dir flag").
- Downloads completed in one curl each (~2.5 and ~1.3 min) — no resume loops were needed despite the flaky-network warning.

## Unproven
- Full-test scores (621 Hausa + 647 English): only limit=2/condition run. Hausa WER >1 on these 2 files reflects Whisper-base's weak Hausa (hypotheses are phonetic attempts; one hit the decoder token limit) — n=2 is a smoke, not a Hausa quality estimate.
- Hub streaming path (default) was not re-run; it is unchanged code but still unproven on this network.
- Transformers fallback backend remains untested (unchanged from T17).
- Whether these 4 file_ids are the first 2 rows of each shard in file order: yes by construction (iterator order, limit breaks), but no independent id list was cross-checked.
