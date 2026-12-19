# T10 Report

## Changed
- Created `LICENCE-AUDIT.md` at the repository root; the rule, four tables, update instructions and summary are now drafted.
- `LICENCE-AUDIT.md:1–27` — added the date, quoted rule, repository licence and app-library table.
- `LICENCE-AUDIT.md:29–44` — added separate rows for the speech, diarization and translation models.
- `LICENCE-AUDIT.md:46–57` — added the dataset table, including unnamed or unverified sets marked `to check`.
- `LICENCE-AUDIT.md:59–70` — added tooling and hosting rows plus instructions for dated updates.
- `LICENCE-AUDIT.md:72–74` — added the closing status count.

## Verified
- Read `.agent/T10-brief.md` (lines 1–116): this is a starter audit task with a fixed source boundary.
- Read `AGENTS.md` lines 31–34 and 50–107: the licence rule is explicit, and the known component facts are dated 17 December 2026.
- Read `Saurara.txt` lines 56–76, 78–120, 335–368: these name planned licence checks, project components and the cross-cutting licence rule.
- Read `DECISIONS.md` section 10, lines 97–111: it carries forward the Common Voice, Silero VAD and Opus-MT risks as unresolved.
- Read root `LICENSE` lines 2–4: it is the Apache License, Version 2.0.
- The required repository `LICENSE` file is present; its heading confirms Apache 2.0.
- The app-library table uses only licence values stated in `AGENTS.md`; unstated values are marked `to check`.
- The model table records the stated MIT, Apache-2.0, CC-BY-SA-4.0 and non-commercial cases; unlisted model licences are marked `to check`.
- Dataset rows distinguish the stated Hausa FLEURS licence from the unlisted English split and retain the Common Voice, TWB Voice, CLEAR Global and mock-data checks.
- Hosting and account rows are marked as service terms or quota checks, not as software licences.
- Counted the rows by hand: 12 allowed, 1 allowed with share-alike note, 1 refused, 1 conflict to resolve and 16 to check (31 rows); see `LICENCE-AUDIT.md:19–27, 35–44, 50–57, 63–66, 74`.
- Searched `AGENTS.md` with `MIT|Apache 2\.0|Apache-2\.0|BSD(-3)?|CC0|CC-BY(-SA)?(-4\.0)?|CC BY-NC|non-commercial|research-only|custom user-cap`; the search returned 12 matches covering every stated component licence and refusal term used in the audit. The repository licence is separately sourced to `LICENSE:2–4`.
- Re-read `LICENCE-AUDIT.md` lines 1–74; all four tables and the closing summary are present.

## Deviations
- The first skeleton did not match the brief's required headings; corrected it before substantive drafting.

## Unproven
- No external licence pages were checked, as required by the brief. Exact package, model-card and dataset-card versions, the unresolved Silero VAD licence conflict, current hosting terms, account quota and unselected test/PWA tools still need dated checks before use.
- No independent review was run in this subtask; the parent session should review the audit before it is treated as final.
