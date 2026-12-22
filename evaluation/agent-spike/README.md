# Agent spike — can the DeepSeek helper team improve Saurara transcripts? (Step 1, 21-22 Dec 2026)

Trial for the DeepSeek helper team that is part of the first release (`DECISIONS.md` §15,
plan `.agent/T60-ai-helper-plan.md`). **Laptop script only. Public data only. No app code.**
Its job is to tune the helpers' instructions on measured numbers before the server is built.
The script runs the helper team on Hausa and English rows. Runs so far (results and reading in
`STATE.md`):

- `correct-ha` (current prompts): the 26 fresh Hausa sentences with the correct Hausa text instead of
  the speech model's, to separate speech-model errors from translation errors. Input from
  `prepare_correct_hausa.py`, then `opus_mt_baseline.py`; run in three parts and joined, so the
  summary's `command` and `max_usd` are those of the rebuild. `correct-ha-reading.csv`: ratings, not blind.
- `fresh-old` / `fresh-new` (prompts `spike-2026-12-22a` / `spike-2026-12-22b`, the current ones):
  both versions on the same 52 fresh sentences, see "Old vs new prompts" below.
- `team-52` (prompts `spike-2026-12-21b`, script at commit `b50035f`): polisher for both languages
  and one retry after the checker.
- `team2-ha` + `team2-en` (prompts `spike-2026-12-22a`, script at commit `06a4489`): the order below. The
  prompts were revised after reading `team-52` on these same sentences, so any gain is measured on
  **tuning data** and needs a fresh sample to confirm it.

## Team order (current script)

```
speech-model text ─┬─ 1 clean-up       (punctuation, case, obvious slips; may not change names,
                   │                    numbers or unfamiliar words)
                   └─ 2 mistake finder (likely misheard words + suggested word)
                          │  (team leader joins them, routes by language)
          Hausa ──► 3 translator (clean text + mistake notes + phone's opus-mt draft) ─┐
        English ──► 4 polisher   (readable English, no meaning change) ────────────────┤
                                                                                       ▼
                    5 checker (also gets the flagged words; no retry)
                    → final English + warnings + every flagged word, for the user
```

The translator and polisher write doubtful words as `[unclear: best guess]`. For scoring, a marked
word counts as its guess, so chrF does not show whether a doubt was marked.

Speaker labels and training prep are product steps that this trial does not exercise: the clips
have one speaker and no names, so there is nothing to measure them against.

## Data (52 rows)

- **Hausa, 26 rows:** FLEURS `ha_ng` test (`google/fleurs`, CC-BY-4.0, read speech), as heard by
  the phone's speech model (Omnilingual CTC 300M int8). These are **all** the unique sentences
  that model has been scored on so far (the full run was stopped after 27 Hausa rows, `STATE.md`).
  They are the first rows in FLEURS file order, not a random sample.
- **English, 26 rows:** a seeded random sample (seed 20261221) of the 350 unique FLEURS `en_us`
  test sentences, as heard by **Whisper base** on the desktop. This is the only English speech-model
  output scored so far, and it is not the phone's packaged model.
- English reference for both: the human FLEURS `en_us` `raw_transcription` with the same id.
- Hausa draft translation: desktop `Helsinki-NLP/opus-mt-ha-en` (pinned revision, fp32, greedy)
  on the speech-model output — what the phone's translator produces, given to the translator as
  a hint.
- The test set stays held out: nothing here trains anything.

## Run

Three steps, three pinned environments (each step needs different libraries), all under the
gitignored `.local/` on D: (paths relative to the repo root):

```powershell
# 1. pick rows + English references (pinned eval venv: pandas, pyarrow)
& ".local\saurara-eval\venv\Scripts\python.exe" evaluation/agent-spike/prepare.py `
    --fleurs-dir ".local\saurara-eval\fleurs" --n-ha 30 --n-en 26
