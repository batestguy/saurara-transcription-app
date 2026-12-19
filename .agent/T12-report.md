# T12 report — Phase 0 documents: accuracy, verification honesty, consistency, privacy, licence rules

Read-only review. Files written: this report and `.agent/T12-progress.md`. Nothing else.
Two passes, then a third re-check of B1, S1, S4 and S10 against the files (no change to findings). The second pass resolved every item the first pass marked PENDING.

## Changed

Inspected, read in full (line counts from the read tool):
- `Saurara.txt` (368 lines)
- `README.md` (40)
- `DECISIONS.md` (130)
- `LICENCE-AUDIT.md` (74)
- `shared/transcript-export.md` (153)
- `shared/transcript-export.schema.json` (1206)
- `shared/edit-log.md` (90)
- `shared/edit-log.schema.json` (432)
- `AGENTS.md` — the copy loaded at session start. That copy has no line numbers, so it is cited by section name.
- `.agent/T12-brief.md`, and a listing of `.agent/`

Also inspected in the second pass: the visible repository tree, `LICENSE` lines 1–6, `.gitignore`, and a literal search for `$0` across the repository.

No repository file was changed.

## Verified

Method: reading and counting by hand, plus a file listing, a file read, a text search, and a timestamp read. Nothing was executed.

| Check | Verdict | Items |
|---|---|---|
| 1. Overclaims, invented facts | pass with risks | S2, S3, O14 |
| 2. False "verified" | pass | none |
| 3. Contradictions | fail (narrow) | S1, S4; spec gaps S5–S7 |
| 4. Contract completeness | fail (narrow) | S5–S8; required lists match both ways |
| 5. Schema soundness (reasoned) | pass with risks | S4, S9; O3–O8 |
| 6. Licence rule application | fail (narrow) | B1; everything else passes |
| 7. Privacy | pass | repository tree checked |
| 8. README accuracy | pass with risks | S1 sits in DECISIONS.md; links and `.gitignore` confirmed |

**1. Overclaims.** No document says `app/`, `insights/`, app code, an account, a device, or a state file exists. Each is called planned or pending: `DECISIONS.md:19`, `:23`, `:59`, `:63`, `:69`, `:73`, `:126`; `README.md:28–30`. A file listing confirms there is no `app/` or `insights/` folder. Sourcing problems are S2, S3 and O14.

**2. False "verified".** None found. Every item `AGENTS.md` marks unverified is marked unverified or "to check" in the documents:
- Hugging Face quota: `DECISIONS.md:59`, `:63`, `:128–130`; `README.md:28`; `LICENCE-AUDIT.md:66`.
- ODK free tier and comment endpoint: `DECISIONS.md:105`.
- Android swipe-away and restart: `DECISIONS.md:104`.
- Opus-MT Android runner: `DECISIONS.md:103`; `LICENCE-AUDIT.md:44`.
- Silero licence conflict: `DECISIONS.md:102`; `LICENCE-AUDIT.md:21`.
- Common Voice access and terms: `DECISIONS.md:101`; `LICENCE-AUDIT.md:54`.
- Shipped model licences: `LICENCE-AUDIT.md:31`, `:42–43`.
One soft case is recorded at S10.

**3. Contradictions.** S1 (`DECISIONS.md:122` against files that exist) and S4 (`transcript-export.md:12`, `edit-log.md:13` against both schemas). Spec gaps are S5–S7.

**4. Contract completeness.** The shared-contract list at `Saurara.txt:46–50` is fully covered. The required-field lists agree in both directions (checked below). Gaps are against the Phase 4, 6 and 7 wording: S5–S8.

**5. Schema soundness.** Valid 2020-12 keywords. All `$ref`s resolve inside their own file. The availability conditionals match the prose. No pattern, length or range rule contradicts another. Risks are S4, S9 and O3–O8.

