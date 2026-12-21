# T60 — Saurara with the DeepSeek helper team built in (plan of record, 21 Dec 2026)

Supersedes the 21 Dec morning draft ("AI helper agents (LangGraph + DeepSeek) in Saurara") in which
the helpers were an optional, later, suggestion-only add-on. Decision record: `DECISIONS.md` §15.

## What the product is (owner, 21 Dec 2026)

A transcription app sold to NGOs. The user records a session in the app or uploads a recording,
picks the language it was spoken in (**English** or **Hausa**) before transcribing, and taps
**Transcribe**. The screen then shows:

- **Original copy** — what the speech model heard, locked.
- **Final copy, in English** — produced by the DeepSeek helper team before the user sees it;
  editable. Hausa is translated; English is cleaned and polished.

The user then (1) **downloads the final copy as a `.txt` file** — the main deliverable — and
(2) optionally, with NGO consent, **helps future training by uploading the recording plus the
corrected text**.

The multi-agent helper team is part of what is sold, not a later extra. Offline operation is no
longer a selling point; quality of the delivered English is. The speech and translation models are
still packaged in the app (the phone makes the original copy). The prototype shows how the product
behaves; a local LLM can replace DeepSeek later for any NGO that asks, without changing the app.

## Architecture

```
 PHONE APP
   [Record] or [Upload file] → pick language [English] [Hausa] → [Transcribe]
   speech model on the phone (Omnilingual CTC 300M, packaged) → ORIGINAL COPY (locked)
        │  transcript text only; header fields (names, place, interviewer) left out
        ▼
 HELPER SERVER (owner-run; holds the DeepSeek key; spending cap; never logs transcript text)
   LangGraph graph, team leader runs the order:
     1. Clean-up         sentences, punctuation, obvious slips
     2. Mistake finder   marks words the speech model likely misheard; suggests the right word
     3. Speaker labels   suggests interviewer / respondent turns — marked as suggestions
     4. Translator       Hausa → English (phone's opus-mt draft given as a hint); English skips
     5. Polisher         makes the English read well without changing meaning
     6. Checker          compares final English with the original: added or lost meaning?
                         one retry through 4–5, then whatever remains is flagged to the user
   every step calls DeepSeek (deepseek-flash) through its OpenAI-format API
        ▼
 PHONE APP
   ORIGINAL COPY above, FINAL COPY (English, polished, editable) below
   every helper change is marked and explained; Accept / Reject / Undo; checker warnings on top
   1. [Download .txt]
   2. [Help future training] (optional; NGO consent per recording)
        ▼
 HELPER SERVER
   7. Training prep      checks consent; finds names / phone numbers / places in the text to
                         remove; packages recording + corrected text
        ▼
   owner's training store
```

Why this shape:
- **Speech to text stays on the phone.** DeepSeek takes text, not speech (no speech input found);
  the phone already does this step and the audio is not sent anywhere by default.
- **The key lives on the server, never in the app** — a key in an app can be extracted.
- **Helpers run automatically on every transcript** before the user sees it.
- **Every helper change is recorded as machine-made** in the edit log (`source: ai`), with the
  helper model id and prompt version, so the export says what a person checked and what the
  machine did. Speaker labels from step 3 stay marked as suggestions until a person accepts them
  ("degrade, don't guess").
- **No signal:** the phone still makes the original copy and queues it for the helpers.

## What changes in the rules (recorded in DECISIONS §15)

- DeepSeek layer and the owner-run server (the former "relay") are **in** the first release.
- Redaction is in, as the training-prep helper's name-removal step before a training upload.
- Cost: metered DeepSeek use is approved by the owner under a spending cap set on the server.
- Consent screen (Hausa + English) states plainly that transcript text is sent to DeepSeek's
  servers for processing; training upload remains a separate, per-recording NGO consent.
- No separate legal review is part of the prototype (owner decision).
- Unchanged: no secrets in the app, no telemetry, transcript text never logged, licence gate,
  nothing personal committed, Insights stays static/offline/no-AI, contract versioning.

## Build order

1. **Trial on public sentences** (owner-approved cap 0.50 USD). Extend `evaluation/agent-spike/`
   to the full team order (clean-up → mistake finder → translator → polisher → checker) on 26
   FLEURS Hausa sentences, and add 26 FLEURS English sentences (Whisper-base output, the only
   English speech-model output scored so far) to test the English path. Speaker labels cannot be
   measured on single-speaker read speech. Output: per-row CSV, summary JSON with cost/latency,
   10-row spot-check sheet. Used to tune prompts, not as a go/no-go gate.
2. **Documents and contract.** Done 21 Dec for scope/decisions; next the contract minor bump
   (1.0 → 1.1, both `shared/` schemas + prose): `source: human | ai` on edit entries, helper model
   id + prompt version, `finalEnglish` text, `machineAssistUsed`, checker warnings; `.txt` export
   documented. Validate with the 2020-12 validator; a 1.0 sample must still validate.
3. **Helper server.** LangGraph (Python) graph with nodes 1–7, DeepSeek client, spending cap,
   rate limit, no text logging, LangSmith tracing forced off. Host: pick a free or cheap option
   and check its terms (not yet chosen or verified). `meteorjson` (MPL-2.0 transitive) resolved
   before deploy.
4. **App screens** (Capacitor, `app/www/`): record/upload → language → transcribe → send to
   server → two copies with marked changes → download `.txt` → help training (consent).
5. **End-to-end test** on the emulator, then the owner's phone: accept/reject writes `source: ai`
   edit-log entries; no signal queues and still shows the original copy.

## Verification

- Trial: script runs on all 52 rows within the cap; numbers traced to the CSV and the command;
  `git status` shows no key, audio or weights.
- Contract: both schemas pass `Draft202012Validator.check_schema`; 1.0 and 1.1 samples validate.
- Server: unit-level run against the fake model, then one real call; logs contain no transcript
  text.
- App: emulator run of the whole loop; `.txt` downloaded matches the final copy.

## Not claimed

Hausa quality of DeepSeek is unmeasured until the trial runs. English speech-to-text on the phone's
packaged model is unmeasured. Server host and its free-tier limits are unverified.
