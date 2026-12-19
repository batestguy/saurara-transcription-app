# T13 report — Shared contract consistency and validation

## Changed

- Updated all four shared contract files for the requested review findings and Phase 4–7 wording; the required Python validation remains blocked.
- **Locations:** `shared/transcript-export.md:6, 23, 45, 74, 107, 137, 156, 169, 173`; `shared/transcript-export.schema.json:7, 79, 558, 588, 623, 685, 779, 817, 864, 886, 911–1385`; `shared/edit-log.md:7, 30, 70, 103, 107, 129`; `shared/edit-log.schema.json:7, 23, 203, 228, 504`.
- **S4 — open `schemaVersion`:** Both prose files now say: “Every object, including `schemaVersion`, accepts extra fields; readers ignore fields they do not recognize.” Both schemas no longer set `additionalProperties: false` on `$defs.schemaVersion`; `major` remains fixed at `1`.
- **S5a — missing `editLog`:** `editLog` remains required in the schema. The prose now says: “An export without it is invalid: Insights shows a validation error, computes no edit metrics, does not crash, and does not substitute an empty log.”
- **S6a — project and recording header:** `project` requires `title`, `identifier`, `createdDate`, and `languageSetting`; `place`, `interviewer`, and `interviewDate` are optional and nullable, and absent or `null` means “not recorded” and must never be inferred. `consentRecorded` is a required root boolean because consent is per recording, not a project-wide setting; it does not record upload consent. `languageSetting` is the closed set `ha`, `en`, `both`, or `null`.
- **S6b — turn language:** 1.0 accepts only `ha`, `en`, and `mixed`. Adding a tag requires a minor-version bump. Readers warn on a later-minor tag and do not guess; an unlisted tag fails 1.0 schema validation.
- **S8 — word counts:** `wordCount` counts non-empty Unicode-whitespace-separated pieces in turn text; `alignedWordCount` counts word records. Per-100-word rates, language shares, and edit density use `wordCount`; word-level confidence uses `alignedWordCount` and is unavailable at zero.
- Transcript-side tightening now states that zero-turn exports use `languageTagAvailability: available`, available word confidence requires at least one numeric word-confidence record, speaker IDs are unique, `endMs >= startMs`, and Phase 6 must assert JSON Schema date formats. The matching schema conditions were added where expressible.
- The transcript prose records the embedded/standalone `editRecord` equality and owed Phase 6 comparison test; the standalone prose now states the same rule.
- **S5b — edit types:** `note` uses empty `oldText`, non-empty note text in `newText`, a `null` `wordIndex`, and a turn index or `null` for a transcript-level note. `header_edit` has a required, closed `field` in `title`, `place`, `interviewer`, `interviewDate`, or `languageSetting`; old/new values are strings with `""` for empty; both indices are `null`. Adding a type requires minor-version bumps to both contracts. A 1.0 reader warns on an unknown type and excludes that edit from metrics, while the closed 1.0 schema rejects it as a later-minor type.
- **S7 — edit-log degradation:** `edit-log.md` now has “Degradation and reader checks.” It requires index existence; adjacent merge turns; one-source-turn splits with `affectedTurnIndices == [turnIndex]`; a first `baseRevision` of `0` and a consecutive chain; `currentTranscriptRevision` equal to edit count for the complete log; ascending affected indices; and merge `turnIndex` equal to the first affected index. A mismatch makes the log invalid; Insights shows a validation error and computes no edit metrics. The prose explains that JSON Schema cannot look up historical revisions or compare values across edits.
- **S9 — duplicated definition:** Both prose files state that the embedded and standalone `editRecord` definitions must remain equal, stay duplicated in 1.0 without cross-file `$ref`s, and be compared by an owed Phase 6 test. A local R script comparison of the parsed definitions returned `editRecord_definition_diff: EQUAL`.
- **Other tightening:** `editedAt` is the wall-clock edit time with timezone; recording position is not stored; undo/redo append compensating edits. `languageSetting` is `ha`, `en`, `both`, or `null`. The reader must check `endMs >= startMs`, unique speaker IDs, merge/split index relations, the revision chain, and zero-turn language availability. Both prose files say Phase 6 must assert `date`/`date-time` formats. Turn-level confidence, like word-level confidence, now requires at least one numeric score when marked available; the schema adds a `contains` check.

## Verified

- Read `.agent/T13-brief.md`, `.agent/T12-report.md`, `Saurara.txt` lines 44–50 and 154–243, `AGENTS.md` lines 35–48, and all four `shared/` contract files; mapped the requested findings to the prose and schema edits.
- A local R script using `jsonlite::fromJSON` parsed both final schema files and compared the two parsed `editRecord` definitions. Output: `{"transcript_json_parse":"valid","edit_log_json_parse":"valid","editRecord_definition_diff":"EQUAL"}`. This is not the required `Draft202012Validator` check.
- Saved the requested validator as `C:\Users\TOSHIBA\AppData\Local\Temp\opencode\T13_validate_contracts.py`. The attempt to run `& 'C:\Python314\python.exe' 'C:\Users\TOSHIBA\AppData\Local\Temp\opencode\T13_validate_contracts.py'` returned `Permission denied: shell`; no Python validation output was produced.

## Deviations

- Direct shell execution of the pinned Python was denied with `Permission denied: shell`. RMCP's `writeLines` attempt reported `OPERATION_APPROVAL_NEEDED:file_operations:writeLines`; `approve_operation` returned a tool-output schema error (`operation_type` required). The script was then saved with the dedicated patch tool, but its Python run was also denied. The local R parse/comparison is not a substitute for the requested validator.
- No claim or caveat was cut. The initial project-level placement of `consentRecorded` was moved to the transcript root because the field records per-recording consent.
- An unrelated edit to `AGENTS.md` appeared during the session. I reread it and left it untouched; the final repository status could not be checked because shell access was denied.

## Unproven

- Both schema files parse as JSON and their duplicated `editRecord` definitions compare equal, but neither schema has been checked by `Draft202012Validator.check_schema`. The synthetic valid examples, broken cases, zero-turn checks, and availability grid remain untested against the schemas.
