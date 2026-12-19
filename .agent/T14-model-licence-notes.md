# T14 — model licence notes (dated check 19 Dec 2026)

Gate (`LICENCE-AUDIT.md:9`, quoted): "Allowed: MIT, Apache 2.0, BSD, CC0, CC-BY. CC-BY-SA only with a share-alike note in the model card and licence audit. Refuse non-commercial, research-only, or custom user-cap licences."
All URLs fetched this session on 2026-12-19. HTTP count: 12 fetches (6 model-card raw READMEs, Google Gemma 4 licence page, sherpa-onnx LICENSE, 3 HF API searches `author=csukuangfj`, 1 sherpa w2v-bert export README). No weights downloaded, no models run. FACT = quoted from page; INFERENCE labelled.

## Summary table

| # | Exact card / package | Licence read (quoted line) | Verdict | sherpa-onnx phone path |
|---|---|---|---|---|
| 1 | `openai/whisper-base` | `license: apache-2.0` | **allowed** | Export exists: `csukuangfj/sherpa-onnx-whisper-base` |
| 2 | `openai/whisper-small` | `license: apache-2.0` | **allowed** | Export exists: `csukuangfj/sherpa-onnx-whisper-small` |
| 3 | `openai/whisper-large-v3` | `license: apache-2.0` | **allowed** (licence); teacher-only on phone per project facts | Export exists: `csukuangfj/sherpa-onnx-whisper-large-v3` |
| 4 | `facebook/omniASR-CTC-300M` | `license: apache-2.0` | **allowed** | Export exists: `csukuangfj/sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12` |
| 5 | `CLEAR-Global/w2v-bert-2.0-clearglobal-hausa-asr-1.0.0` | `license: cc-by-sa-4.0` | **allowed with share-alike note** (note not yet added — see row) | No prebuilt Hausa export found; generic export route documented, conversion unverified |
| 6 | `google/gemma-4-E2B` | `license: apache-2.0` + publisher page is Apache text | **allowed** (licence); not a phone candidate per project facts | No sherpa export checked/found this session — **to check / unresolved** |
| 7 | sherpa-onnx runtime (`k2-fsa/sherpa-onnx`) | `Apache License Version 2.0` | **allowed** | — (this is the runner) |

## 1. Whisper base — `openai/whisper-base` — ALLOWED
- Read: https://huggingface.co/openai/whisper-base/raw/main/README.md (accessed 2026-12-19)
- Quoted: `license: apache-2.0`
- Conflict: `AGENTS.md` / `LICENCE-AUDIT.md:35` said MIT. Card says apache-2.0. Both allowed → verdict unchanged, licence name corrected. Card foot BibTeX: `copyright = {arXiv.org perpetual, non-exclusive license}` (paper citation).
- sherpa export (FACT, HF API search `author=csukuangfj&search=whisper`, 2026-12-19): repo `csukuangfj/sherpa-onnx-whisper-base` exists, tags `["onnx","region:us"]` — no licence tag shown in API snippet. INFERENCE: converted weights carry base-model Apache-2.0; export repo's own licence line not read this session.

## 2. Whisper small — `openai/whisper-small` — ALLOWED
- Read: https://huggingface.co/openai/whisper-small/raw/main/README.md (accessed 2026-12-19)
- Quoted: `license: apache-2.0` (same MIT→Apache correction; `LICENCE-AUDIT.md:36` said MIT)
- sherpa export exists: `csukuangfj/sherpa-onnx-whisper-small` (API snippet as §1; no licence tag shown).

## 3. Whisper large-v3 — `openai/whisper-large-v3` — ALLOWED (licence)
- Read: https://huggingface.co/openai/whisper-large-v3/raw/main/README.md (accessed 2026-12-19)
- Quoted: `license: apache-2.0` (`LICENCE-AUDIT.md:37` said MIT — corrected)
- sherpa export exists: `csukuangfj/sherpa-onnx-whisper-large-v3` (API snippet as §1).
- Phone note: project facts (`AGENTS.md`, Models) exclude large-v3 int8 ≈1.7 GB from 4 GB phone — size exclusion, not a licence refusal. Not re-measured here.

## 4. Meta Omnilingual CTC 300M — `facebook/omniASR-CTC-300M` — ALLOWED
- Read: https://huggingface.co/facebook/omniASR-CTC-300M/raw/main/README.md (accessed 2026-12-19). Exact slug is `omniASR-CTC-300M` (not `omnilingual-asr-300m`).
- Quoted front-matter: `license: apache-2.0`; quoted body: "**License:** Apache-2.0 (for the model and code), CC-BY-4.0 for the `facebook/omnilingual-asr-corpus` dataset."
- Conflict: none with audit (Apache-2.0 agreed). Dataset CC-BY-4.0 is a separate asset, also gate-allowed.
- sherpa export exists (FACT, API search `author=csukuangfj&search=omnilingual`): `csukuangfj/sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12`, tags `["onnx","region:us"]`, no licence tag shown.

