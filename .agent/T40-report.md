# T40 report

## Changed
- `LICENCE-AUDIT.md:3,5,33,37,76` now records the 20 December check, requested export snapshot, no licence stated in the export repo, `to check` status, and recounted summary.
- Recounted from `LICENCE-AUDIT.md` table rows: app libraries `21–29` (9), speech models `37–46` (10), datasets `52–59` (8), and tooling/hosting `65–68` (4), for 31 total. Statuses: 14 allowed, 0 allowed with share-alike note, 1 refused, 0 conflict to resolve, and 16 to check (`LICENCE-AUDIT.md:76`).

## Verified
- `https://huggingface.co/api/models/csukuangfj/sherpa-onnx-whisper-base` was checked on 20 December 2026. The response includes `"sha":"bb53ee204431c90d314c1cc08d28d23e5b7927cc"` and `"tags":["onnx","region:us"]`; it has no `cardData` field or licence tag. The exact `siblings` value is `[{"rfilename":".gitattributes"},{"rfilename":"base-decoder.int8.onnx"},{"rfilename":"base-decoder.onnx"},{"rfilename":"base-encoder.int8.onnx"},{"rfilename":"base-encoder.onnx"},{"rfilename":"base-tokens.txt"},{"rfilename":"test_wavs/0.wav"},{"rfilename":"test_wavs/1.wav"},{"rfilename":"test_wavs/8k.wav"},{"rfilename":"test_wavs/trans.txt"}]`; no README or LICENSE is listed.
- `https://huggingface.co/csukuangfj/sherpa-onnx-whisper-base/raw/main/README.md` returned `{"error":{"type":"unknown","message":"Unable to fetch https://huggingface.co/csukuangfj/sherpa-onnx-whisper-base/raw/main/README.md"},"content":[]}`; the fetch tool did not expose an HTTP status.
- The specified local cache `C:\Users\TOSHIBA\AppData\Local\Temp\opencode\saurara-eval\hf-cache` had no path matching `sherpa-onnx-whisper-base`. The README search returned only the unrelated FLEURS dataset README; the LICENSE search returned no files.
- The existing source-model check remains `license: apache-2.0` (`LICENCE-AUDIT.md:37`, checked 19 December). It does not establish a licence for the converted export.

## Deviations
- The export README URL could not be fetched, and no HTTP status was available. No LICENSE request was made because the API file list contains no LICENSE; no upstream converter README was needed because no export README/card data was available to point to one.
- The initial shell write was denied; the allowed file edits were completed with the patch tool. The old “not read” note was replaced with the dated result; the licence-gate caveat was retained.

## Unproven
- The README fetch's HTTP status is unknown; I do not claim it was a 404.
- No licence statement was found in the exposed export metadata or file list, but a separate legal interpretation is not established. The converted package remains `to check`; the licence gate is not satisfied.
- No `TODO(source)` remains.
