# Edit-log contract

This contract defines the JSON object that records changes to a Saurara transcript. It is the same
object whether it appears as `editLog` inside a transcript export or is written as a standalone
edit-log file. There is only one edit-log shape.

## Versioning

The edit log has its own `schemaVersion` object with integer `major` and `minor` fields. A new log
starts at `{"major": 1, "minor": 0}`. The schema fixes `major` at `1` and accepts any non-negative
`minor`. A reader must reject another major version and warn, but not reject, an unfamiliar minor
version. A minor version may add optional fields or clarify wording; it must not change the meaning
of an existing field or add a required field. Every object, including `schemaVersion`, accepts extra
fields; readers ignore fields they do not recognize.

Adding an edit type requires a minor-version bump to the standalone edit-log contract and, because
the embedded 1.0 schema carries the same closed type list, to the transcript-export contract too. A
1.0 reader warns on an unknown type and excludes that edit's contribution to edit metrics rather
than failing the whole log solely for that type. The closed 1.0 schema still rejects an unknown
type; that is expected when a later minor version adds it.

The JSON Schema `$id` is `urn:saurara:contract:edit-log:1.0`. It is a stable identifier, not a URL
that the app needs to fetch.

The embedded `editRecord` definition in `transcript-export.schema.json` and the standalone
`$defs.editRecord` in `edit-log.schema.json` must remain equal. The definitions stay duplicated in
1.0 rather than using cross-file `$ref`s. Phase 6 owes a test comparing the two definitions; it is
not built here.

## Log fields

The root object has these required fields:

- `schemaVersion` — the edit-log schema's major and minor version.
- `transcriptId` — the ID of the transcript this history belongs to.
- `currentTranscriptRevision` — the transcript revision represented by the log. When the log is
  embedded, it must match the transcript export's `transcriptRevision`.
- `edits` — the complete edit history in revision order. Use an empty array when no edits have been
  made; do not omit the array.

Each item in `edits` has these required fields:

- `baseRevision` — the transcript revision immediately before this edit. `turnIndex` and
  `wordIndex` refer to this state, not to the current transcript.
- `editedAt` — when the edit was made, as a date-time with a timezone.
- `type` — one of the closed edit types listed below.
- `turnIndex` — a zero-based turn index in `baseRevision`, or `null` when the edit has no single
  affected turn. The type-specific rules below state where `null` is allowed or required.
- `wordIndex` — a zero-based word index in `baseRevision`, or `null` when the edit has no single
  word position.
- `oldText` and `newText` — the exact old and new strings for the edit. For speaker or role edits,
  these strings are the old and new label, role, or speaker ID described below.

`speakerId` appears only for `speaker_rename` and `role_relabel`, where it names the speaker record
being changed. It is required for those types and omitted for the other types.
`affectedTurnIndices` appears only for `turn_merge` and `turn_split`, where it lists the source turns
in `baseRevision`. It is required for those types: a merge lists at least two turns, and a split
lists its one source turn. The indices are zero-based and unique; the writer places them in ascending
order.
`field` appears only for `header_edit`. It is required there and is one of `title`, `place`,
`interviewer`, `interviewDate`, or `languageSetting`.

The entries are kept in revision order. Each edit advances the transcript revision by one:
`baseRevision` identifies the state before that edit, and the next edit refers to the resulting
state. The final state is `currentTranscriptRevision`. An edit's indices are never changed to match
a later transcript layout. A reader uses `baseRevision` to identify the state those indices refer
to, even after later edits move turns or words. The revision number identifies the state; it is not
itself a saved snapshot.

## Closed list of edit types

- `correction` — replaces a word or text span. `oldText` and `newText` are both non-empty;
  `wordIndex` points to the first changed word.
- `insertion` — adds a word or text span. `oldText` is the empty string, `newText` is non-empty,
  and `wordIndex` is the insertion point.
- `deletion` — removes a word or text span. `oldText` is non-empty, `newText` is the empty string,
  and `wordIndex` points to the first removed word.
- `note` — adds a timestamped note. `oldText` is the empty string, `newText` is the non-empty note
  text, `wordIndex` is `null`, and `turnIndex` is the turn the note belongs to or `null` for a
  transcript-level note.
- `header_edit` — changes one project header field. `field` is one of `title`, `place`,
  `interviewer`, `interviewDate`, or `languageSetting`; `oldText` and `newText` are the old and new
  values as strings, using `""` for an empty value; `turnIndex` and `wordIndex` are `null`.
- `turn_merge` — joins two or more adjacent turns. `turnIndex` is the first source turn,
  `affectedTurnIndices` lists all source turns, and `wordIndex` is `null`. `oldText` is the source
  text joined with one space between turns; `newText` is the resulting turn text.
- `turn_split` — divides one turn into two. `turnIndex` is the source turn,
  `affectedTurnIndices` contains that one source index, and `wordIndex` is the first word moved into
  the new second turn. `oldText` is the source turn text; `newText` is the text of the new second
  turn.
- `speaker_rename` — changes a speaker's display label. `speakerId` identifies the speaker;
  `oldText` and `newText` are the non-empty old and new labels; `wordIndex` is `null`.
- `speaker_reassign` — assigns a turn to a different speaker. `turnIndex` identifies the affected
  turn; `oldText` and `newText` are the old and new speaker IDs; `wordIndex` is `null`.
- `role_relabel` — changes a speaker's role. `speakerId` identifies the speaker; `oldText` and
  `newText` are role values from `interviewer`, `respondent`, `other`, or `not_set`; `wordIndex` is
  `null`.

For `speaker_rename` and `role_relabel`, `turnIndex` is the first turn using that speaker, or `null`
if there is no such turn. For `speaker_reassign`, it is always the affected turn. For a merge,
`turnIndex` must be the first item in `affectedTurnIndices`.

The field `editedAt` is the wall-clock time when an edit was made, with a timezone. The edit log does
not record the edit's position in the recording. Undo and redo append a compensating edit; they do
not delete an earlier log entry.

## Degradation and reader checks

The schema checks field types, required fields, the closed edit-type list, and per-type field rules.
A reader must also check that:

- Every referenced turn and word index exists in the stated `baseRevision`.
- A merge lists at least two adjacent turns; a split lists its one source turn, and its
  `affectedTurnIndices` equals `[turnIndex]`.
- The first edit has `baseRevision` `0`; each next `baseRevision` is the previous value plus one.
- For a complete log, `currentTranscriptRevision` equals the number of edits. The `edits` array is
  the complete history in this contract.
- `affectedTurnIndices` are in ascending order, and a merge's `turnIndex` equals its first item.

JSON Schema cannot look up a historical revision or compare values across edits, so it cannot check
turn/word existence, adjacency, ascending order, or the revision chain. An edit log that violates
these reader checks is invalid. Insights shows a validation error and computes no edit metrics for
it.

In JSON Schema 2020-12, `format` keywords such as `date` and `date-time` are annotations unless the
validator asserts formats. The transcript schema uses `date`, and both schemas use `date-time`.
Phase 6 must enable format assertion, for example with `ajv-formats`.

## Privacy

An edit log may contain the old and new transcript text, speaker labels, and role values. Treat it
with the same care as the transcript export. It never contains audio, device identifiers, API tokens,
passwords, or keystore material. Saurara Insights does not send the log to a server or log its text.