**6. Licence rule.** 31 rows (9 app, 10 speech, 8 datasets, 4 tooling). Counts by status: allowed 12, share-alike 1, refused 1, conflict 1, to check 16. These match `LICENCE-AUDIT.md:74` exactly. Every row marked allowed has its licence stated in `AGENTS.md`. RevAI is refused. No research-only or custom-cap item is listed. B1 is the one failure.

**7. Privacy.** The visible repository holds `shared/` with four files and seven root files. There is no audio, no model weights, no keystore, no real transcript and no state file. None of the seven documents contains a personal name, a token, or example data. The schemas contain no example values.

**8. README.** These links resolve: `Saurara.txt`, `AGENTS.md`, `DECISIONS.md`, `LICENCE-AUDIT.md`, the four `shared/` files, `.agent/`, and `LICENSE`. The anchor `DECISIONS.md#10-…` matches the heading at `DECISIONS.md:97`. `LICENSE` lines 2–4 read "Apache License / Version 2.0, January 2004 / http://www.apache.org/licenses/", which matches `LICENCE-AUDIT.md:11`. `.gitignore:2–3` ignores `.agent/*-brief.md` and `.agent/*-progress.md`, which matches `README.md:20`. README status lines agree with DECISIONS: `README.md:28–30`, `:32`, `:34` against `DECISIONS.md:59–63`, `:69–73`, `:123–126`.

**Required-field spot check (prose against schema required list):**
- Transcript root: `transcript-export.md:27–41` against schema `:756–767`. Same 12 fields.
- Project: `:47–51` against `:555–558`. Same 4.
- Speakers: `:55` against `:584`. Only `id`.
- Turn: `:65–72` against `:663–668`. Same 6.
- Word: `:76` against `:639–640`. `index`, `text`.
- Totals: `:120` against `:693–696`. Same 4.
- Export settings: `:93–102` against `:745–748`. Same 4.
- Confidence availability: `:97` against `:725–726`. `wordLevel`, `turnLevel`.
- Speech model: `:32` against `:520–521`. `id`, `version`.
- Edit log root: `edit-log.md:20–27` against `edit-log.schema.json:427–430`. Same 4.
- Edit record: `edit-log.md:29–40` against `edit-log.schema.json:90–96`. Same 7.

**Internal `$ref` targets.** `transcript-export.schema.json` uses `#/$defs/schemaVersion` (`:466`, `:493`), `#/$defs/editRecord` (`:479`), `#/$defs/availability` (`:718`, `:721`), `#/$defs/editLog` (`:752`). `edit-log.schema.json` uses `#/$defs/schemaVersion` (`:409`) and `#/$defs/editRecord` (`:422`). All are defined.

**`$id` strings.** `transcript-export.md:15` matches `transcript-export.schema.json:3`. `edit-log.md:15` matches `edit-log.schema.json:3`.

### Findings

**Blocking**

- **B1 — `LICENCE-AUDIT.md:39`.** The CLEAR Global w2v-BERT 2.0 Hausa row is labelled "allowed with share-alike note". The audit's own rule says that label applies "only when the required note is included in both the exact model card and this audit" (`LICENCE-AUDIT.md:13`). The row (`:39`) and the update rule (`:70`) both say the note is still to be written. Neither the model card nor the audit has it, so the label runs ahead of its condition. This breaks the licence gate in `AGENTS.md` ("CC-BY-SA only with a share-alike note in the model card and licence audit") and `Saurara.txt:361`. Fix: relabel the row "to check — share-alike note required" until both places carry the note. Then `LICENCE-AUDIT.md:74` becomes 12 allowed, 0 share-alike, 1 refused, 1 conflict, 17 to check. Still 31 rows.

**Should fix**

- **S1 — `DECISIONS.md:122`.** "The repository root has no README or starter licence audit; both remain to be written." Both exist: `README.md` and `LICENCE-AUDIT.md`. The Done list (`DECISIONS.md:117–118`) should say so. A factual contradiction between documents.

