# T55 report — licence checks for prototype components

## Changed
- `.agent/T55-progress.md`, `.agent/T55-report.md` created (this ticket only). Deliverable note `.agent/T55-licence-checks-note.md` pending.

## Verified
- Read LICENCE-AUDIT.md:21-23 (Capacitor `to check`; sherpa-onnx Apache-2.0 allowed; Silero MIT allowed on shipped text, weights unconfirmed).
- Read `.agent/T19-vad-licence-note.md`:59-68 (MIT on shipped text; weights coverage unconfirmed, publisher confirmation needed).
- Read `app/package.json`:14-18 (`^9.2.0` for android/core/cli) and `app/SHERPA-PIN.md`:3-8 (v2.0.4, SHA-256 `1A0408DD...EFC`, Apache-2.0 recorded 20 Dec 2026).

## Deviations
- Shell denied in this session (permission.rejected on Get-Date); proceeding with webfetch/grep/write only.

## Unproven
- `kotlin-stdlib:2.0.21` licence: two JetBrains/kotlin raw licence fetches failed 2026-12-20; recorded `to check`, no claim made.
- Silero weights: no pinned Silero version/commit exists in the prototype, so master LICENSE/README were read; no statement found that MIT covers `silero_vad.onnx`/`.jit` weights.

## Verified (final, accessed 2026-12-20)
- FACT Capacitor: npm registry `license` = MIT for `@capacitor/core@9.2.0`, `@capacitor/android@9.2.0`, `@capacitor/cli@9.2.0` — https://registry.npmjs.org/@capacitor%2fcore/9.2.0 , /android/9.2.0 , /cli/9.2.0 . Installed 9.2.0 per `app/package-lock.json:20,29,64`.
- FACT sherpa-onnx: LICENSE at tag v2.0.4 is Apache 2.0 text — https://raw.githubusercontent.com/k2-fsa/sherpa-onnx/v2.0.4/LICENSE (accessed 2026-12-20); AAR SHA-256 per `app/SHERPA-PIN.md:6`.
- FACT Silero: LICENSE is MIT for "Software" with no weights split; README says "Published under permissive license (MIT)" and badge alt text still says CC BY-NC 4.0 — https://raw.githubusercontent.com/snakers4/silero-vad/master/LICENSE and /README.md (accessed 2026-12-20).
- INFERENCE (per brief's test): Capacitor + sherpa-onnx = allowed/ship; Silero weights = `to check`, prototype uses silence-splitter fallback.

## Changed (final)
- `.agent/T55-licence-checks-note.md` — dated deliverable note with verdicts, evidence URLs, recommendations, excluded-component lines.
- `.agent/T55-progress.md`, `.agent/T55-report.md` — appended as work proceeded. No other files edited; LICENCE-AUDIT.md untouched.
