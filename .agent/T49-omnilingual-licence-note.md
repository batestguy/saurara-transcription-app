# T49 — Omnilingual CTC 300M sherpa-onnx int8 export licence (checked 20 Dec 2026)

## Verdict: allowed

The sherpa-onnx int8 export repo itself ships a `LICENSE` file stating Apache-2.0. This is
stronger evidence than the Whisper export in T40, which had no LICENSE/README and no licence
tag and therefore stayed `to check`. The verdict does not rest on the upstream Meta card alone.

## Exact checkpoint

- Export repo: `csukuangfj/sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12`
- Revision (commit): `6abf1ece20cd2308bdb7d13cd78ec1c44fa4c094`
- Upstream source model: `facebook/omniASR-CTC-300M` (Apache-2.0 per `LICENCE-AUDIT.md:40`,
  checked 19 Dec 2026; its CC-BY-4.0 corpus is a separate asset)

## Evidence (accessed 2026-12-20; 3 requests to huggingface.co)

1. API metadata — https://huggingface.co/api/models/csukuangfj/sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12?blobs=true
   - `"sha":"6abf1ece20cd2308bdb7d13cd78ec1c44fa4c094"`, `"gated":false`,
     `"tags":["onnx","region:us"]` — **no `cardData` field and no licence tag**.
   - File list includes `"LICENSE"` (581 bytes) and `"README.md"` (10,895 bytes).
2. LICENSE file at the pinned revision — https://huggingface.co/csukuangfj/sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12/raw/6abf1ece20cd2308bdb7d13cd78ec1c44fa4c094/LICENSE
   - Verbatim opening: "Copyright 2025 (c) Meta Platforms, Inc. and affiliates."
   - Verbatim operative line: "Licensed under the Apache License, Version 2.0 (the \"License\");"
     followed by the standard Apache-2.0 notice pointing to http://www.apache.org/licenses/LICENSE-2.0
3. README at the pinned revision — https://huggingface.co/csukuangfj/sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12/raw/6abf1ece20cd2308bdb7d13cd78ec1c44fa4c094/README.md
   - Verbatim: "Omnilingual ASR code and models are released under the [Apache 2.0](./LICENSE)."
   - No YAML licence front-matter in this README.

FACT vs INFERENCE: FACT — the export repo contains the Apache-2.0 LICENSE text above at the
pinned revision, and its API metadata carries no licence tag. INFERENCE — bundling is permitted
on the export's own terms, but the app must still retain the LICENSE/NOTICE text shipped with
the bundled files (Apache-2.0 condition); secretary to consolidate into `LICENCE-AUDIT.md:40`.

## Files that would be bundled (same API response, `blobs=true`)

| File | Size (bytes) |
|---|---|
| `model.int8.onnx` | 365,352,120 (≈348 MiB; sha256 `e7c4e54e…2726c`) |
| `tokens.txt` | 86,423 |
| `LICENSE` | 581 |
| `README.md` | 10,895 |
| `test_wavs/{de,en,es,fr}.wav` | 121,388 / 184,608 / 235,052 / 219,180 |

`usedStorage` 731,464,266 (repo total incl. LFS history). No other model weights are listed.
