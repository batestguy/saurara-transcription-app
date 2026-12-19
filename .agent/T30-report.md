# T30 report

## Changed

- Plan: correct only findings B1, S1–S4, S10, O1, and O14 in the seven named Phase 0 documents.
- `LICENCE-AUDIT.md:39` — CLEAR Global w2v-BERT is `to check — share-alike note required first`.
- `LICENCE-AUDIT.md:74` — closing summary now reports 12 allowed, 0 allowed with share-alike note, 1 refused, 1 conflict to resolve, and 17 to check (31 rows).
- `DECISIONS.md:119` — the root README and starter licence audit are listed as written.
- Removed the stale “Pending project work” subsection, which said the README and audit still needed writing even though both are present.
- `DECISIONS.md:25`, `:55`, and `:111` — ticket-note citations were replaced with the public project sources that support each statement.
- `README.md:40` — the $0/month target is stated as the owner's target, without a misleading source link.
- `DECISIONS.md:85` — the source now points to the owner's global working rules, Invariant 4, and retains the spec citation for Phases 8–9.
- `shared/transcript-export.schema.json:7–22` and `shared/edit-log.schema.json:7–22` — the `schemaVersion` objects no longer set `additionalProperties: false`.
- `DECISIONS.md:43` — the static-hosting status now says free-tier terms are unverified; host selection remains pending.
- `README.md:3` — “analytics page” is now “analytics app,” matching the spec.
- `DECISIONS.md:81` — the ODK Central rationale quotes “Do not assume a paid tier without approval” and cites `Saurara.txt:276`.

## Verified

- Recounted table rows from `LICENCE-AUDIT.md:19–27` (app), `:35–44` (speech), `:50–57` (datasets), and `:63–66` (tooling and hosting): 9 + 10 + 8 + 4 = 31. Status counts match the closing summary: 12 allowed, 0 share-alike, 1 refused, 1 conflict, 17 to check.
- Re-read the `schemaVersion` definition in both schema files after the S4 change.
- JSON parse command:
  `SELECT 'transcript-export.schema.json' AS file, COUNT(*) AS parsed_rows FROM read_json_auto('D:/SauraraTransciptionApp/shared/transcript-export.schema.json') UNION ALL SELECT 'edit-log.schema.json' AS file, COUNT(*) AS parsed_rows FROM read_json_auto('D:/SauraraTransciptionApp/shared/edit-log.schema.json')`
  Output: `success: true`; rows were `transcript-export.schema.json, 1` and `edit-log.schema.json, 1`.
- A search for `"additionalProperties": false` in both `shared/*.schema.json` files returned no matches.

## Deviations

- The patch tool reported a context error during S4, but re-reading both files confirms the intended removal in each. A full change comparison is still pending.

## Unproven

- No repository-wide diff check ran because shell access was denied. The scope is based on the named patches and target-file rereads; a full diff was not independently verified.

### Open - needs the owner

- S5–S8 remain unresolved and unchanged.
- Optional findings O2–O13 and O15 remain open; they were not part of this ticket's authorized fixes.
