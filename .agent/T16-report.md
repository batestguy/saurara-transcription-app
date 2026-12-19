# T16 report

## Changed
- evaluation/test-manifest.csv:1 header (11 columns: dataset_id, configuration, split_name, language_condition, condition_status, row_or_file_pointer, licence, date_checked, use_in_phase1, split_rule, notes)
- evaluation/test-manifest.csv:2 google/fleurs ha_ng test, Hausa, included_phase1_test, CC-BY-4.0
- evaluation/test-manifest.csv:3 google/fleurs en_us test, English, included_phase1_test, CC-BY-4.0
- evaluation/test-manifest.csv:4 McGill-NLP/NaijaS2ST default/hausa, Hausa, excluded_from_phase1_scoring_unresolved, CC-BY-4.0 per T15 card text
- evaluation/test-manifest.csv:5 gap row: language_condition = no data - mixed speech, no_data_not_measured
- evaluation/test-manifest.csv:6 gap row: no mock interviews exist yet; absence stated as limitation of every Phase 1 score
- .agent/T16-report.md:1 this report; .agent/T16-progress.md:1 progress log. No other files written. No audio downloaded or added.

Grain: one row per dataset split, not per utterance. Reason: a per-utterance list cannot be obtained without downloading audio/parquet, which the brief forbids; per-split pointers allow re-fetch via the parquet API.

## Verified
- Interpreter: C:\Python314\python.exe, Python 3.14.4, from python -c import sys (executable and version printed).
- HF requests used: 4 of 10 allowed, all huggingface.co, metadata JSON only, no audio.
  1. https://huggingface.co/api/datasets/google/fleurs/parquet -> configs include ha_ng and en_us, each with test/train/validation.
  2. https://huggingface.co/api/datasets/McGill-NLP/NaijaS2ST/parquet -> config default only, splits english/hausa/igbo/pidgin/yoruba; no test split.
  3. https://huggingface.co/api/datasets/google/fleurs -> private false, gated false, cardData license cc-by-4.0.
  4. https://huggingface.co/api/datasets/McGill-NLP/NaijaS2ST -> private false, gated false, cardData license None (licence rests on card text in T15 notes).
- CSV parse: python csv.DictReader over evaluation/test-manifest.csv. Real output: rows 5; conditions Hausa 2, English 1, no data - mixed speech 1, no data - mock interviews 1; use included_phase1_test 2, excluded_from_phase1_scoring_unresolved 1, gap_not_measured 2; assertions passed.
- git status --short showed only pre-existing untracked .agent/, DECISIONS.md, LICENCE-AUDIT.md, README.md, shared/ plus new evaluation/; a filename filter for audio extensions matched nothing.
- Leakage scan: FLEURS test splits are official held-out splits (train/validation excluded, split_rule says never train on test). NaijaS2ST hausa is excluded because scoring the whole split as test while later training on it (Phase 2 planned use, LICENCE-AUDIT.md:52) would contaminate both. Mock holdout reserved, never training. Manifest holds pointers only: no audio, transcript text, personal names, ID-like or post-outcome columns.

## Deviations
- NaijaS2ST Hausa recorded but excluded from Phase 1 scoring: no usable separate test split verified (API shows only language-named splits), per verify-do-not-assume.
- Extra gap label no data - mock interviews (line 6) so the missing mock source is a countable row; mixed speech uses exact wording no data - mixed speech (line 5).
- Per-split grain instead of per-utterance (see Changed).

## Unproven
- Per-utterance counts for FLEURS test splits not obtained (needs parquet/audio download); T15 total-config counts are not test-split counts and are not claimed here.
- Speaker disjointness between FLEURS train/validation/test not verified.
- Feasibility of a held-out NaijaS2ST carve, and its licence beyond T15 card text, unproven (API has no licence tag).
- Real-world mock and mixed-speech performance entirely unmeasured; no Phase 1 score evidences either.

## Must-fix before modelling
1. Score only evaluation/test-manifest.csv:2-3 as Phase 1 test; treat lines 5-6 as not measured, never zero/pass.
2. Define a held-out carve before any NaijaS2ST inclusion; never test and train on same items.
3. Expand to per-utterance rows at download time in the evaluation ticket, preserving separation.
