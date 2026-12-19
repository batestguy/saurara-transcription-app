# T19 Report

## Changed
- `.agent/T19-vad-licence-note.md:1` — Silero VAD licence note dated 19 Dec 2026, points 1–5, verdict Allowed on shipped LICENSE text.
- `.agent/T19-report.md:1` — this report; `.agent/T19-progress.md:1` — progress log. No file outside `.agent/T19-*` touched.

## Verified
- `https://raw.githubusercontent.com/snakers4/silero-vad/master/LICENSE` (accessed 2026-12-19): "MIT License / Copyright (c) 2020-present Silero Team / Permission is hereby granted, free of charge... to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software..."

- `https://raw.githubusercontent.com/snakers4/silero-vad/master/README.md` (accessed 2026-12-19): badge line `[![License: CC BY-NC 4.0](https://img.shields.io/badge/License-MIT-lightgrey.svg?style=for-the-badge)](https://github.com/snakers4/silero-vad/blob/master/LICENSE)`; body: "Published under permissive license (MIT) Silero VAD has zero strings attached"

- `https://github.com/snakers4/silero-vad/wiki/Version-history-and-Available-Models` (accessed 2026-12-19): lists v6.3 etc. and Available models table; no licence or terms statement found on page.
- `https://raw.githubusercontent.com/snakers4/silero-vad/master/pyproject.toml` (accessed 2026-12-19): `version = "6.3"`, `"License :: OSI Approved :: MIT License"` classifier; no SPDX `license =` field found.
- `LICENCE-AUDIT.md:21` — Silero row before this check: "MIT per docs; one badge image says CC BY-NC | conflict to resolve".

## Deviations
- 4 of max 5 HTTP requests used; stopped before a 5th (sherpa-onnx export / package-internal NOTICE not checked) because LICENSE + README + badge + pyproject already decide the gate question and brief forbids downloading models.
- Shell-tool denied in this session; progress times taken from 2026-12-19T16:03Z clock read via execute Date.

## Unproven
- Whether publisher intends CC BY-NC alt text as anything other than stale error; whether MIT text is intended to cover weights vs code only (no split found).
- Exact shipped checkpoint/files and sherpa-onnx export licence chain — needs human bundle-time audit; see `.agent/T19-vad-licence-note.md` §5.
