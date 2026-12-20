# T49 report

## Changed
- `.agent/T49-omnilingual-licence-note.md` — dated note: verdict **allowed**, exact repo/revision, quoted LICENSE, bundled files/sizes. `LICENCE-AUDIT.md` not edited (per brief).
- `.agent/T49-progress.md` — progress lines per unit.

## Verified
- HF API `https://huggingface.co/api/models/csukuangfj/sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12?blobs=true` (accessed 2026-12-20): sha `6abf1ece20cd2308bdb7d13cd78ec1c44fa4c094`, tags `["onnx","region:us"]`, no `cardData`/licence tag, `gated:false`; siblings include `LICENSE` (581 B), `README.md` (10,895 B), `model.int8.onnx` (365,352,120 B), `tokens.txt` (86,423 B).
- Raw LICENSE at pinned revision quotes "Copyright 2025 (c) Meta Platforms, Inc. and affiliates" and "Licensed under the Apache License, Version 2.0".
- README at pinned revision: "Omnilingual ASR code and models are released under the Apache 2.0 (./LICENSE)."
- Contrast T40 (`.agent/T40-report.md:8-11`): Whisper export had no LICENSE/README → `to check`. Here LICENSE exists in the export repo → allowed on export's own terms. Upstream card `LICENCE-AUDIT.md:40` Apache-2.0 corroborates but does not carry verdict alone.
- Requests used: 3 of max 8 to huggingface.co.

## Deviations
- Shell was denied (`permission.rejected`); used grep/read/webfetch and write tools only. No other deviation.

## Unproven
- API metadata has no licence tag / no cardData — verdict rests on the shipped LICENSE file + README statement at the pinned revision, not on metadata.
- Whether the bundled copy retains NOTICE/LICENSE in-app is an app-packaging task, not checked here (no code exists).
- Consolidation into `LICENCE-AUDIT.md:40` left to secretary/writer per brief.
