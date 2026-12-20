# T51 — Hausa→English offline on Android: route note (2026-12-20)

## Answer in one line
Licence-cleared and small enough in principle, but no ready Android runner found; the feasible route is a hand-built ONNX Runtime (Android) encoder–decoder + SentencePiece tokenizer, de-risked by one phone probe first.

## 1. Licence (exact card)
FACT: `Helsinki-NLP/opus-mt-ha-en` raw README frontmatter says `license: apache-2.0`; HF API tags `license:apache-2.0`, `cardData.license: apache-2.0`, sha `71a171f838d1d6b618a55a31f8ed5c33ecbc47bc` (accessed 2026-12-20). Apache-2.0 is allowlisted in LICENCE-AUDIT.md:11.
CONFLICT noted: `.agent/T6-report.md:29` recorded a family-level CC-BY-4.0 claim and an fr-en card conflict; the exact ha-en card checked today says Apache-2.0. Use the exact-card licence for this checkpoint; pin the sha.

## 2. Size and files
FACT (HF API `?blobs=true`, accessed 2026-12-20): `pytorch_model.bin` 297,903,585 bytes; `tf_model.h5` 298,369,528 (duplicate copy — do not bundle both); `source.spm` 782,683; `target.spm` 812,660; `vocab.json` 1,287,589; plus `config.json`, `generation_config.json`, `tokenizer_config.json`. Repo `usedStorage` 1,194,916,251 bytes includes both weight copies.
FACT: config.json — MarianMTModel, d_model 512, 6 encoder + 6 decoder layers, vocab 58,089, shared embeddings.
INFERENCE: ~74M parameters (297.9 MB ÷ 4 bytes ≈ 74M; matches config arithmetic). fp32 ≈ 298 MB on disk; int8 ONNX would be roughly 75–90 MB plus tokenizer files (~2.9 MB) — estimate, not measured.

## 3. Runner evidence
- FACT: sherpa-onnx repo About (accessed 2026-12-20) lists "Speech-to-text, text-to-speech, speaker diarization, speech enhancement, source separation, and VAD" — no text-translation task. Its homepage fetch failed and GitHub code search for `opus-mt` in that repo is sign-in-gated, so absence there is **not conclusively proven**, only "no sherpa-onnx translation example/export found in what was reachable".
- FACT: ONNX Runtime docs retrieved show a general Java binding and an Android deployment tutorial (image classification, published Android package, optional FP32→uint8 quantization), accessed 2026-12-20. No Marian/Opus-MT Android sample appears in those pages.
- INFERENCE: no ready Android/Kotlin runner for this model was found within the 10-request allowance. CTranslate2-on-Android was not checked (host outside allowance); earlier local note `.agent/T5-report.md:12` claimed CTranslate2 converts OPUS-MT in Python — unproven for Android here.
- INFERENCE (route): Optimum-style ONNX export of the Marian encoder/decoder + int8 quantization + ONNX Runtime Android, with the two SentencePiece models and vocab.json ported to a Kotlin/Java tokenizer and a hand-written beam-search loop. Every step is producible, none is turnkey.

## 4. Alternative checked
FACT: `facebook/m2m100_418M` card (accessed 2026-12-20) frontmatter `license: mit` (allowlisted), languages include `ha` and `en`, multilingual seq2seq needing `forced_bos_token_id`.
INFERENCE: at 418M parameters it is ~5–6× opus-mt-ha-en (≈1.6 GB fp32, ≈420 MB int8 estimated) — worse for a 4 GB phone, and no Android runner evidence was checked for it. Not better documented for Android on this evidence. opus-mt-ha-en remains the primary candidate.

## 5. Verdict
- Feasible route: ONNX int8 Marian + ORT Android + ported SentencePiece tokenizer (see §3).
- Riskiest unknown: whether the Marian tokenizer (source.spm/target.spm + vocab.json, pad id 58088, decoder_start 58088) plus autoregressive beam search can be reproduced exactly in Kotlin/Java, fast enough on the 4 GB phone.
- First probe: export encoder/decoder ONNX (fp32, then int8), run **one** known Hausa sentence through a minimal ORT-Android harness on emulator, compare output token-for-token with the Python transformers reference, then repeat on the real 4 GB phone timing/memory. If outputs diverge, the tokenizer/graph split is the fault line; if they match but are slow, quantization/beam width is.
