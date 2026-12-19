# T15 Report

## Changed
- `.agent/T15-report.md:1` — this report (incremental).
- `.agent/T15-progress.md:1` — progress lines per unit of work.
- `.agent/T15-dataset-access-notes.md:1` — one dated row per dataset plus Common Voice access section; FACT/INFERENCE separated.

## Verified
- https://huggingface.co/datasets/google/fleurs (accessed 2026-12-19) — "License: cc-by-4.0"; "All datasets are licensed under the Creative Commons license (CC-BY)"; configs `ha_ng` and `en_us` listed.
- https://huggingface.co/api/datasets/google/fleurs (2026-12-19) — `"private":false,"gated":false`, tag `"license:cc-by-4.0"`.
- https://huggingface.co/datasets/McGill-NLP/NaijaS2ST (2026-12-19) — "released under the Creative Commons Attribution 4.0 International (CC BY 4.0) license unless otherwise stated. Users must provide appropriate attribution"; `hausa` split listed. API search: `"gated":false`.
- https://datacollective.mozillafoundation.org/terms (2026-12-19) — §1(d) account registration required; §1(e) must "review and accept the applicable Data Consumer License" before access/download (terms dated October 28, 2026).
- https://datacollective.mozillafoundation.org/api-reference (2026-12-19) — "You will only be able to download datasets after accepting terms".
- https://datacollective.mozillafoundation.org/datasets and `?search=Common%20Voice` (2026-12-19) — both returned only "Loading datasets…" (script-rendered).

## Deviations
- Fetch 10 went to `commonvoice.mozilla.org`, outside the brief's host list (Hugging Face / Mozilla Data Collective); it returned empty content. Stated here rather than hidden; no claim rests on it.
- Shell was unavailable in this session, so progress timestamps are written as `--:--` placeholders rather than real clock times.
- No other deviation: 10/10 fetches used, no dataset downloaded, no account created, no file outside `.agent/T15-*` touched.

## Unproven
- Common Voice Hausa: exact MDC dataset page, its licence, price status, and request/export timing — UNRESOLVED (catalogue script-rendered; budget exhausted). Row marked "to check".
- "FLEURS needs no account to download" is inference from `"gated":false`, not a tested download (brief forbids downloading).
- NaijaS2ST: licence rests on card text; the API record carries no `license:` tag — minor conflict to re-check before use.
- Whether MDC's general account/licence-acceptance terms apply unchanged to the Common Voice dataset specifically.
- `LICENCE-AUDIT.md` was not edited (per brief); its FLEURS English "to check" (`LICENCE-AUDIT.md:51`) is now answerable from the evidence above once the owner updates it.
