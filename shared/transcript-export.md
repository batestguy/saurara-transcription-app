# Transcript export contract

This contract defines the JSON file that Saurara writes and Saurara Insights reads. The export is
the only link between the two products. It contains the verbatim transcript, not the audio.

## Versioning

The top-level `schemaVersion` is an object with `major` and `minor` integer fields. A new export
starts at `{"major": 1, "minor": 0}`. The schema fixes `major` at `1` and accepts any non-negative
`minor`. A reader must reject another major version and warn, but not reject, an unfamiliar minor
version. A minor version may add optional fields or clarify wording; it must not change the meaning
of an existing field or add a required field. Every object, including `schemaVersion`, accepts extra
fields; readers ignore fields they do not recognize.

The JSON Schema `$id` is `urn:saurara:contract:transcript-export:1.0`. It is a stable identifier,
not a URL that the app needs to fetch.

`appVersion` records the Saurara app version that wrote the file. `speechModel.id` identifies the
speech model, and `speechModel.version` records the exact model version that produced this
transcript. Both model fields are required; a transcript must not leave its producing model version
unknown.

## Required fields

Every export has these top-level fields:

- `schemaVersion` — the export schema's major and minor version.
- `transcriptId` — a stable identifier for this transcript.
- `transcriptRevision` — the revision represented by this export. The first saved state is revision
  `0`; each saved edit advances it.
- `appVersion` — the version of Saurara that wrote the export.
- `speechModel` — an object with the required `id` and `version` fields.
- `textLayer` — the fixed value `verbatim`. Tidied or translated text does not replace the source
  transcript in this contract.
- `project` — the project header.
- `consentRecorded` — whether per-recording consent was recorded, as a required boolean. It does not
  record upload consent.
- `speakers` — the speaker records.
- `turns` — the transcript turns, in order.
- `totals` — the counts and timeline duration defined below.
- `exportSettings` — the settings and availability flags needed to read the totals and confidence
  data.
- `editLog` — the embedded edit log. It uses the same JSON shape as a standalone edit-log export.

### Project header

`project` groups the project and interview header fields so those details stay together. Its
required fields are:

- `title` — the project title.
- `identifier` — the project's identifier, which may be shared by several transcripts.
- `createdDate` — the date the project was created, written as `YYYY-MM-DD`.
- `languageSetting` — the user's chosen setting: `ha` for Hausa, `en` for English, `both` for
  Hausa and English, or `null` if no option was chosen. This is a closed set and a user setting, not
  a language inferred from the transcript.

`place`, `interviewer`, and `interviewDate` are optional. If present, each may be a string or `null`;
absent or `null` means “not recorded” and must never be inferred. `interviewDate`, when a string,
uses `YYYY-MM-DD`. `createdDate` remains the required project creation date.

`consentRecorded` is at the transcript root because it records consent for this recording, not for
the project as a whole. It is required and must be a boolean; it does not record upload consent.

### Speakers

Each item in `speakers` has a required, unique `id`. `label` is an optional display label. `role` is
optional and, when present, is `interviewer`, `respondent`, `other`, or `not_set`. A missing role or
`not_set` means the role is not known or was not assigned; neither product may infer it.

`exportSettings.speakerRoleAvailability` must be `available`, `partial`, or `unavailable`.
`available` means all listed speakers have an assigned role; `partial` means some do; `unavailable`
means none do. Insights must show this limitation when roles are partial or unavailable.

### Turns and words

Each item in `turns` has these required fields:

- `index` — the turn's zero-based position in the array.
- `speakerId` — the ID of the speaker who is assigned to the turn. It must match an item in
  `speakers`.
- `startMs` and `endMs` — turn start and end times in whole milliseconds from the start of the
  recording. `endMs` must not be earlier than `startMs`. Turns may overlap.
- `text` — the verbatim text for the turn.
- `words` — an array of word records. Use an empty array when word-level alignment is not available;
  do not invent word records to fill a gap.

Each word record has a zero-based `index` and `text`. Its `startMs` and `endMs` timestamps are
optional, but if either is present both must be present. Its `confidence` is an optional number from
`0` to `1`; its meaning depends on `exportSettings.confidenceAvailability`.

The turn's `language` tag is optional. When present, it must be one of the closed 1.0 set: `ha`,
`en`, or `mixed` for a turn that switches between languages. Adding a tag requires a minor-version
bump. A 1.0 reader warns on a tag from a later minor version and does not guess or map it to a
supported tag; an unlisted tag fails validation against the 1.0 schema. The required
`exportSettings.languageTagAvailability` flag has these meanings:

- `available` — every turn has a language tag.
- `partial` — some turns have a language tag and some do not.
- `unavailable` — no turn has a language tag; omit `language` from every turn.