# 2. opus-mt draft translations for the Hausa rows (P3 export venv: torch, transformers)
& ".local\T57\venv\Scripts\python.exe" evaluation/agent-spike/opus_mt_baseline.py `
    --model-dir ".local\T57\model-src"
# 3. helper team + scoring (spike venv: requirements.txt in this folder)
$py = ".local\saurara-agent-spike\venv\Scripts\python.exe"
& $py evaluation/agent-spike/spike.py --self-test
& $py evaluation/agent-spike/spike.py --dry-run --run-name dry     # offline fake model, $0
# real run: DEEPSEEK_API_KEY must be in the environment (never commit it; never in a file)
# the two languages can run side by side; the caps add up
& $py evaluation/agent-spike/spike.py --run-name <new-name>-ha --language ha --max-usd <cap>
& $py evaluation/agent-spike/spike.py --run-name <new-name>-en --language en --max-usd <cap>
```

`--max-usd` is required for a real run. It is a **soft** cap: before each row the script checks
spend plus a reserve (the larger of 0.02 USD and the dearest row so far), so one unusually
expensive row can still go a little over; the client's automatic API retries are not in the
cost. A rerun with the same `--run-name` resumes and never pays twice for a row; it refuses to
resume a file from another script version, prompt version, or a dry run. A row where every call
failed is not recorded (a rerun tries it again), and three such rows in a row stop the run.
`--language ha|en|both` and `--limit N` (rows per language) run a subset.

Measured cost is in each `<run>-summary.json`.

### Old vs new prompts on fresh sentences (22 Dec 2026)

1. `prepare_fresh.py` (eval venv; command in its header) wrote `fresh-selection.csv`;
   `opus_mt_baseline.py --input ... --output ...` added the drafts.
   `instruction-selection.csv` holds 6 made-up transcripts that contain instructions.
2. New prompts: `spike.py --input <csv> --run-name ... --max-usd ...`. Old prompts:
   `run_old_prompts.py` with a worktree of commit `06a4489`.
3. To save time the Hausa rows ran as two halves per version, side by side. The per-row files were
   joined and the summaries rebuilt from them without new calls, so the `command` and `max_usd`
   in the `fresh-*` summaries are those of the rebuild, not the spend caps. The `fresh-old`
   summaries also carry the old script's fixed "TUNING SET" and row-selection limitations, which
   do not apply to these sentences.
4. `fresh-blind-reading.csv`: Claude's rating of each Hausa final.

## Outputs (`results/`)

- `selection.csv`, `selection-with-opus.csv` — inputs: public FLEURS text (`google/fleurs`,
  CC-BY-4.0, Conneau et al. 2022).
- `<run>-per-row.csv` — per sentence: texts at every stage, per-step scores, checker result
  and warnings, tokens, cost, latency per step, the served model id and prompt version.
- `<run>-summary.json` — numbers per language, the exact command, prices used and their source,
  limitations.
- `<run>-spot-check.csv` — 10 rows per language side by side, with blank columns for a
  Hausa–English reader to rate (chrF alone is not enough).

Dry-run outputs are not committed.

## What each number means

| Step | Measure | Good looks like |
|---|---|---|
| clean-up | speech-model WER vs the source-language reference, before/after; words changed | WER drops or stays; few words changed |
| mistake finder | precision/recall of flagged words vs words the speech model got wrong; how often the suggested word equals the reference word | precision well above "flag everything"; suggestions often right |
| English output | corpus chrF vs the human English at each stage (Hausa: draft → translator → final; English: speech model → clean-up → final) | Hausa final clearly above the draft; English final not below the speech-model text |
| checker and marks | rows with warnings, rows with `[unclear]` marks, rows with flagged words | warnings and marks land on wrong sentences and stay off right ones (needs reading, not a score) |
| speakers, training prep | **not measured** (single speaker, no names) | — |

The English speech-model text already scores high against the human sentence, so for English
the polisher has little room to raise chrF. Rewording can lower chrF without being wrong, so the
spot-check sheet decides.

Cost is computed from the token usage the API returns, including thinking tokens, and DeepSeek's
list price for `deepseek-flash` at **peak** (read 21 Dec 2026 from api-docs.deepseek.com;
off-peak is half), so it errs high. Latency is wall time from this PC on this network, not from a
phone in the field.

## Limits

Read speech, not interviews; one speaker per clip; English speech-model text is from Whisper
base, not the phone's model; small sample (26 per language), no significance claimed; chrF
against one reference undercounts good paraphrases; the mistake-finder ground truth is a
minimum-edit alignment, so some "errors" are spelling variants. The trial sends only public FLEURS
sentences to DeepSeek's servers.
