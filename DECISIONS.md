# Saurara — decisions

Date: 17 December 2026
Updated: 19 December 2026 (after the independent review and contract fix pass).

This document records the Phase 0 decisions. Items that need confirmation or further checking are marked below.

## 1. The shared contract is the only link

**Decision:** `app/` writes the transcript-export and edit-log formats in `shared/`; `insights/` reads them. These contracts are the only link between the products. A change to either contract must update both sides together.

**Why:** The transcript-export format defines the data Saurara writes and Insights reads. The edit log has one shape, whether it is included in a transcript export or saved on its own.

**Status:** decided.

**Sources:** `Saurara.txt` (“Shared contract”); `shared/transcript-export.md` (“Transcript export contract”, “Validation and privacy”); `shared/edit-log.md` (“Edit-log contract”).

## 2. One repository, documents first

**Decision:** The planned repository shape is one public repository with `app/`, `insights/`, and `shared/`. Phase 0 is documents only; no application code is added yet. Keep one instruction file, `AGENTS.md`, and one project state file; do not make parallel copies.

**Why:** The spec keeps the products separate and links them only through the shared contract. Phase 0 establishes the documents before implementation.

**Status:** decided for repository shape and Phase 0 scope. The required single state file has no chosen filename in the current project instructions; its name is pending owner confirmation.

**Sources:** `Saurara.txt` (“Products and scope”, “Phase 0”, “How to use this spec”); `AGENTS.md` (“Read first”).

## 3. Version and missing-data rules

**Decision:** Reject an export with an unknown major contract version; accept an unfamiliar minor version with a warning. Every transcript must record the exact speech-model version that produced it. Show missing language tags or speaker roles as limitations; never infer them. If word- or turn-level confidence is unavailable, state that it is unavailable and keep its reason; do not replace it with a made-up score. A missing embedded edit log makes the export invalid: show a validation error, calculate no edit metrics, and do not substitute an empty log.

**Why:** These rules protect compatibility and keep the brief from treating missing information as known.

**Status:** decided.

**Sources:** `Saurara.txt` (“Shared contract”, “Cross-cutting rules”); `shared/transcript-export.md` (“Versioning”, “Speakers”, “Turns and words”, “Confidence and export settings”); `shared/edit-log.md` (“Versioning”).

## 4. Insights hosting and offline delivery

**Decision:** Use free static hosting for the installable Insights app, with GitHub Pages or Cloudflare Pages Free as the options. Provide two modes: a self-contained HTML file that opens from `file://`, and an installable app served over HTTPS or localhost. Insights must have no application server, database, runtime network calls, or telemetry. Keep Insights descriptive. Warn on small samples; do not imply qualitative coding or statistical significance. Network-dependent work must fail gracefully and queue or retry.

**Why:** A browser service worker, which supports the installable offline app, cannot register from `file://`. The single-file report and hosted app therefore need separate delivery modes.

**Status:** decided for the free static-hosting plan and two modes; free-tier terms unverified; pending owner confirmation for the host choice.

