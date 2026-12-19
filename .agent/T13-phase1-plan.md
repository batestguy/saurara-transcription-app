# Phase 1 plan — Saurara model bake-off (T13)

Saved by the secretary from the planner's delivered text: the planner's file writes were refused in
its session, so the plan arrived inline and was written to disk verbatim. Plan text below is the
planner's.

## 1. Decision

Run the licence and test-data tracks first, in parallel; build one baseline evaluator before scoring breadth; measure the phone last, after the shortlist exists. Rejected: scoring all candidates in Colab first and checking licences/phone fit afterwards — the project licence gate requires a dated check *before* adding a component, and phone fit is a selection criterion, not a final measurement (`AGENTS.md:31-34`; `Saurara.txt:80`).

### Block ordering (brief §1)

**Hard blockers for the whole phase** (nothing downstream is valid without them):

- Licence gate per exact model card / dataset card / shipped licence file, dated before use — `LICENCE-AUDIT.md:13`.
- Test data legally accessible via its *current* route, with a manifest separating Hausa / English / mixed speech and holding mock interviews out of any training use (`Saurara.txt:83,90`; `DECISIONS.md:47-55`).
- One runnable end-to-end scoring path (local or Colab) — which one is an unverified hardware question, see below.
- $0/month constraint: no paid GPU/API without owner approval (`DECISIONS.md:77-85`).

**Parallel tracks:** licences for models (T14), datasets (T15), VAD (T19) and speaker labels (T20) are independent scout checks and can run together. Phone readiness (U6) and the Colab decision (U3) are user actions that can happen any time before the ticket that needs them. Functional VAD/speaker tests (T23/T24) depend only on their licence ticket, not on the full bake-off (T21), so they can overlap it.

**Does not block Phase 1 scoring:**

| Item | Blocks | Evidence |
|---|---|---|
| 4 GB Android phone | Only T22 (phone measurements) | Needed for speed/battery gates (`DECISIONS.md:69-75`) |
| Android emulator | Nothing in Phase 1; UI work Phase 3+ | `AGENTS.md:111-112` |
| Free Hugging Face account/org | Private storage + any gated downloads; public card checks can precede it | Setup unconfirmed, quota unverified (`DECISIONS.md:57-63`) |
| Common Voice via Mozilla Data Collective | Only samples sourced from Common Voice; FLEURS + mocks route may not need it — T15 records this decision | Moved Oct 2025, new account/terms (`Saurara.txt:84`) |
| Free Colab/GPU | T18, and T21 if the local PC proves insufficient | Free-CPU/GPU availability, memory, time limits: **unverified** in read files |
| Static host for Insights | Nothing in Phase 1; Phase 8 only | GitHub Pages vs Cloudflare Pages Free pending owner confirmation (`DECISIONS.md:37-45`) |

**Carried as unverified, with the named check in the ticket shown:** exact checkpoints/cards for every Whisper variant, Omnilingual, CLEAR w2v-BERT + its sherpa-onnx export path (T14); sherpa-onnx licence (T14); FLEURS English split licence, separate from Hausa (T15); Common Voice access route/terms (T15); existence, permission and hand-checked transcripts of the 5–10 mocks (T16/U2); Silero licence text vs CC BY-NC badge (T19/U5); pyannote + 3D-Speaker shipped `LICENSE` files (T20/U5); test-tool licences once tools are chosen (T17); phone measurement harness without scaffolding the Phase 3 app (T22); Hugging Face quota and host terms (U1/U8, deferred).

### User-side checklist (brief §3), in order

| # | Only the user can | Unblocks |
|---|---|---|
| U1 | Create the free Hugging Face account/org | T14 downloads, T21/T22 model files; quota stays unverified |
| U2 | Confirm/supply the 5–10 hand-checked mock interviews (outside the repo; permission per set; Hausa/English/mixed condition per file) — or confirm none exist | T16, T21 real-world evidence, T23, T24 |
| U3 | Decide the compute route: confirm free Colab account, and accept that GPU availability/memory/time are unverified; no paid service without explicit approval | T17 (if local route chosen), T18 |
| U4 | Create a Mozilla Data Collective account and accept its terms — only if T15 selects Common Voice for Phase 1 samples | T15 verification, T17/T18 downloads |
| U5 | Supply licence text/scans: Silero VAD shipped licence, pyannote/3D-Speaker shipped `LICENSE` files, any model whose shipped licence is unresolved | T19, T20, T14 |
| U6 | Put the real 4 GB phone in developer mode and make it available (charged, cable) | T22 |
| U7 | Install Android Studio emulator — deferrable; not a Phase 1 blocker | Phase 3 UI work only |
| U8 | Choose the static Insights host (GitHub Pages or Cloudflare Pages Free) — deferrable; not a Phase 1 blocker | Phase 8 only |

## 2. Steps — ticket table (brief §2)

