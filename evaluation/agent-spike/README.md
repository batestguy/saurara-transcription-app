# Agent spike — can DeepSeek helpers improve Saurara transcripts? (Step 1, 21 Dec 2026)

Trial for the DeepSeek helper team that is part of the first release (`DECISIONS.md` §15,
plan `.agent/T60-ai-helper-plan.md`). **Laptop script only. Public data only. No app code.**
Its job is to tune the helpers' instructions on measured numbers before the server is built.
Current script covers three helpers (tidy, fix English, flag mistakes) on Hausa only; the plan
extends it to the full team order (clean-up → mistake finder → translator → polisher → checker)
and adds 26 English sentences. **Not yet run against DeepSeek** (owner: hold until next session).

## Data

- 26 FLEURS Hausa test sentences (`google/fleurs` `ha_ng`, CC-BY-4.0, read speech). These are
  **all** the unique sentences the phone's speech model (Omnilingual CTC 300M int8) has been
  scored on so far — the full scoring run was stopped after 27 Hausa rows (`STATE.md`). They are
  the first rows in FLEURS file order, not a random sample.
- English reference: the human FLEURS `en_us` sentence with the same id.
- Baseline translation: desktop `Helsinki-NLP/opus-mt-ha-en` (pinned revision, fp32, greedy) run
  on the speech-model output — what the phone's translator is aiming for.
- The test set stays held out: nothing here trains anything.

## Run

Three steps, three pinned environments (each step needs different libraries):

```powershell
# 1. pick rows + English references (pinned eval venv: pandas, pyarrow)
& "$env:TEMP\opencode\saurara-eval\venv\Scripts\python.exe" evaluation/agent-spike/prepare.py `
    --fleurs-dir "$env:TEMP\opencode\saurara-eval\fleurs" --n 30
# 2. opus-mt draft translations (P3 export venv: torch, transformers, sentencepiece)
& "$env:TEMP\opencode\T57\venv\Scripts\python.exe" evaluation/agent-spike/opus_mt_baseline.py `
    --model-dir "$env:TEMP\opencode\T57\model-src"
# 3. helpers + scoring (spike venv: requirements.txt in this folder)
$py = "$env:TEMP\opencode\saurara-agent-spike\venv\Scripts\python.exe"
& $py evaluation/agent-spike/spike.py --self-test
& $py evaluation/agent-spike/spike.py --dry-run --run-name dry     # offline fake model, $0
$env:DEEPSEEK_API_KEY = "..."                                       # never commit; never in a file
& $py evaluation/agent-spike/spike.py --run-name flash-26 --max-usd <owner-approved cap>
```

`--max-usd` is required for a real run: the script stops before a row that could push spend
over the cap. A rerun with the same `--run-name` resumes and never pays twice for a row.

## Outputs (`results/`)

- `selection.csv`, `selection-with-opus.csv` — inputs (public FLEURS text).
- `<run>-per-row.csv` — per sentence: texts, per-helper scores, tokens, cost, latency, the
  served model id and prompt version.
- `<run>-summary.json` — corpus numbers, the exact command, prices used and their source,
  limitations.
- `<run>-spot-check.csv` — 10 rows side by side with blank columns for a Hausa–English
  reader to rate (chrF alone is not enough).

## What each number means

| Helper | Measure | Good looks like |
|---|---|---|
| tidy | words changed after removing case and punctuation; Hausa WER before/after | 0 words changed; WER unchanged |
| translate-fix | corpus chrF vs the human English, opus-mt draft vs DeepSeek fix; rows better/worse | fix clearly above draft, few rows worse, spot check agrees |
| flag-errors | precision and recall of flagged words vs words the speech model got wrong | precision well above "flag everything" |
| speakers | **not measured** — single-speaker read speech has no ground truth | — |

Cost is computed from the token usage the API returns and DeepSeek's list price for
`deepseek-flash` at **peak** (read 21 Dec 2026 from api-docs.deepseek.com; off-peak is half), so
it errs high. Latency is wall time from this PC on this network, not from a phone in the field.

## Limits

Read speech, not interviews; one speaker per clip; small sample, no significance claimed; chrF
against one reference undercounts good paraphrases; the flag ground truth is a minimum-edit
alignment, so some "errors" are spelling variants. The trial sends only public FLEURS sentences to
DeepSeek's servers.
