# T14 report

## Changed
- `LICENCE-AUDIT.md:5, 41, 76` — added the 19 December update note, made the missing w2v-BERT share-alike note explicit in the licence cell, and rewrote the closing counts from the rows now on disk.
- `DECISIONS.md:4, 30, 40, 46, 88–94, 111, 120, 122–136` — recorded the review and contract update, added the descriptive-only and graceful-queue rules, attributed the cost rule to the owner, refreshed the Silero risk, and added the contract decisions.
- `README.md:7, 40` — reflected the decision record’s 19 December update and stated the $0/month target as an owner requirement. Line 3 already said “analytics app” and was left unchanged.

## Verified
- Read `.agent/T12-report.md` findings B1, S1–S3, S10, O1, O13 and O14; read the relevant project rules and spec sections, all three target documents, and both current prose contracts.
- The source documents already used Apache-2.0 for Whisper, marked the CLEAR w2v-BERT row `to check`, recorded the README and licence audit as done, marked host terms unverified, and called Insights an “analytics app”. These statements were preserved.
- `functions.grep` on status cells returned: `\| allowed \|` — 15 matches; `\| to check(?: — [^|]+)? \|` — 15; `\| refused \|` — 1; `\| conflict to resolve \|` — no matches; `\| allowed with share-alike note \|` — no matches.
- The tables contain 9 app-library rows, 10 speech-model rows, 8 dataset rows and 4 tooling/hosting rows (`LICENCE-AUDIT.md:21–29, 37–46, 52–59, 65–68`), for 31 total. The current status counts are 15 allowed, 0 allowed with share-alike note, 1 refused, 0 conflict to resolve and 15 to check.
- Compared with the first read, sherpa-onnx and Silero VAD are now marked `allowed` (`LICENCE-AUDIT.md:22–23`), and FLEURS English is now marked `allowed` (`LICENCE-AUDIT.md:53`); this ticket did not edit those rows. The current totals differ from the brief’s anticipated 12 allowed, 0 share-alike, 1 refused, 1 conflict and 17 to check (`.agent/T12-report.md:84`; `.agent/T14-brief.md:40–44`). The closing summary follows the rows currently on disk.
- `DECISIONS.md` now states that a missing embedded `editLog` invalidates the export. Its version, missing-data and reader-check wording follows the contract.
- Contract version 1.0 is stated in `shared/transcript-export.md:8–15` and `shared/edit-log.md:9–22`.
- Project header fields, consent and language setting are stated in `shared/transcript-export.md:47–62`.
- The closed set for turn-language tags is stated in `shared/transcript-export.md:91–105`.
- Word-count definitions, metric denominators and the turn-confidence proxy are stated in `shared/transcript-export.md:128–154`.
- Missing `editLog` handling is stated in `shared/transcript-export.md:156–167`; later-minor unknown-type degradation is in `shared/edit-log.md:16–20`.
- The `note` and `header_edit` types are stated in `shared/edit-log.md:54–61, 70–83`.
- Edit-log reader checks are stated in `shared/edit-log.md:107–123`; transcript reader checks are in `shared/transcript-export.md:173–182`.
- The `editRecord` equality test is specified in `shared/transcript-export.md:169–171` and `shared/edit-log.md:25–28`.
- Date-format assertion is specified in `shared/transcript-export.md:181–182` and `shared/edit-log.md:125–127`.
- The search for `.agent/T9-brief.md` and `.agent/T7-report.md` in `DECISIONS.md` returned no matches. The free-host terms remain marked unverified, the Phase 0 README/audit entries remain under Done, and the ODK quote matches Phase 9.
- README searches returned no matches for “analytics page”, `.agent/T9-brief.md`, or `.agent/T7-report.md`. Its links resolve to files present in the repository; the section 10 link matches `DECISIONS.md:106`. The owner-action, unverified and next-step statements match the decision record.
- All numbered fixes in `.agent/T14-brief.md:30–86` are complete or were already present. No numbered item was omitted.
- A `TODO(source)` search across the three edited root documents and this report returned no matches.
- New numbers are sourced as follows: row totals from the `functions.grep` output above; the 19 December update from `.agent/T14-brief.md:79–80` and `DECISIONS.md:4`; `$0/month` from the owner requirement in `.agent/T14-brief.md:56–59`; contract version 1.0 from the contract lines cited above.

## Deviations
- The pre-existing `.agent/T14-report.md` contained model-licence findings for a different task. Its findings and caveats were removed when replacing it with the current brief’s required skeleton; the existing progress log was retained. No project document content was removed by that reset.
- The shell tool was permission-rejected, so no shell command ran. I verified with file reads and searches instead.
- The licence-row statuses differed from the first read in later reads. I did not change those rows, and I could not establish who or what changed them.
- Removed the stale DECISIONS statement that Silero’s source-licence conflict remained unresolved; the current dated audit marks the source licence MIT. Kept the unresolved caveat about whether MIT covers the model weights and exact bundled files.
- Replaced the cost section’s broad spec citation with the owner requirement for zero monthly cost and the exact Phase 9 ODK wording; the cost target itself was not changed.

## Unproven
- Why or when the sherpa-onnx, Silero VAD and FLEURS English status rows changed between the first read and the later read; no Git status, history or diff was run because shell access was denied.
- Licence source pages were not re-fetched because the brief prohibits network access. No build, schema validation or link-checking command was run; file targets and the decision anchor were checked by reads, searches and a file listing.
- No `TODO(source)` placeholders remain.