Paths under `evaluation/` are proposed defaults (the spec names deliverables, not paths); the parent confirms location at dispatch. T17/T18/T22 must record their exact run commands in their reports — no commands exist yet and none are invented here (`AGENTS.md:14-15`).

| ID | One question | Single deliverable | Advances | Requests cap; steps (unit) | Agent — why | Prerequisites (supplier) |
|---|---|---|---|---|---|---|
| T14 | Which exact model cards/checkpoints pass the licence gate for Phase 1 scoring, including the sherpa-onnx package used to run them? | `.agent/T14-model-licence-notes.md` (dated, per exact card) | Licence audit update | ≤12 HTTP requests to huggingface.co + publisher pages linked from the cards; ~15 source reads | `scout` — external fact-checking against dated sources, no code | U1 for downloads (User); none for card reads |
| T15 | Which dataset access routes and licences are approved for Phase 1 test splits, and is Common Voice needed? | `.agent/T15-dataset-access-notes.md` | Licence audit update; Colab access route | ≤10 requests to Mozilla Data Collective + FLEURS host; ~12 source reads | `scout` — terms/access verification, as T14 | U4 only if CV route selected (User) |
| T16 | What manifest fields and split rules score Hausa, English and mixed speech separately, with mocks held out and no personal data in the repo? | `evaluation/test-manifest.csv` (proposed) | Evaluation script input | 0 network; ~10 file inventories | `data-explorer` — inventories sets, checks conditions/leakage, profiles data | T15 (prior); U2 mocks or confirmation none exist (User) |
| T17 | Can a script score one licence-cleared baseline end to end, reporting WER/CER per file and overall by condition, and retaining word-confidence outputs or an explicit unavailable flag? | `evaluation/evaluate.py` (proposed) | Evaluation script deliverable | ≤4 downloads from huggingface.co; ~18 evaluation runs | `ml-builder` — scoring/metric code, not generic build work | T14 baseline passed, T15 access works, T16 (prior); U3 compute decision (User); any new test tool licence-checked first |
| T18 | Does a Colab notebook reproduce the T17 baseline through the approved current access routes? | `evaluation/colab-baseline.ipynb` (proposed) | Colab notebook deliverable | ≤6 downloads (hosts per T15); ≤3 Colab runs; ~12 notebook runs | `ml-builder` — notebook/GPU reproducibility of a model run | T17 works (prior); U3 (User) |
| T19 | Does Silero VAD's shipped licence text permit Phase 1 use, resolving MIT docs vs the CC BY-NC badge? | `.agent/T19-vad-licence-note.md` (dated) | Licence audit update; VAD naming in report | ≤3 requests to Silero publisher repo/docs; ~4 source reads | `scout` — documentary conflict resolution | U5 licence scan if public text insufficient (User) |
| T20 | Do the shipped licence files for pyannote segmentation int8 + a 3D-Speaker embedding permit use, or is editor-assigned labelling the required fallback? | `.agent/T20-speaker-licence-notes.md` (dated) | Licence audit update; speaker approach in report | ≤8 requests to publisher repos; ~10 source reads | `scout` — shipped-licence verification; RevAI already refused, no check needed | U5 shipped `LICENSE` files if not public (User) |
| T21 | What are WER/CER per file and overall, by Hausa/English/mixed speech, for at least four licence-cleared candidates? | `evaluation/results-by-condition.csv` (proposed) | Results for ≥4 candidates | ≤8 downloads from huggingface.co (reuse T17/T18 files first); ~12 model×condition runs | `ml-builder` — multi-model scoring experiments | T14 all candidates, T17+T18 (prior). Whisper base/small, Omnilingual, CLEAR if export passes; else large-v3 accuracy-only as 4th, recorded as teacher-only. Gemma excluded from phone (no sherpa-onnx path) |
| T22 | What are processing time, peak memory, battery use and model size for a 30-minute file on the 4 GB phone, per phone-loadable candidate? | `evaluation/phone-measurements.csv` (proposed) | Phone measurements in results | ≤4 downloads (reuse T21 files = 0 if cached); ~8 device runs | `builder` — Android device/native runtime measurement, not model training | T21 shortlist (prior); U6 phone in developer mode (User). First step confirms a standalone sherpa-onnx sample/harness path; if it needs the Phase 3 app scaffold, stop and report |
| T23 | Does licence-cleared Silero VAD at 16 kHz segment mock audio without cutting words? | `.agent/T23-vad-test-results.md` | VAD decision in bake-off report | 0 network; ~6 audio runs | `ml-builder` — audio segmentation evaluation | T19 cleared, T16 mocks (prior/User) |
| T24 | Does the licence-cleared speaker-label candidate beat editor-assigned labels on the mocks? | `.agent/T24-speaker-test-results.md` | Speaker-label approach + fallback in report | ≤4 candidate-bundle downloads; ~8 labelling runs | `ml-builder` — labelling quality evaluation vs fallback baseline | T20 cleared, T16 mocks (prior/User) |
| T25 | What default word-confidence threshold, and what editor/export fallback when a CTC model returns no word confidence? | `.agent/T25-confidence-decision.md` | Confidence handling in bake-off report | 0 network; ~10 analysis runs over T21 outputs | `ml-builder` — calibration analysis; CTC rows use the "confidence unavailable" flag, never a fabricated score (`DECISIONS.md:29`) | T21 outputs with confidence/empty flags retained (prior) |
| T26 | What does the evidence name as starting model, speaker-label approach, VAD, default threshold and confidence fallback? | `evaluation/bake-off-report.md` (proposed) | Bake-off report deliverable | 0 network; ~12 source-file reads | `writer` — synthesis of existing artifacts only; invents no numbers | T21–T25 + T14/T15/T19/T20 notes (prior) |
| T27 | Are the dated licence rows for every Phase 1 model, dataset, VAD and speaker component — including the CLEAR share-alike note — consolidated in the audit? | `LICENCE-AUDIT.md` (Phase 1 rows only) | Licence audit update deliverable | 0 network; ~10 file reads/edits | `writer` — consolidation of scout-dated findings into the audit document | T14, T15, T19, T20 (prior) |

