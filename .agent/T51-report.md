# T51 report

## Changed
- `.agent/T51-translation-route-note.md` (new, dated 2026-12-20): licence, size/files, runner evidence, alternative, verdict/probe.
- `.agent/T51-report.md`, `.agent/T51-progress.md` (new).

## Verified
- FACT local: DECISIONS.md:116 Opus-MT runner unverified; LICENCE-AUDIT.md:46 opus-mt-ha-en `to check`. Prior conflicting claims: .agent/T5-report.md:12 says Apache-2.0; .agent/T6-report.md:29 says CC-BY-4.0 with conflict noted.

- FACT (2026-12-20): opus-mt-ha-en card `license: apache-2.0` (raw README + API tags/cardData, sha 71a171f8…); pytorch_model.bin 297,903,585 B, source.spm 782,683 B, target.spm 812,660 B, vocab.json 1,287,589 B; config Marian d512 6+6 vocab 58089 (~74M params, inference).
- FACT: sherpa-onnx About lists STT/TTS/diarization/enhancement/separation/VAD, no MT; ORT docs show generic Java/Android + quantization, no Marian sample. m2m100_418M card `license: mit`, includes ha/en.
- URLs: https://huggingface.co/Helsinki-NLP/opus-mt-ha-en/raw/main/README.md ; https://huggingface.co/api/models/Helsinki-NLP/opus-mt-ha-en?blobs=true ; https://github.com/k2-fsa/sherpa-onnx ; https://onnxruntime.ai/docs/tutorials/mobile/deploy-android.html ; https://huggingface.co/facebook/m2m100_418M/raw/main/README.md (all accessed 2026-12-20)

## Deviations
- Shell append refused (permission); used edit tool. Sherpa homepage fetch failed; GitHub code search sign-in-gated. 10-request allowance exhausted before CTranslate2/Optimum checks.

## Unproven
- No ready Android runner found in reachable sources — absence not conclusive (gated search, failed homepage). ONNX int8 size, Optimum export, CTranslate2 Android, and phone speed/memory unmeasured. Riskiest unknown + first probe in the note §5.