When a tag is missing, Insights must report that it is missing. It must not infer the language from
the words.

When `turns` is empty, `languageTagAvailability` must be `available`. The empty list has no missing
or partial tags to report.

### Confidence and export settings

`exportSettings` has these required fields:

- `confidenceThreshold` — the threshold in force, from `0` to `1`, or `null` if none was set.
  “Below threshold” means a score strictly less than this value.
- `confidenceAvailability` — required `wordLevel` and `turnLevel` objects. Each has a `status` of
  `available` or `unavailable`. An unavailable status must include a non-empty `reason`; for example,
  a model family may not produce word-level confidence. An available status must not include a
  reason.
- `languageTagAvailability` — `available`, `partial`, or `unavailable`, as defined above.
- `speakerRoleAvailability` — `available`, `partial`, or `unavailable`, as defined above.

When word-level confidence is available, every word record has a numeric `confidence`, and at least
one word record exists across the export. If there are no word records or none carries numeric
confidence, mark word-level confidence unavailable and give the reason in
`confidenceAvailability.wordLevel`. When word-level confidence is unavailable, omit that field.
Turn-level confidence follows the same rule: when available, at least one turn must exist and every
turn has a numeric `confidence`; when unavailable, no turn has that field. Never replace unavailable
confidence with `0` or `1`.

If both confidence levels are unavailable, a saved threshold is not meaningful: Insights must not
calculate a low-confidence rate. If word confidence is unavailable but turn confidence is
available, Insights may show a turn-level proxy by applying each turn's score to its whitespace-counted
words. It must label that result as an approximation, not as a word-confidence rate. If the threshold
is `null`, no low-confidence rate can be calculated.

When word-level confidence is available, the word-confidence rate uses `totals.alignedWordCount` as
its denominator. The rate is unavailable when that count is `0`.

### Totals

`totals` has the required integer fields `durationMs`, `turnCount`, `wordCount`, `alignedWordCount`,
and `speakerCount`. They are summary values that Insights can recompute:

- `durationMs` is the greatest `endMs` among the turns, or `0` when there are no turns. It is the
  transcript's timeline endpoint from recording start; it does not claim to include trailing silence
  or untranscribed audio.
- `turnCount` is the number of items in `turns`.
- `wordCount` is the number of non-empty pieces obtained by splitting each turn's `text` on Unicode
  whitespace. Punctuation stays attached to a piece; this is a consistent counting rule, not a
  language-specific tokenizer. It does not depend on the optional `words` array.
- `alignedWordCount` is the number of word records across all turns. It is `0` when there are none.
- `speakerCount` is the number of items in `speakers`.

Insights should recompute both word counts from the transcript. Per-100-word rates, language shares,
and edit density use `wordCount`; the word-level confidence rate uses `alignedWordCount`. A mismatch
is an invalid export, not a reason to silently trust a total.

## Embedded edit log

`editLog` is required in a 1.0 transcript export. An export without it is invalid: Insights shows a
validation error, computes no edit metrics, does not crash, and does not substitute an empty log. If
there are no edits, `edits` is an empty array. The same object can also be exported as a standalone
edit-log JSON file; there is no second edit-log shape. Its fields and version rules are defined in
[`edit-log.md`](edit-log.md). The embedded `editLog.transcriptId` and
`editLog.currentTranscriptRevision` must match the top-level `transcriptId` and `transcriptRevision`.

Adding an edit type requires a minor-version bump to the edit-log contract and to the transcript-
export contract because the embedded schema carries the same closed type list. Reader behavior for
an unknown later-minor type is defined in [`edit-log.md`](edit-log.md).

The embedded `editRecord` definition and the standalone schema's definition must remain equal. Phase
6 owes a test that compares them; that test is not built in this phase. The definitions stay
duplicated in 1.0 so the contracts do not depend on cross-file `$ref`s.

## Validation and privacy

The schema checks field types, required fields, version major, and the availability rules that can be
checked from one export. A reader must also check that turn and word indices are in order, speaker
IDs are unique, speaker references resolve, and each turn has `endMs >= startMs`. The reader must
check that edit-log identifiers and revisions match and that totals recompute correctly. These
checks relate multiple fields and are not all expressible in this schema.

In JSON Schema 2020-12, `date` and `date-time` `format` keywords are annotations unless the
validator asserts formats. Phase 6 must enable format assertion, for example with `ajv-formats`.

The export contains transcript text and may contain sensitive content, so handle the file with care.
It never contains audio, device identifiers, API tokens, passwords, or keystore material. Saurara
Insights does not send the export to a server or log transcript text. This export contract is the
only link between Saurara and Insights.
