# T55 licence checks — prototype components (20 Dec 2026)

Scope per owner direction (20 Dec 2026): only components the prototype actually uses were checked.
Not checked, by design: Whisper exports (not needed for the prototype) — one line only.
Not checked, by design: pyannote / 3D-Speaker speaker-label candidates (not needed for the prototype) — one line only.
Not checked, by design: datasets (not needed for the prototype) — one line only.

Project licence rule (LICENCE-AUDIT.md:11): Allowed MIT, Apache 2.0, BSD, CC0, CC-BY;
CC-BY-SA only with share-alike note; refuse non-commercial / research-only / custom user-cap.

## Verdicts

| Component (exact) | Verdict | Evidence |
|---|---|---|
| Capacitor 9 — `@capacitor/core@9.2.0`, `@capacitor/android@9.2.0`, `@capacitor/cli@9.2.0` | **allowed** | npm registry metadata `license` field is `"MIT"` for all three exact versions, accessed 2026-12-20: https://registry.npmjs.org/@capacitor%2fcore/9.2.0 ; https://registry.npmjs.org/@capacitor%2fandroid/9.2.0 ; https://registry.npmjs.org/@capacitor%2fcli/9.2.0 . Installed versions are 9.2.0 per `app/package-lock.json:20,29,64` (declared `^9.2.0` in `app/package.json:14-18`). |
| sherpa-onnx 2.0.4 AAR (`sherpa-onnx-2.0.4.aar`) | **allowed** | Upstream `LICENSE` at tag `v2.0.4` is the Apache License 2.0 text ("Apache License Version 2.0, January 2004"), re-fetched 2026-12-20: https://raw.githubusercontent.com/k2-fsa/sherpa-onnx/v2.0.4/LICENSE . AAR SHA-256 `1A0408DD0B315E20C2F7A340476C56E5581E923F44E0DC38E9F7750640905EFC` per `app/SHERPA-PIN.md:6`, licence recorded there at line 8. |
| Silero VAD weights (`silero_vad.onnx` / `silero_vad.jit` and bundled files) | **to check** | Repository `LICENSE` (master, accessed 2026-12-20: https://raw.githubusercontent.com/snakers4/silero-vad/master/LICENSE) is MIT for "this software and associated documentation files (the 'Software')" — it does not name the model weights. README (accessed 2026-12-20: https://raw.githubusercontent.com/snakers4/silero-vad/master/README.md) says "Published under permissive license (MIT)" for Silero VAD as a product, but states no sentence that MIT covers the shipped weights files, and its badge alt text still reads "License: CC BY-NC 4.0" (image URL says MIT, link points to the MIT LICENSE). No licence/terms statement next to the model files was found in the fetched text. Per brief: do not stretch MIT from code to weights. |
| `kotlin-stdlib:2.0.21` (`app/android/app/build.gradle:39`) | **to check** | Not established: two raw fetches of the JetBrains/kotlin licence file failed (v2.0.21 tag and master, 2026-12-20). No licence is claimed here without a fetched source. |

## One-line recommendations for the prototype

- Capacitor 9.2.0: **ship** — MIT on all three exact packages.
- Silero VAD: **do not bundle the weights yet** (`to check` for weights); use the simple silence splitter (already the plan's fallback, `.agent/T50-usable-prototype-plan.md:72`) until the publisher confirms in writing that MIT covers the weights, or a weights-specific licence statement is found next to the exact bundled files.
- sherpa-onnx 2.0.4 AAR: **confirmed Apache-2.0 at the pinned version** — ship, retaining the licence text.

## Conflict carried forward

LICENCE-AUDIT.md:23 marks Silero `allowed` "on the shipped licence text" while noting weights coverage
"remains unconfirmed"; `.agent/T19-vad-licence-note.md:59,67` likewise allows on shipped text but asks for
publisher confirmation that MIT covers the weights. This note applies the T55 brief's stricter test for the
weights themselves and records `to check` for the weights. The secretary consolidates in LICENCE-AUDIT.md;
this note does not edit it.

## Requests used

8 of 10 allowed: 3 npm registry, sherpa-onnx LICENSE at v2.0.4, Silero LICENSE + README (master — no
Silero version/commit is pinned in the prototype yet), 2 failed JetBrains/kotlin licence fetches.
