# T17 report — IN PROGRESS, BLOCKED ON NETWORK (20 Dec 2026, 05:57)

Status: the script is written and its model path is proven; the FLEURS
smoke run could not fetch its data on this machine's network (see
Verified). No further attempts tonight, per secretary instruction. Next
session: pre-fetch the FLEURS ha_ng/en_us test parquet shards with a
resumable download (or run the smoke on Colab, T18), then rerun the
same smoke command. The full scoring run did NOT happen.

## Changed
- evaluation/evaluate.py:52 normalisation rule constant; :79 normalise(); :87 edit_distance(); :104 wer_cer(); :123 corpus_rates() (overall = sum edits / sum ref lengths, not mean of rates)
- evaluation/evaluate.py:136 read_manifest() — only included_phase1_test rows; gap/unresolved rows printed as SKIP, never errors
- evaluation/evaluate.py:158 _confidence_from_result() — per-word prob if exposed, else explicit unavailable + reason; :175 SherpaBackend (primary); :239 sherpa_backend_for_language() (per-language recognizer); :209 TransformersBackend (fallback, untested); :276 iter_condition_examples() (datasets streaming); :291 evaluate() (resumable append+flush per file); :369 summarize_csv() (per-condition + combined, prints limitations); :393 self_test(); :412 main() CLI
- evaluation/requirements.txt:1 pinned env (pip freeze, py3.12.13 win_amd64): direct sherpa-onnx==2.0.4, datasets==5.2.0, numpy==2.5.5, huggingface_hub==2.8.0 + pinned transitives
- evaluation/results/smoke-t17-per-file.csv:1 header only (26 columns) — left by the failed smoke runs; a rerun with the same run-name resumes from it (0 done rows)
- .agent/T17-report.md:1 this report; .agent/T17-progress.md:1 progress log. No audio/weights in repo: venv, pip cache, model snapshot all under C:\Users\TOSHIBA\AppData\Local\Temp\opencode\saurara-eval\ (model snapshot bb53ee204431c90d314c1cc08d28d23e5b7927cc). git status check was interrupted by server restarts — recheck next session (plainly unproven).

## Package licences (checked 2026-12-19, before install; for T27)
- sherpa-onnx 2.0.4 — Apache-2.0: PyPI metadata "Apache licensed, as found in the LICENSE file" (https://pypi.org/pypi/sherpa-onnx/json) and T14 read of https://raw.githubusercontent.com/k2-fsa/sherpa-onnx/master/LICENSE ("Apache License Version 2.0"). cp312-win_amd64 wheel exists on PyPI.
- datasets 5.2.0 — Apache-2.0: PyPI classifier "License :: OSI Approved :: Apache Software License" (https://pypi.org/pypi/datasets/json).
- huggingface_hub (datasets/sherpa transitive; exact version pinned in requirements.txt after install) — Apache-2.0 classifier on PyPI 2.8.0 metadata read.
- soundfile/jiwer/transformers/openai-whisper: checked, NOT used. Script implements WER/CER itself (stdlib Levenshtein) and resamples with numpy, so no extra audio/scorer package. jiwer 4.0.0 PyPI metadata showed no licence field — avoided regardless.
- Model: csukuangfj/sherpa-onnx-whisper-base int8 (source openai/whisper-base Apache-2.0 per T14); per-repo export licence line still to read at download (T14 §8 gap) — will record from HF cache card if fetched.

## Verified
- `python evaluation/evaluate.py --help` (py312 stdlib): usage printed, exit OK.
- `python evaluation/evaluate.py --self-test`: "self-test OK: normalisation, WER/CER (incl. empty ref), corpus rates".
- `python -m py_compile evaluation/evaluate.py`: OK.
- HF API (3 requests): google/fleurs parquet ha_ng/test and en_us/test each 1 shard; csukuangfj/sherpa-onnx-whisper-base files = base-{encoder,decoder}.int8.onnx, base-{encoder,decoder}.onnx, base-tokens.txt, test_wavs/.
- Installs (venv py3.12.13, outside repo): sherpa-onnx==2.0.4 + numpy==2.5.5 + huggingface-hub==2.8.0 OK; datasets==5.2.0 OK on retry with --resume-retries (first attempt failed only on pyarrow-26.0.1 download: incomplete 17.3/29.1 MB, network).
- Model path proven end-to-end on the export's own sample: transcribed test_wavs/0.wav (16 kHz, 6.625 s) to "After early nightfall, the yellow lamps would light up here and there, the squalid quarter of the brothels." Result fields: tokens present, timestamps=[], words=[], ys_log_probs len 0 — this int8 export has no cross-attention outputs, so per-word confidence is correctly explicit "unavailable" for the sherpa path (Whisper = encoder-decoder, not CTC; still no probs shipped).
- Smoke attempt 1 (limit 2/condition, run smoke-t17): FAILED — repeated "read operation timed out" / "[Errno 11001] getaddrinfo failed" GETs of parquet-data/ha_ng/test-00000-of-00001.parquet until datasets retries exhausted; header-only CSV.
- Smoke attempt 2 (same command, 10-min guard, after secretary killed a hung PID 9592 in SynSent): printed the 3 SKIP lines for manifest gap rows, then the same ha_ng parquet timeouts/getaddrinfo (reached retry 2/20); server restart ended the guard shell. CSV still header-only (1 line). NO scores were produced; none are claimed.
- Transformers fallback backend: written, never run (sherpa worked).

## Deviations
- Chose sherpa-onnx (primary plan) — it installed and transcribed fine. Pure-Python WER/CER + numpy resampling instead of jiwer/librosa/soundfile: fewer installs, deterministic, and jiwer's PyPI page showed no licence field.
- Confidence comes out "unavailable" on the sherpa path (verified empty words/ys_log_probs) — this is the honest flag the brief requires, not a missing feature; a future attention-export model could enable timestamps.
- Smoke data fetch used datasets streaming as planned; it is the step the local network cannot do. Suggested next-session fix: resumable hf_hub_download of the two test parquet shards into the temp cache, then point datasets at local files (or just run on Colab in T18).

## Unproven
- Any FLEURS WER/CER number: zero test files scored. Per-file and overall scores, resume-skip behaviour on real rows, and the transformers fallback remain unproven until a successful smoke run.
- git status cleanliness (no audio/weights in repo) — check interrupted by server restarts; next session must run it.
- Per-repo licence line inside csukuangfj/sherpa-onnx-whisper-base (T14 §8 gap still open; source model Apache-2.0 per T14).
- Colab compatibility of pinned transitives (requirements.txt:1 note) — direct pins are the contract.
