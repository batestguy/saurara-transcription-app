# T17 report

## Changed
- evaluation/evaluate.py:1 (to be written) — will build a dependency-light, notebook/CLI scoring script: manifest reader, normalisation, WER/CER, Whisper-base transcription (sherpa-onnx preferred, transformers fallback), per-word confidence or explicit unavailable flag, resumable per-file CSV, overall summary per condition.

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

## Deviations
- (pending)

## Unproven
- (pending)
