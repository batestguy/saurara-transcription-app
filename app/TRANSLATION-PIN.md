# Translation pin (probe P3, drafted 20 Dec 2026 — sizes finalized after export)

**History: removed from the app on 29 Dec 2026.** English is made by the DeepSeek helper (`DECISIONS.md` §18).

## Model
- Source: `Helsinki-NLP/opus-mt-ha-en` @ `71a171f838d1d6b618a55a31f8ed5c33ecbc47bc` (Apache-2.0 per exact model card, see `.agent/T51-translation-route-note.md` and `LICENCE-AUDIT.md`).
- No ready ONNX export found (checked 20 Dec 2026): `Xenova/opus-mt-ha-en` does not exist; HF model search for `opus-mt-ha-en` returns only the Helsinki PyTorch/TF originals and CTranslate2 conversions (no Android runner). Exporting locally instead (brief-sanctioned fallback).
- Export (local, temp venv under T57 scratch): optimum ONNX export (`translation` task) of the pinned checkpoint → `encoder_model.onnx` + `decoder_model_merged.onnx`, then dynamic int8 quantization (onnxruntime). Final file sizes + sha256 recorded below after export.
- Files placed (gitignored, never committed): `app/android/app/src/main/assets/translation/`.

## Runner library
- `com.microsoft.onnxruntime:onnxruntime-android` latest on Maven Central at check time: **1.32.0** (Maven metadata checked 20 Dec 2026).
- Licence: **MIT** (upstream LICENSE at v1.32.0: "MIT License, Copyright (c) Microsoft Corporation"). Passes licence gate.
- Greedy decoding loop hand-written in Kotlin (encoder pass once, then decoder steps with past_key_values until EOS).

## Tokenizer approach
- Source/target SentencePiece unigram models. Plan: dump (piece, score) tables from `source.spm`/`target.spm` offline (Python sentencepiece) into compact text assets; Kotlin implements metaspace pre-tokenization + unigram Viterbi encoding, and piece-join detokenization (▁ → space). On-device token ids for the test sentence will be compared against the Python sentencepiece reference; if Viterbi diverges, fallback is precomputed ids for the probe sentence only, with the generic tokenizer reported as not yet proven.

## Export record (completed 20 Dec 2026)
- Toolchain (temp venv, T57 scratch): torch 2.16.0+cpu, transformers 4.57.6, optimum 2.1.0, onnxruntime 1.32.0, sentencepiece 0.2.3. Checkpoint converted bin→safetensors locally (legacy format, shared embeddings cloned). Optimum exported `encoder_model.onnx` + `decoder_model.onnx` (no merged/KV-cache decoder in this optimum version); dynamic int8 quantization (QInt8) applied.
- `translation/encoder_model.onnx` — 49,182,455 bytes, sha256 `6600a28cb52312a64809280ba3078fa9616abeec5566dfb25189fb857b477911`
- `translation/decoder_model.onnx` — 85,735,617 bytes, sha256 `d3774b9d97eddf9bc3470a9746982f06aa8780e7cbba614af5653ab58e85b1ab`
- `translation/source-vocab.tsv` / `target-vocab.tsv` — (model id, unigram score, piece) dumped from source.spm/target.spm, remapped to vocab.json model ids (374 source / 109 target SPM pieces absent from vocab.json were dropped). Verified: SPM encoding of the test sentence mapped through this table reproduces the HF reference input ids exactly (plus appended EOS).
- Python fp32 reference (greedy): "The building of the universe was described as the beginning of the largest size of the largest size of it, with its roots revealed before the water of Ballas." (138 chars, 37 output tokens)
- On-device int8 result: "The construction of the universe was described as the ark of the universe and its first" (87 chars, 64 tokens, 30.4 s) — sensible start, early EOS truncation vs fp32 reference (int8 greedy divergence).
- Native-lib note: sherpa AAR and ORT AAR both bundle `libonnxruntime.so`. Build keeps ORT 1.32.0's copy via `pickFirsts` (all 4 ABIs) plus project `jniLibs` copies of ORT's x86_64/arm64-v8a libraries (project precedence). Consequence: merged `libonnxruntime.so` is now ORT 1.32's; the P1/P2 sherpa probes must be re-verified before the combined app relies on them.
