# Agent spike — can the DeepSeek helper team improve Saurara transcripts? (Step 1, 21 Dec 2026)

Trial for the DeepSeek helper team that is part of the first release (`DECISIONS.md` §15,
plan `.agent/T60-ai-helper-plan.md`). **Laptop script only. Public data only. No app code.**
Its job is to tune the helpers' instructions on measured numbers before the server is built.
The script runs the **product team order** on Hausa and English rows. **Not yet run against
DeepSeek**: the real run waits for the owner's go (cap 0.50 USD).

## Team order (as in the product)

```
speech-model text ─┬─ 1 clean-up       (punctuation, case, obvious slips; stays in its language)
                   └─ 2 mistake finder (likely misheard words + suggested word)
                          │  (team leader joins them, routes by language)
          Hausa ──► 3 translator (clean text + mistake notes + phone's opus-mt draft) ─┐
        English ───────────────────────────────────────────────────────────────────────┤
                                                                                       ▼
                    4 polisher (readable English, no meaning change) ──► 5 checker
                    checker not ok → ONE retry through translator/polisher with its notes;
                    whatever it still finds is shown to the user as warnings
```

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
& $py evaluation/agent-spike/spike.py --run-name team-52 --max-usd 0.50
```

`--max-usd` is required for a real run. It is a **soft** cap: before each row the script checks
spend plus a reserve (the larger of 0.02 USD and the dearest row so far), so one unusually
expensive row can still go a little over; the client's automatic API retries are not in the
cost. A rerun with the same `--run-name` resumes and never pays twice for a row; it refuses to
resume a file from another script version, prompt version, or a dry run. A row where every call
failed is not recorded (a rerun tries it again), and three such rows in a row stop the run.
`--language ha|en|both` and `--limit N` (rows per language) run a subset.

Expected cost of the real 52-row run, from the dry run's prompt sizes (about 300 calls,
about 47,000 prompt tokens) at peak price: about 0.07 USD if each answer is about 150 tokens,
and about 0.37 USD if DeepSeek's thinking adds about 1,000 output tokens per call. This is an
estimate, not a measurement.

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
| checker | rows flagged first time, rows retried, rows still with warnings, retry chrF up/down | few warnings left; retries help more than they hurt |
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
