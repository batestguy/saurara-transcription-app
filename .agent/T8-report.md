# T8 Report

## Changed

- `shared/transcript-export.md:6,23,91,118,135,143` — versioning, required fields, settings, totals, embedded edit log, and privacy.
- `shared/transcript-export.schema.json:1` — Draft 2020-12 schema, major-version rule, and language, role, and confidence conditions.
- `shared/edit-log.md:7,18,56,86` — versioning, log fields, closed edit types, and privacy.
- `shared/edit-log.schema.json:1` — standalone Draft 2020-12 schema with an in-file edit-record definition and no remote references.
- `.agent/T8-progress.md:1` — start/done notes for each unit.
- `.agent/T8-report.md:1` — incremental findings and verification status.

## Verified

- Source basis read: `Saurara.txt:3,44–50,154–174,199–242`; `AGENTS.md:35–48,58–60`; `.agent/T7-report.md:11,13`. `glob shared/**/*` returned `No files found`.
- `tools.rmcp.list_allowed_r_packages(category="all")` returned `total_count=429`; filtering for JSON/schema names returned `["jsonlite"]`.
- `tools.rmcp.execute_r_analysis` with `result <- rownames(installed.packages())[grepl("json|schema|valid", rownames(installed.packages()), ignore.case = TRUE)]` returned `["geojsonsf","jsonify","jsonlite","rapidjsonr","rjson","yyjsonr"]`. No JSON Schema validator was identified in the installed R packages.
- `tools.rmcp.execute_r_analysis` ran `jsonlite::fromJSON(path, simplifyVector=FALSE)` for both schema files. Output: `{"shared/transcript-export.schema.json":"parse OK","shared/edit-log.schema.json":"parse OK"}`.
- After tightening the conditions, the same `jsonlite::fromJSON(path, simplifyVector=FALSE)` check again returned `parse OK` for both schema files.
- Final field-name audit: an R walker collected every schema `properties` key and `required` name, then searched the matching Markdown for each backticked field. Output: transcript schema — `52` property names and `51` required names, no missing mentions; edit-log schema — `15` property names and `15` required names, no missing mentions.
- Cross-schema check: R `identical()` returned `TRUE` for the shared `schemaVersion` and `editRecord` definitions and for the embedded versus standalone edit-log shape. All four `$ref` values were local (`#/$defs/...`); the transcript version rule reads `major const 1`, `minor minimum 0`.

## Deviations

- The first skeleton used generic headings; corrected it to the four headings required by the ticket.
- The R package-list helper failed with `Error: object 'false' not found`; checked installed package names directly instead. The shell tool was permission-denied, so PowerShell and command-line/Node validator checks could not be run.
- No contract caveat was removed; interim drafting notes were moved from Changed to the source-basis line above after the files were complete.

## Unproven

- Only JSON syntax parsing was verified. No JSON Schema validator was run; whether a command-line or Node validator is installed remains unknown because shell access was denied.
- No `TODO(source)` markers remain.
