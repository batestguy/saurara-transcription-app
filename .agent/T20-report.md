# T20 Report

## Changed
- `.agent/T20-report.md` — will check shipped licence files for pyannote segmentation int8 and a 3D-Speaker embedding against the project licence gate (19 Dec 2026).

## Verified
- `https://huggingface.co/pyannote/segmentation-3.0` (accessed 2026-12-19): "License: mit"; "You need to agree to share your Hugging Face information to access this model"; "Though this model uses MIT license and will always remain open-source, we will occasionnally email you about premium models and paid services around pyannote."
- Raw README attempt `https://huggingface.co/pyannote/segmentation-3.0/raw/main/README.md` (2026-12-19): fetch failed / unreadable in this session.
- `https://raw.githubusercontent.com/pyannote/pyannote-audio/develop/LICENSE` (accessed 2026-12-19): "MIT License / Copyright (c) 2020 CNRS" with attribution condition — toolkit code only, not the segmentation int8 weights file.
- `https://raw.githubusercontent.com/modelscope/3D-Speaker/main/LICENSE` (accessed 2026-12-19): "Apache License / Version 2.0, January 2004"; §4(a) "You must give any other recipients ... a copy of this License" — GitHub repo licence, checkpoint licence not yet established.

- `https://raw.githubusercontent.com/modelscope/3D-Speaker/main/README.md` (accessed 2026-12-19): "All pretrained models are accessible on ModelScope"; checkpoint ids `iic/speech_eres2netv2_sv_zh-cn_16k-common` etc.; "3D-Speaker is released under the Apache License 2.0".
- `https://huggingface.co/csukuangfj/sherpa-onnx-pyannote-segmentation-3-0` (accessed 2026-12-19): "Models in this file are converted from https://huggingface.co/pyannote/segmentation-3.0/tree/main"; "YAML Metadata Warning: empty or missing yaml metadata in repo card"; no licence tag shown.
- Local reads: `AGENTS.md:31-34` gate; `AGENTS.md:81-83` fallback; `LICENCE-AUDIT.md:42-43` both "to check"; `Saurara.txt:86` editor-assigned fallback.

## Deviations
- Used 7 fetch attempts (incl. 2 failures) of the 8-request budget, plus 2 websearches (declared other-host use) after the sherpa-onnx docs page fetch failed; the sherpa conversion repo was fetched on Hugging Face, which is outside the brief's named publisher list — declared here rather than hidden.
- Stopped at Step 8 (~two-thirds+ of the ~10-step estimate) with both candidates covered but shipped-file gaps open, per brief stop rule.

## Unproven
- The LICENSE file shipped inside the pyannote int8 conversion bundle was not read (upstream HF repo is login-gated; conversion card has no licence metadata) — pyannote verdict is therefore unresolved, not allowed.
- The exact 3D-Speaker embedding checkpoint's own licence (ModelScope card) was not read, and no checkpoint is named in the audit — checkpoint verdict unresolved.
- Whether the sherpa-onnx pyannote repo actually contains `model.int8.onnx`, and whether sherpa 3dspeaker ONNX release assets carry a licence file, were not confirmed from fetched pages (search snippets only).
- Nothing was downloaded; no weights were run; no file outside `.agent/T20-*` was touched.
