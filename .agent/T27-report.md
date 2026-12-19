# T27 report

## Changed
- `LICENCE-AUDIT.md:37-39` — changed Whisper base, small and large-v3 from MIT to Apache-2.0; added each dated model-card URL and kept the unread sherpa-export licence caveat. The large-v3 phone caveat remains.
- `LICENCE-AUDIT.md:40-41` — added the exact Meta card and CLEAR checkpoint IDs, dated source URLs and the export/conversion limits. CLEAR remains `to check` until the project model card has the required share-alike note.
- `LICENCE-AUDIT.md:42` — added the exact Gemma base-card and linked Google licence-page URLs and date; kept the phone-path and `-it` variant gaps.
- `LICENCE-AUDIT.md:44-45` — recorded the dated pyannote and 3D-Speaker sources while keeping both shipped candidates unresolved.
- `LICENCE-AUDIT.md:52, 54, 56` — dated the FLEURS Hausa and NaijaS2ST rows; kept the Common Voice dataset-specific licence unresolved and recorded the MDC access limits.
- `LICENCE-AUDIT.md:22` — marked the sherpa-onnx runtime allowed under Apache-2.0 with the dated repository LICENSE link; kept the packaged-version and artefact check open.
- `LICENCE-AUDIT.md:23` — changed Silero VAD to allowed on the repository's MIT licence text; recorded the README badge's CC BY-NC alt text alongside its MIT-labelled image and MIT LICENSE link; kept the bundled-file and model-weight scope unresolved.
- `LICENCE-AUDIT.md:53` — added the exact FLEURS English config and dated dataset-card source; marked it allowed while keeping the ungated-download inference explicit.
- `LICENCE-AUDIT.md:3, 5, 7, 19, 33, 35, 50, 63` — dated the audit update, separated later checks from the 17 Dec starter facts, updated table labels, and clarified the checked Whisper cards versus pending checkpoint/package checks.
- `AGENTS.md:75` — changed only the Whisper licence line from MIT to Apache-2.0.

## Verified
- Read `.agent/T14-model-licence-notes.md`, `.agent/T15-dataset-access-notes.md`, `.agent/T19-vad-licence-note.md`, and `.agent/T20-speaker-licence-notes.md`; each records checks dated 19 Dec 2026. No network access used.
- Re-read `LICENCE-AUDIT.md:37-39` after editing. The Apache-2.0 findings and export-licence limits agree with `.agent/T14-model-licence-notes.md:18-33`.
- Re-read `LICENCE-AUDIT.md:40-41`; the exact Meta and CLEAR names, conditions and unresolved export checks agree with `.agent/T14-model-licence-notes.md:35-45`.
- Re-read `LICENCE-AUDIT.md:42`; the Apache-2.0 sources and phone/variant limits agree with `.agent/T14-model-licence-notes.md:47-51, 61-64`.
- Re-read `LICENCE-AUDIT.md:44-45`; the remaining pyannote and checkpoint gaps agree with `.agent/T20-speaker-licence-notes.md:5-31`.
- Re-read `LICENCE-AUDIT.md:52, 54, 56`; the data licences, download caveats and MDC uncertainty agree with `.agent/T15-dataset-access-notes.md:6-26`.
- Re-read `LICENCE-AUDIT.md:22`; the Apache-2.0 finding and remaining packaged artefact check agree with `.agent/T14-model-licence-notes.md:53-56`.
- Re-read `LICENCE-AUDIT.md:23`; the MIT text, badge details and unresolved model-weight scope agree with `.agent/T19-vad-licence-note.md:5-10, 30-40, 57-68`.
- Re-read `LICENCE-AUDIT.md:53`; the English split, CC-BY-4.0 licence and ungated-but-untested download caveat agree with `.agent/T15-dataset-access-notes.md:3, 6-9, 23-25`.
- Re-read `AGENTS.md:75` and `LICENCE-AUDIT.md:3-7, 19, 33, 35, 50, 63`; the single-line change and date/header edits are present.
- Manually counted the status cells in `LICENCE-AUDIT.md:21-29, 37-46, 52-59, 65-68`: 9 + 10 + 8 + 4 = 31 rows. The tally is 15 allowed, 0 allowed with share-alike note, 1 refused, 0 conflict to resolve and 15 to check. The closing summary at `LICENCE-AUDIT.md:76` already matches exactly: “Recounted across the four tables: app libraries 9, speech models 10, datasets 8, and tooling and hosting 4 (31 rows). Statuses: 15 allowed, 0 allowed with share-alike note, 1 refused, 0 conflict to resolve, and 15 to check. The host and account entries count as `to check` because their service terms or quota are unverified; they are not software licences.” The three continuation rows account for the status changes: sherpa-onnx and FLEURS English are allowed; Silero changes from conflict to allowed.
- Sources behind the dated facts: `.agent/T14-model-licence-notes.md`, `.agent/T15-dataset-access-notes.md`, `.agent/T19-vad-licence-note.md`, and `.agent/T20-speaker-licence-notes.md`; each changed row contains its source URL and 19 Dec 2026 check date. The baseline date is recorded in `AGENTS.md:50` and `LICENCE-AUDIT.md:7`.

## Deviations
- The shell request for `git status` and `git log` was denied, so no command output is available.
- The first pass stopped at the original brief's checkpoint; this continuation follows the user's instruction to finish the remaining rows.

## Unproven
- Open: FLEURS English account-free access is inferred from the ungated flag; no download was tested. Silero's exact bundled files and whether MIT covers the model weights remain unconfirmed. The sherpa-onnx packaged version and AAR/JNI artefact licence remain to be pinned.
- No count command was run; the count above is manual. The closing summary already matches it, so no further edit to that sentence was needed.
- Removed: “flagship” from the CLEAR row label because T14 does not establish that designation for the exact checkpoint. No caveat has been removed.