- **S2 — sources that point at ignored ticket notes.** `DECISIONS.md:25`, `:55` and `:85` cite `.agent/T9-brief.md`. `DECISIONS.md:111` cites `.agent/T7-report.md`. `.gitignore:2–3` ignores `.agent/*-brief.md` and `.agent/*-progress.md`, so T9-brief is not in the public repository. `.gitignore` does not ignore reports, so whether T7-report is committed is not checked. `AGENTS.md` ("Read first") says notes from earlier tickets "are not project state". A reader of the public repository cannot open T9-brief. Fix: cite `Saurara.txt`, `AGENTS.md`, or the owner's rules directly.

- **S3 — "$0/month" source.** Stated at `README.md:40` and `DECISIONS.md:79`. A text search across the repository finds the phrase only in those two places among the seven documents. It is not in `Saurara.txt` or the repository `AGENTS.md`. It comes from the owner's global rules, invariant 4. `.agent/T9-report.md:12` says T9 drafted the target. `DECISIONS.md:83–85` cites T9-brief and `Saurara.txt` Phases 8–9; those say "free" and "no-cost", not $0/month. Fix: cite the owner's rule. The target itself matches the spec's intent.

- **S4 — "the schema allows extra fields" is false for one object.** `transcript-export.md:12` and `edit-log.md:13` say the schema allows extra fields so a minor version can add optional fields. Both schemas set `additionalProperties: false` on `$defs.schemaVersion` (`transcript-export.schema.json:22`, `edit-log.schema.json:22`). A future minor that adds an optional field inside `schemaVersion` would fail 1.0 validation. The root objects are open, so the claim holds there. Fix: drop `additionalProperties: false` from `schemaVersion`, or reword the prose to name which objects are open.

- **S5 — edit-log cases the spec names but the contract does not decide.**
  - (a) Missing edit log. `transcript-export.md:137` says the edit log is "always present", and `transcript-export.schema.json:767` requires it. The spec asks how missing edit logs degrade without a crash (`Saurara.txt:206`) and requires graceful handling of them (`:240`). The prose never says what an export without one means. Record a decision: invalid export, or optional with a stated degraded result.
  - (b) Closed edit-type list. `edit-log.md:56–77`, `transcript-export.schema.json:92–101`, `edit-log.schema.json:36–45`. The list has no notes type and no header-field edit. The spec wants timestamped notes (`Saurara.txt:162`, `:169`), "notes where available" in edit density (`:230`), editable header fields (`:164`, `:169`), and "every edit" as first-class data (`:156`). Because the list is closed in 1.0, a later type would not validate against 1.0. The minor-version rule (`edit-log.md:11–13`) does not say whether a type can be added in 1.x. Decide now and say which rule applies.

- **S6 — transcript fields the spec names but the contract does not carry.**
  - (a) Project header. `transcript-export.md:45–51` has title, identifier, createdDate, languageSetting. The spec's header fields are project, identifier, date, place, interviewer, languages, consent (`Saurara.txt:164`). Place, interviewer and consent are absent. `createdDate` is the project creation date, not an interview date. Consent is recorded per recording (`Saurara.txt:137`, `:148`) but the export has no consent field. Record include-or-exclude for each, with reasons.
  - (b) Language tags. `transcript-export.md:80–81` says "a language tag such as `ha` or `en`, or the value `mixed`". `transcript-export.schema.json:652–655` accepts any non-empty string. Insights must report shares of Hausa, English or mixed (`Saurara.txt:228`). Fix: an enum (`ha`, `en`, `mixed`) or a stated pattern, and say whether the set is closed.

- **S7 — degradation missing from the edit-log contract.** `Saurara.txt:70` asks the edit-log contract to cover degradation. `edit-log.md` has no degradation paragraph. Its sections are Versioning, Log fields, Closed list, Privacy. The reader checks at `:82–84` name what to check but not what a reader does on failure. The transcript side already says a totals mismatch is an invalid export (`transcript-export.md:132–133`). Add the same statement for the edit log.