## 5. CLEAR Global w2v-BERT 2.0 Hausa — candidate pin `CLEAR-Global/w2v-bert-2.0-clearglobal-hausa-asr-1.0.0` — ALLOWED WITH SHARE-ALIKE NOTE (conditional)
- Read: https://huggingface.co/CLEAR-Global/w2v-bert-2.0-clearglobal-hausa-asr-1.0.0/raw/main/README.md (accessed 2026-12-19)
- Quoted: `license: cc-by-sa-4.0`; `base_model: facebook/w2v-bert-2.0`; "fine-tuned version of facebook/w2v-bert-2.0 on the TWB Voice 1.0 dataset"; language `ha`/`hau`.
- Conditions/unresolved (FACT vs gap): (a) The share-alike note the gate requires is **not yet present** as note text in LICENCE-AUDIT.md (row at :39 only instructs to add it) — T27 must add it before use. (b) "Flagship" pinning: search found a whole CLEAR-Global Hausa collection with many checkpoints (e.g. `w2v-bert-2.0-hausa_naijavoices_1m`, `-hausa_579_450h`, …); neither spec nor this card self-labels 1.0.0 as "the flagship", and the other checkpoints' licences were not read — verdict covers **only** the exact 1.0.0 checkpoint above. (c) Base `facebook/w2v-bert-2.0` licence not read (budget exhausted). (d) Training data TWB Voice is `to check` in the audit (:55) — separate dataset question (T15), not settled here.
- sherpa path: API search `author=csukuangfj&search=w2v-bert` returned only `csukuangfj/sherpa-onnx-w2v-bert-ctc-gl-2026-11-20` and `...-gl-int8-2026-11-20` (tags incl. `license:apache-2.0`, language `gl`). Read its README (https://huggingface.co/csukuangfj/sherpa-onnx-w2v-bert-ctc-gl-int8-2026-11-20/raw/main/README.md, 2026-12-19): default model is Galician `proxectonos/w2v-bert-2.0-gl`, quoted: "Any other `Wav2Vec2BertForCTC` checkpoint can be exported with `MODEL_ID=<id> ./run.sh`". INFERENCE: the CLEAR Hausa checkpoint (same `Wav2Vec2BertForCTC` family) should be convertible the same way, but **no prebuilt Hausa export was found and no conversion was run** — phone path unresolved until Phase 1 export test.

## 6. Gemma 4 E2B — `google/gemma-4-E2B` — ALLOWED (licence); sherpa path TO CHECK
- Read: https://huggingface.co/google/gemma-4-E2B/raw/main/README.md (accessed 2026-12-19)
- Quoted: `license: apache-2.0`; `license_link: https://ai.google.dev/gemma/docs/gemma_4_license`; banner "**License**: Apache 2.0".
- Publisher page read: https://ai.google.dev/gemma/docs/gemma_4_license (accessed 2026-12-19) — page title "Apache License 2.0 - Gemma Docs", body is the Apache 2.0 terms text (e.g. "2. Grant of Copyright License…"). So for Gemma 4 the linked licence is Apache text, not a custom licence. (Earlier Gemma generations used different terms — not this checkpoint; not checked.)
- sherpa: no Gemma export search done (budget cap reached); project facts already record "no sherpa-onnx path", laptop/teacher only. Verdict on licence only.

## 7. sherpa-onnx runtime/package — `k2-fsa/sherpa-onnx` — ALLOWED
- Read: https://raw.githubusercontent.com/k2-fsa/sherpa-onnx/master/LICENSE (accessed 2026-12-19)
- Quoted heading: "Apache License / Version 2.0, January 2004"; appendix: "Licensed under the Apache License, Version 2.0 (the \"License\")".
- This resolves the audit's `to check` for sherpa-onnx (`LICENCE-AUDIT.md:20`) at repo level. Exact packaged version/AAR/JNI artefact licence still to pin at Phase 3 scaffold time (not checked here).

## 8. Export packages — general note
FACT: csukuangfj export repos above exist on HF (API search snippets, 2026-12-19). Their own per-repo licence lines were read only for the w2v-bert-gl export (`license: apache-2.0`); Whisper/Omnilingual export snippets showed no licence tag. INFERENCE (not FACT): converted weights inherit the source model's licence; each export repo's card still needs a dated read before bundling (Phase 1/T27).

## Still unverified (plainly)
- CLEAR "flagship" designation and all other CLEAR Hausa checkpoints; base `facebook/w2v-bert-2.0` licence; CLEAR→sherpa conversion actually working.
- Per-repo licence lines for csukuangfj Whisper/Omnilingual exports; packaged sherpa-onnx artefact/version licence.
- Gemma 4 E2B `-it` variant card read directly (base card read; publisher licence text verified).
- Whisper cards say Apache-2.0 where project files said MIT — T27 should correct the audit name (verdicts unchanged).