**Sources:** `Saurara.txt` (“Target architecture”, “Cross-cutting rules”, Phase 8); `AGENTS.md` (“PWA vs file:// conflict”, “Privacy/offline invariants”, “Degrade, don't guess”).

## 5. Test-data policy

**Decision:** Keep training data and test data in separate directories. Never train on a test file. Hand-checked mock interviews are the held-out real-world test set. The public repository must contain no audio, real transcripts with personal data, model weights, tokens or API keys, keystores, or personal names in committed transcripts. Fixtures must be synthetic or consented mock data.

**Why:** Separating the test set protects the evaluation from training contamination. Keeping private material out of the public repository protects participants.

**Status:** decided.

**Sources:** `Saurara.txt` (Phases 1–2, “Cross-cutting rules”); `AGENTS.md` (“Public repo, never commit”, “Data discipline”).

**Decision:** On 19 December 2026, the owner chose to proceed with Phase 1 scoring on read-speech test sets only: FLEURS Hausa (`ha_ng`, `test`) and FLEURS English (`en_us`, `test`). The 5–10 hand-checked mock interviews do not exist yet. They remain the reserved real-world holdout when they exist and must never be used for training. NaijaS2ST Hausa is excluded until a held-out split is defined. Common Voice remains unresolved pending its registered-account route.

**Why:** The selected FLEURS test sets contain read speech only. There is no mixed-speech test data, so that condition is recorded as not measured.

**Status:** This is a limitation of every Phase 1 result. Every Phase 1 score is read-speech only and is not real-world interview evidence.

**Sources:** Owner decision (19 December 2026); `evaluation/test-manifest.csv` (FLEURS, NaijaS2ST, mixed-speech and mock-interview rows); `.agent/T13-phase1-plan.md` (“U2”, “Risks”).

## 6. Private model storage

**Decision:** The plan is to use a free Hugging Face account or organisation for private model storage. Account setup has not been confirmed. The free quota is unverified; no quota amount is claimed.

**Why:** Phase 0 names private model storage as a deliverable, but the available free quota has not been established.

**Status:** pending owner confirmation for account or organisation setup; unverified for the free quota.

**Sources:** `Saurara.txt` (Phase 0); `AGENTS.md` (“Working environment”).

## 7. Device matrix

**Decision:** The test plan calls for a real Android phone with 4 GB of memory, in developer mode, for speed, battery, and foreground-service tests, plus a free emulator for user-interface work. Neither device setup has been confirmed.

**Why:** The real phone is needed for on-device performance and service checks; the emulator is for user-interface work.

**Status:** pending owner confirmation.

**Status update (19 December 2026):** The owner reports that the phone is set to developer mode; this has not been independently checked. The emulator setup is only partly in place: Android Studio 2026.2.3.7 was unpacked from a zip without running an installer, and the SDK command-line tools, platform tools, and emulator package are present. The Android 37.2 Google APIs x86_64 system image was not downloaded; the download was cancelled at the owner's request. No virtual device has been created, the acceleration check has not been run, and the emulator has not booted. Whether Windows Hypervisor Platform is enabled remains unverified. The Phase 0 “emulator ready” item is not yet met. See `.agent/T29-report.md` for resume steps.

**Sources:** `Saurara.txt` (Phase 0); `AGENTS.md` (“Working environment”).

## 8. Cost

**Decision:** Owner requirement: keep the target at $0/month. Do not add a paid dependency or metered API without explicit owner approval.

**Why:** This keeps the project within the owner’s cost requirement. For ODK Central, Phase 9 says, “Do not assume a paid tier without approval”.

**Status:** decided; amended 21 December 2026 — metered DeepSeek use approved under a server spending cap, see section 15.

**Sources:** Owner requirement (zero monthly cost; no paid dependency or metered API without explicit approval); `Saurara.txt` (Phase 9: “Do not assume a paid tier without approval”).

## 9. First-release exclusions

**Decision:** Exclude read-back to the speaker, Hausa text-to-speech, the DeepSeek layer, redaction, and relay from the first release. Keep a minimal consent screen for each recording in Hausa and English. The first-release workflow includes an NGO-consented link to a free online upload service run by the owner, for the voice recording and corrected transcript to be used in future training. The service, not Saurara, handles uploads; do not activate the upload path until its safeguards are designed and reviewed.

Amended 20 December 2026 — see section 13. Amended 21 December 2026 — the DeepSeek layer, the owner-run server (relay) and name removal before training upload are now in the first release; see section 15.

**Why:** The remaining exclusions set the first-release boundaries. The owner has separately put the consent-gated retraining contribution in scope, subject to the safeguards in section 13.

**Status:** The exclusions and contribution direction are decided; the upload safeguards remain open.

**Sources:** `Saurara.txt` (“Products and scope”, “Target architecture”, “Phase 11”, “Cross-cutting rules”); `AGENTS.md` (“Out of scope for the first release”); owner instruction (20 December 2026, section 13 below).

## 10. Open risks carried into later phases

**Decision:** Carry these items forward and do not treat them as resolved:

- **Common Voice (Phases 1–2):** It moved to Mozilla Data Collective in October 2025. Confirm the current access route and terms; do not assume the former Hugging Face path works.
- **Silero VAD (Phase 1):** The licence audit records the source licence as MIT based on the licence text. Confirm that MIT covers the model weights and exact bundled files before use.
- **Opus-MT Hausa-to-English (Phase 5):** The model exists, but no ready Android runner has been verified. De-risk this early in Phase 5.
- **Android swipe-away and restart (Phase 3):** Behaviour remains unverified.
- **ODK Central (Phase 9):** A free tier and a submission-comment endpoint remain unverified.

**Why:** These items affect access, licensing, or later product behaviour and need checking before the project relies on them.

**Status:** decided to carry them forward; the listed access, licence, and behaviour details remain unverified or need checking.

**Sources:** `AGENTS.md` (“Verified facts to build on”); `LICENCE-AUDIT.md` (dated licence checks).

## 11. Contract details settled 19 December 2026

**Decision:** The version 1.0 contracts now specify:

- The transcript project's `place`, `interviewer`, and `interviewDate` fields are optional and may be strings or `null`. Root-level `consentRecorded` is required. `languageSetting` is a closed set: `ha`, `en`, `both`, or `null`.
- A turn's optional `language` tag is a closed set: `ha`, `en`, or `mixed`.
- `wordCount` counts non-empty whitespace-separated pieces in turn text; `alignedWordCount` counts word records. Per-100-word rates, language shares, and edit density use `wordCount`; the word-level confidence rate uses `alignedWordCount`. A turn-confidence proxy uses whitespace-counted words and must be labelled as an approximation.
- Edit types include `note` and `header_edit`. Adding an edit type requires a minor-version bump to both contracts.
- A transcript export without `editLog` is invalid. Insights shows a validation error, computes no edit metrics, and does not substitute an empty log. For an unknown edit type from a later minor version, a reader warns and excludes that edit's contribution to edit metrics rather than rejecting the whole log solely for that type.
- Readers must check that edit-log references exist in the stated revision; merge turns are adjacent; a split lists one source turn and its `affectedTurnIndices` equals `[turnIndex]`; revisions form a complete chain; affected-turn indices are ordered; and a merge uses its first affected turn as `turnIndex`. A failure invalidates the log; Insights shows a validation error and computes no edit metrics. Readers must also check transcript indices, unique speaker IDs and references, turn time ordering, and recomputed totals.
- Phase 6 must compare the embedded and standalone `editRecord` definitions for equality and assert JSON Schema `date` and `date-time` formats.

**Status:** The contract details are decided; the equality and format checks remain for Phase 6.

**Sources:** `shared/transcript-export.md` (“Project header”, “Turns and words”, “Confidence and export settings”, “Totals”, “Embedded edit log”, “Validation and privacy”); `shared/edit-log.md` (“Versioning”, “Log fields”, “Closed list of edit types”, “Degradation and reader checks”).

## 12. Phase 1 compute route chosen 19 December 2026

**Decision:** For Phase 1 baseline scoring, the owner chose the free Colab account route instead of scoring on the owner's PC.

**Why:** The owner's PC has no dedicated graphics card (integrated Intel UHD Graphics 620 only, 8 logical cores, 16 GB of memory), so scoring there would be CPU-only.

**Status:** The route is an owner choice; creation of the Colab account is not yet confirmed. Free Colab GPU availability, memory, and time limits remain unverified. No paid service is authorized without explicit owner approval. This choice unblocks T18, the Colab notebook. T17 stays as built and notebook-friendly; its smoke test remains in progress, and no baseline score is reported.

**Sources:** Owner choice stated in the 19 December 2026 working session; secretary's machine probe (19 December 2026); `.agent/T13-phase1-plan.md` (U3, T18, free-tier limits); `.agent/T17-report.md` (script status and no baseline score); `evaluation/requirements.txt` (Colab dependency note); section 8 above (cost rule).

**20 December 2026 addendum:** The status above reflects the position on 19 December. On 20 December, at the owner's direction, the full-test baseline was run on the owner's PC from local FLEURS shards and completed in one uninterrupted CPU-only pass with 6 threads (08:27:04–10:30:43, about 2 hours 4 minutes). The Colab notebook remains unbuilt, and the Colab account remains unconfirmed. This updates the earlier no-baseline status but does not erase the 19 December Colab choice (`.agent/T42-report.md:5,17`).

## 13. Consent-gated retraining contribution decided 20 December 2026

**Decision:** On 20 December 2026, the owner decided that Saurara's workflow includes a consent-gated retraining contribution. After transcription, correction, and export, Saurara links by hyperlink to a free online service run by the owner. Only with NGO consent may that service receive the voice recording and corrected transcript for future training. The service, not Saurara, handles uploads; the app must not store service secrets.

**Why:** The contribution path makes corrected material available for future model training while keeping upload handling on the owner's service, not in Saurara.

**Status:** Decided (direction); safeguards open. The service setup, consent recording and separate model-improvement consent, storage location (including NDPA Part VIII review if outside Nigeria), redaction, audio silencing, NGO admin approval, withdrawal and deletion, service-side credential handling, and legal review are not yet designed or verified. These requirements must be designed and reviewed before the upload path goes live.

Amended 21 December 2026 (section 15): uploads go through the owner-run helper server, whose training-prep step checks consent and removes names before packaging; no separate legal review is part of the prototype.

**Sources:** `Saurara.txt` (“Products and scope”, “Target architecture”, “Phase 11”, “Cross-cutting rules”); `AGENTS.md` (“Out of scope for the first release”, “Verified facts to build on”); owner instruction (20 December 2026).

## 14. Prototype-first build decided 20 December 2026

**Decision:** On 20 December 2026 the owner directed that the product be engineered before the full model bake-off and before the NGO's practice interviews exist. The NGO supplies recordings after they begin using the product; the owner sells the idea, the NGO buys and uses it, and their consented recordings and corrections feed retraining later. The owner therefore directed:
- the prototype is the **whole loop** — consent screen, record/import, offline transcript, correction screen with a saved edit log, Hausa-to-English translation (machine translation marked), and exports (DOCX/PDF/SRT plus the contract JSON). A one-screen demo slice was rejected;
- **training and the full model-scoring test are skipped** for now; the product is built and checked on the emulator;
- licence checks are finalised only for the components the prototype uses;
- models for the prototype: **Meta Omnilingual CTC 300M** (speech to text, Hausa), **Helsinki-NLP/opus-mt-ha-en** (Hausa-to-English), **own simple silence splitter** (Silero weights are not covered by its licence text, so not bundled), **no speaker model** (editor-assigned labels); exports must state confidence is unavailable (CTC gives none) and must never invent it.

**Why:** the owner wants the product in the NGO's hands first; practice interviews and any retraining data follow from use. Full-test scoring was stopped mid-run (27 Hausa rows scored; not quotable as a result) after the owner found the PC slow, and the Colab route was prepared but then dropped under the skip decision.

**Status:** decided; implementation in progress. Plan in `.agent/T50-usable-prototype-plan.md`. Probes P1 (prebuilt speech engine on the emulator) and P2 (Omnilingual Hausa text on the emulator) passed; P3 (translation on the emulator) in progress; P4, P5 and the screens not started. State and uncommitted work: see `STATE.md` "Current state — 20 December 2026, evening".

**Sources:** owner instructions (20 December 2026, afternoon); `.agent/T48-prototype-slice-plan.md` (rejected one-screen plan); `.agent/T50-usable-prototype-plan.md`; `.agent/T49-omnilingual-licence-note.md`, `.agent/T51-translation-route-note.md`, `.agent/T55-licence-checks-note.md`; `.agent/T53-report.md`, `.agent/T56-report.md`.

## 15. DeepSeek helper team in the first release, decided 21 December 2026

**Decision:** On 21 December 2026 the owner decided that a multi-agent helper team, using the DeepSeek API through an owner-run server, is part of Saurara's core workflow and of what is sold to NGOs. It reverses the DeepSeek-layer and relay exclusions in sections 9 and 13 and the zero-cost rule in section 8, for this purpose.

- **Product flow:** record or upload → user picks English or Hausa → Transcribe (speech model on the phone gives the locked original copy) → the helper team produces a polished, editable **final copy in English** before the user sees it → **download as `.txt`** (main deliverable) → optional, NGO-consented upload of the recording plus corrected text for future training.
- **Helper team** (LangGraph graph on the server, each step calling DeepSeek `deepseek-flash`): clean-up, mistake finder, speaker-label suggestions, translator (Hausa only; the phone's opus-mt draft is a hint), polisher, checker (one retry, then flags remaining problems), and training prep (consent check and name removal before a training upload).
- **Server:** holds the DeepSeek key (never in the app), enforces a spending cap and rate limit, never logs transcript text, forces third-party tracing off. Host not yet chosen.
- **Consent:** the per-recording consent screen (Hausa + English) states plainly that transcript text is sent to DeepSeek's servers for processing. Training upload remains a separate NGO consent per recording.
- **Cost:** metered DeepSeek use is approved by the owner under a spending cap set on the server. The first approved spend is a 0.50 USD cap for the public-data trial.
- **Prototype scope:** no separate legal review is part of the prototype (owner decision). A local LLM can replace DeepSeek later for an NGO that asks, without changing the app.
- **Unchanged:** no secrets in the app; no telemetry; transcript text never logged; every machine change is recorded as such in the edit log with the helper model id and prompt version; speaker labels stay suggestions until a person accepts them; licence gate; nothing personal committed; Insights stays static, offline and AI-free.

**Why:** The owner is selling quality of the delivered English, and the agentic setup is part of the sell. Offline operation is no longer a selling point. The phone's own translation gives incomplete English (`STATE.md`, probe P3), which is the gap the helpers close. Audio stays on the phone because DeepSeek takes text, and the phone already turns speech into text.

**Status:** decided; build in progress. Plan of record: `.agent/T60-ai-helper-plan.md`. Trial scripts in `evaluation/agent-spike/`. Contract bump (1.0 → 1.1), server and app screens not started. DeepSeek's Hausa quality is unmeasured until the trial runs. (Update 22 Dec 2026: two trial runs done; the second dropped the retry and the Hausa polisher and passes flagged words to the checker. Hausa English is not reliable yet; results in `STATE.md`. The product team order above has not been formally changed. Two further runs the same day: rewritten prompts did not improve Hausa on fresh sentences; correct Hausa input did, so misheard words are the larger cause.)

**Sources:** owner instructions (21 December 2026, three working-session messages); `.agent/T60-ai-helper-plan.md`; DeepSeek pricing page (api-docs.deepseek.com/quick_start/pricing, read 21 December 2026); `LICENCE-AUDIT.md` (21 December rows).

## 16. Browser version first, no emulator, decided 22 December 2026

**Decision:** On 22 December 2026 the owner directed that the Android emulator is no longer used. The app is built as a mobile HTML version and its features are tried in a browser before an APK is built. This replaces the emulator checks in section 14 and in the T50 and T60 plans; the product flow in section 15 is unchanged.

**How it is done (implementation choice, not an owner decision):** the screens in `app/www/` are the same files the APK will load. `app/www/js/engine.js` is the only file that knows where speech-to-text runs: in the browser it calls `app/dev-server/server.py`, a local program on the owner's PC running the same pinned speech model; in the APK it will call the native plugin.

**Limits:** a browser run on the PC says nothing about phone speed, memory, battery, background recording or the native plugin. Those need the owner's real phone once there is an APK. The one-phase-at-a-time rule still holds, so `insights/` is not started.

**Status:** decided; first browser version built 22 December 2026 (`STATE.md`).

**Sources:** owner instruction (22 December 2026).

## 17. Pilot first, training later, decided 22 December 2026

**Decision:** On 22 December 2026 the owner decided to give the NGO the app as a pilot before any model training, and to improve the model later from the NGO's consented interviews. The order of work is: build the pilot (correction box, phone connection, app file), polish the interface, build the second product (Saurara Insights), then package and release.

**Why:** the NGO likes the idea and the owner wants a deliverable first; the owner's earlier training attempt did not work; published results suggest little gain from more public read speech and larger gains from speech like the real use (`STATE.md`, research note).

**What it means:** the pilot makes a first-draft transcript that staff correct. Automatic English translation and the helper server are not in the pilot; section 15 still holds for the first release. Phase 2 training moves after the pilot. Uploads for training stay behind the safeguards in section 13, with a permission separate from the consent to transcribe.

**Status:** decided; steps in `STATE.md`, not started.

**Sources:** owner instructions (22 December 2026).

## 18. DeepSeek is part of the app given to the NGO, decided 29 December 2026

**Decision:** On 29 December 2026 the owner decided that the DeepSeek clean-up and English translation are part of the final app, with the key kept safe on our own server. This replaces the sentence in section 17 that kept them out of the pilot. The look is to be polished first, in a browser page drawn as a phone, before the app is tried on a real phone.

**What it means:** section 15 applies (key only on the server, spending limit, text only, no text logged, consent wording says so). One change to the flow in section 15: English is made when the user asks for it, not before they see the transcript, because the 22 December trial showed that misheard words are the larger cause of wrong English (`STATE.md`), so correcting first helps.

**Needed before the phone can use it:** a host for the server, sign-in for each NGO (without it anyone who finds the address spends the owner's money), a rate limit, the `meteorjson` licence point in `LICENCE-AUDIT.md`, and contract 1.1 for the export. None is done.

**Sources:** owner instruction (29 December 2026).

## 19. The phone app is completed before it is handed over, 29 December 2026

**Decision:** the owner asked for everything, Hausa to English included, to be built before the app is given to them, with old copies replaced. English on the phone goes through a Cloudflare Worker, because the free plan fits a helper that mostly waits, and Hugging Face now asks for a paid plan for such a server (its Spaces documentation, read through a web search on 29 December 2026). Each NGO gets an access code with its own spending limit. The app's permanent name for Android is `ng.saurara.app`.

**Awaiting the owner:** the Cloudflare sign-in, the total spending limit, and the consent wording.

**Sources:** owner instruction (29 December 2026).

## Status of Phase 0 items

**Done**

- The transcript-export and edit-log prose contracts and JSON Schemas are present in `shared/`.
- This document records the repository, contract, hosting, test-data, cost, and release-scope decisions.
- The root README and starter licence audit are written.

**Pending owner confirmation**

- Setup of the private Hugging Face account or organisation, the real phone and emulator, the final static host, and the name of the single project state file.

**Unverified**

- The free Hugging Face quota and the unresolved checks listed in section 10.

## 20. Sharing corrected parts for training — 29 December 2026

**Decision (owner):** build the upload of voice and corrected text into the app. This replaces the link to a separate service in section 13.

**How:** only parts ticked as checked, chosen one by one, after a second yes that is separate from the consent to transcribe. Through the owner's server to a **private** Hugging Face dataset (100 GB free, checked 29 Dec 2026: https://huggingface.co/docs/hub/storage-limits). The sender can delete it; on 29 Dec a hidden old copy still opened minutes later with the account's key (`STATE.md`).

**Account (owner, 29 Dec):** `batestguy/saurara-shared`. A key limited to this dataset is needed before real recordings.

**Open:** whether to lock each share with its own key, so that deleting is for good whatever Hugging Face keeps (proposed, `STATE.md`); sign-off of the second question and a Hausa speaker's check of its wording; automatic name removal (section 15); who at JJMB may open the dataset; how long it is kept.

## 21. One rules page before every recording, and seven pages in order — 30 December 2026

**Decision (owner):** what happens to people's words (turned into text, sound stays on the device, text goes to DeepSeek's servers, they can say no) is said **once**, on a rules page the person recorded reads and agrees to before every recording. The rest of the app no longer repeats it. The plan was shown to the owner page by page before building.

**The pages:** home, language, rules, recording, check, English, Finish. The rules page is wholly in the language chosen. "I agree" starts the recording ("We all agree" when staff say more than one person will speak); "No" records nothing. The training question is a separate, empty tick on the same page. For an upload, staff confirm that everyone agreed. The draft reads as one document, and a tapped part opens to be heard, fixed and ticked. Finish holds the download, the upload for training (voice and text together) and deleting.

**Kept on purpose:** DeepSeek's name under "Built with" on the About page, and the note in the downloaded file that an AI wrote the English. The training question can still be asked later, on the sharing page.

**Open:** the owner's sign-off of the wording (`rules-draft-2026-12-30`), and a Hausa speaker's check: the title, the buttons, the sharing exception and "recording starts when you tap" are new Hausa.

## 22. The opening, easier listening, pausing, sending, keeping the sound, and search — 31 December 2026

**Decision (owner):** a second opening screen with the app's name, and four things other apps have that this one lacked: easier listening, pausing while recording, sending the text and saving the sound, and search. The plan was approved by the owner before building; the phone app file is built only after the owner has tried it in the browser.

**The promise about the sound changes.** Until now the rules page said the sound stays on the device. Saving a copy elsewhere would break that, so it now says: "The sound stays with the staff who record you, unless you agree to share it. They may keep a safe copy." (Hausa: "Sautin zai tsaya a hannun ma’aikatan da suka ɗauke ku, sai dai idan kun yarda a raba shi. Za su iya ajiye kwafi.") Wording version `rules-draft-2026-12-31`.

**Limits kept in the app:**

- "Save the sound" is offered only for recordings agreed to under the new wording (and the public samples). Older ones say why not. A recording cut off before the update keeps the wording it was agreed to under.
- Only the text goes to WhatsApp, email and the like. The sound can only be saved to a place staff choose on the phone's own save screen.
- Pausing switches the microphone off, it does not only skip the sound.
- The copy of the text made for sending is in the app's private folder, is replaced by the next one, and goes when a recording is deleted. No other folder of the app can be opened by another app.

**Left out:** who is speaking (needs another model and its licence check; the biggest gap left), a Word file, dark colours, and AI summaries or chat, because with about one Hausa word in three wrong in the first draft a summary could mislead.

**Sources, read 31 December 2026:** Otter (https://otter.ai/pricing), Google Recorder (https://support.google.com/pixelphone/answer/16267696), oTranscribe (https://github.com/adifah/oTranscribe).

**After trying it (31 December 2026):** the owner approved the build, and reports that a Hausa speaker says the wording is okay.

**Open:** whether the "Draft wording" label may go, and whether the second question (training) was checked too.