- **S8 — two "word" counts with no rule linking them.** `transcript-export.md:115–116` uses "the number of word records" as the denominator for the word-level confidence rate. `transcript-export.md:127–129` defines `totals.wordCount` as whitespace-split pieces, which "does not depend on the optional words array". Nothing ties them together. The spec's Phase 7 asks for "per 100 words" and "percentage of words" (`Saurara.txt:229–230`) without saying which. Name the two counts differently, and state which one edit density, language shares and the low-confidence rate use. Any number in a brief depends on this choice.

- **S9 — two copies of the same edit-record rules.** `transcript-export.schema.json:80–461` and the embedded `editLog` at `:462–489` repeat `edit-log.schema.json:24–405`. The prose says there is "only one edit-log shape" (`edit-log.md:3–5`, `DECISIONS.md:11`). Nothing checks that the copies stay equal. I compared the edit-type blocks by reading and they agree. I did not diff them. Fix: one shared definition, or an equality test in Phase 6.

- **S10 — free static host shown as decided.** `DECISIONS.md:39` and `:43` say "decided" for free static hosting, with GitHub Pages or Cloudflare Pages Free as the options. `LICENCE-AUDIT.md:65` marks the service terms "to check". `DECISIONS.md` does not mark the free tier as unverified. Fix: add "free-tier terms unverified" at `DECISIONS.md:43`.

**Optional**

- **O1 — `README.md:3`** says "analytics page". `Saurara.txt:13` says "analytics app", and `DECISIONS.md:39` says "installable Insights app".
- **O2 — `transcript-export.md:70–71`** requires `endMs` not earlier than `startMs`. The schema cannot express this. The reader list (`:145–148`) says only "timestamps are sensible". Name the rule there.
- **O3 — format keywords.** `transcript-export.schema.json:89` (`editedAt`, "date-time"), `:540` (`createdDate`, "date"), `edit-log.schema.json:33`. In 2020-12 these are annotations unless the validator asserts formats. The prose says "a date-time with a timezone" (`edit-log.md:33`) and "YYYY-MM-DD" (`transcript-export.md:49`). Say so, or turn on format assertion in Phase 6.
- **O4 — `wordLevel` available with no word records.** The schema accepts it (`transcript-export.schema.json:875–924` is vacuously true). The prose says the rate is then unavailable (`transcript-export.md:115–116`). Consider requiring "unavailable" when there are no word records.
- **O5 — speaker `id` uniqueness** is not stated (`transcript-export.md:55`; schema `:566–569`).
- **O6 — merge and split indices.** `edit-log.md:80–81` says a merge's `turnIndex` must be the first affected turn. `:67–68` says a split's `affectedTurnIndices` must equal its `turnIndex`. The reader checks at `:82–84` name neither, and the schema enforces neither.
- **O7 — revision arithmetic.** State that `currentTranscriptRevision` equals the number of edits when the log is complete (`edit-log.md:26`, `:49–54`). It is a reader check today.
- **O8 — zero-turn export.** `languageTagAvailability: partial` cannot be satisfied with zero turns (`transcript-export.schema.json:800–842` needs one tagged and one untagged turn). The prose does not say which value a zero-turn export takes.
- **O9 — `languageSetting`** is any non-empty string (schema `:542–552`). The prose says "the language option the user chose" (`transcript-export.md:50–51`). No option list is defined anywhere.
- **O10 — "time".** The spec lists "time" (`Saurara.txt:163`). The contract records `editedAt`, the wall-clock time of the edit (`edit-log.md:33`). Position in the recording is not recorded. Say which one was meant.
- **O11 — undo and redo** (`Saurara.txt:163`, `:170`) are not mapped to the log. `edit-log.md:26` calls it "the complete edit history", so undo must either append an edit or remove one. The prose does not say which.
- **O12 — not in `LICENCE-AUDIT.md`:** ODK Collect and Central (`Saurara.txt:271–276`); Google Colab and Google Drive (`:94`, `:107`, `:114`); the Phase 2 training libraries; the Phase 5 DOCX/PDF generator (`:184`). These are later phases, so Optional.
- **O13 — cross-cutting rules absent from every Phase 0 document.** Insights is descriptive only, warns on small samples, and makes no significance claims (`Saurara.txt:365`). Network work must queue or retry (`:362`). Add these to `DECISIONS.md`.
- **O14 — paraphrase.** `DECISIONS.md:81` says the spec tells us "not to rely on a paid ODK Central tier". The spec says "Do not assume a paid tier without approval" (`Saurara.txt:276`). Quote the spec.
- **O15 — no example export** in `shared/`. Not a Phase 0 requirement. Phase 6 asks for fixtures (`Saurara.txt:215`).