## 3. Acceptance criteria — Phase 1 "done when" test (brief §4)

A checker who trusts no summary runs these; every command below is either recorded verbatim in the ticket report that produced the artifact, or is a read-only inspection:

1. **Results table:** `evaluation/results-by-condition.csv` has ≥4 models × 3 conditions (Hausa, English, mixed speech) with numeric WER and CER per file and overall; blank cells are flagged, never read as zero. Re-running the exact command recorded in T17's report exits 0 and regenerates the T21 rows for the baseline within recorded rounding; the T18 notebook rerun in Colab reproduces the same baseline scores.
2. **Phone measurements:** `evaluation/phone-measurements.csv` records, per phone-loadable candidate, the 30-minute file's processing time, peak memory, battery use and model size, plus phone model and RAM; large-v3 (if used) is marked teacher-only with the reason.
3. **Bake-off report:** text searches find each required item in `bake-off-report.md` — starting model; speaker-label approach including editor fallback; VAD; default confidence threshold; behaviour when word confidence is unavailable; limitations (mock count, unavailable confidence, teacher-only/excluded models).
4. **Licence audit:** every model/dataset used has a row dated at check time with its exact card named; the CLEAR share-alike note is present; Silero's conflict is resolved against licence text or VAD is recorded unused; the RevAI refused row is unchanged.
5. **Data discipline:** the manifest shows mocks held out from any training use; `git ls-files` lists no audio files and no model weights; conditions in the manifest match the three spec names exactly (Hausa, English, mixed speech).
6. **Stop rule:** if any check fails, Phase 1 is not "done" — the failed check, its output, and the ticket that owns the fix are reported before any Phase 2 ticket starts (`Saurara.txt:54`).

## 4. Risks

1. **Mock interviews absent, unpermissioned, or not hand-checked — FATAL.** They are the main real-world evidence (`Saurara.txt:83`); without them the done-when test cannot be met honestly. Mitigation is U2 before T16, and a stop/report if none exist.
2. **Licence refusals shrink the candidate set below four scored models, or below any phone-loadable model — FATAL to the bake-off conclusion.** Silero text could confirm CC BY-NC; pyannote/3D-Speaker shipped licences are unchecked; CLEAR needs a pinned checkpoint plus a sherpa-onnx export path that is unverified. Fallbacks (editor labels, large-v3 as accuracy-only 4th) keep the report writable but change what it can claim; the project rule wins over convenience (`AGENTS.md:31-34`).
3. **Free compute or the phone harness is insufficient — blocks T18/T22, not fatal to planning.** Free Colab GPU/memory/time are unverified, and phone measurement may tempt scaffolding the Phase 3 app early, which the one-phase-at-a-time rule forbids. T22's first step is a stop/report gate; any paid option needs explicit owner approval.

## 5. Out of scope (brief §5) — builder must not touch

- Phase 2 fine-tuning and training-data approval (Common Voice training use, NaijaS2ST, HanwaTTS-v2, TWB Voice, CLEAR training data licences — all deferred, listed in the audit as `to check` for Phase 2).
- Any app scaffold: Capacitor project, Android plugin, foreground service, editor UI (Phase 3+); emulator and static-host setup beyond U7/U8 deferral notes.
- Opus-MT translation/runner (Phase 5 blocker, explicitly later), Insights hosting/build (Phase 8), ODK (Phase 9).
- Gemma 4 E2B as a phone candidate; RevAI reverb in any form; large-v3 on the phone.
- First-release exclusions: read-back to speaker, Hausa TTS, DeepSeek layer, training uploads, upload consent, redaction, relay (`Saurara.txt:19,367`).
- Committing audio, model weights, real transcripts with personal data, tokens or keystores; inferring missing language tags or speaker roles instead of flagging them.