## Three risks a reader should check hardest

1. **`LICENCE-AUDIT.md:39`** with `:13`, `:70` and `:74`. This is the one place the licence gate is applied, and its counts depend on it.
2. **Closed sets in the contract.** Language tags (`transcript-export.md:80–81`; schema `:652–655`), edit types (`edit-log.md:56–77`), and missing edit logs (`transcript-export.md:137`). These decide whether Insights can compute the Phase 4–7 metrics at all.
3. **Two word counts.** `transcript-export.md:115–116` against `:127–129` (S8). Every per-100-words figure depends on which one is used.

## Deviations

- The server restarted mid-task. I resumed from the report skeleton and the progress file. The seven documents were already in this session, so I did not re-read them.
- I wrote the findings before the last verification reads, so they would survive another restart. The second pass resolved every item that was marked PENDING.
- One shell form was refused (a piped `Get-ChildItem`). I reran it in plain form and did not try further variants.
- A write call went out with no arguments and was refused by the tool. I resent it with the path and content.
- Not run: a JSON parse of either schema, any validator, `git status`, `git log`. The schemas were judged by reading only.
- Second pass finished at 17:00 (the report's write time). The progress file uses the same stamp.

## Unproven

- JSON syntax of both schema files: read by eye, not parsed.
- The availability conditionals, the `contains` logic for partial language and speaker roles, and `dependentRequired`: reasoned, not run against sample exports.
- Whether a 2020-12 validator enforces `format` by default (the Phase 6 choice is Ajv): not run.
- Licence facts: taken from `AGENTS.md` (checked 17 Dec 2026, by its own statement). Not re-checked against source pages; no network access.
- Whether the seven documents are committed to git: not checked.
- Whether the two `editRecord` copies are equal: compared by reading only.
- Not reviewed (out of scope): other `.agent/` notes. The text search matched `.agent/T6-report.md:4`, which states licences for Capacitor (MIT) and sherpa-onnx (Apache-2.0) that `AGENTS.md` does not give. `LICENCE-AUDIT.md:19–20` correctly marks both "to check". Until the exact package is checked and dated, a builder should not copy the T6 statement.
- Resolved in the second pass: the repository tree, `LICENSE`, `.gitignore`, and the `$0` search. Nothing is left PENDING.

## Verdict

Send back for a narrow fix. Required: B1 (one cell and its counts) and S1 (one stale line). S4 is a one-line schema change. S5–S8 should be fixed or recorded as decisions in the same pass. Everything else ships with fixes.

Single check before believing it: validate one synthetic export for each combination of `languageTagAvailability` (available, partial, unavailable) and `wordLevel` status (available, unavailable) against `transcript-export.schema.json` with a 2020-12 validator (AGENTS.md names Ajv through `ajv/dist/2020`). Confirm the accept and reject results match `transcript-export.md:84–113`. Not executed. This is the only test of the machine-checkable rules.
