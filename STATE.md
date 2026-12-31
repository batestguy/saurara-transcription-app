# STATE.md — the repo's single state note, updated 31 December 2026. Read this first; `Saurara.txt` is the spec, `DECISIONS.md` the decisions.

## Handoff — start here next session (closed 31 December 2026)

**The deliverable is an Android phone app for an NGO.** It records or takes in Hausa (or English) speech, writes a first draft on the phone, staff correct it, DeepSeek makes an English draft through our online helper, and the result is one `.txt` file. New on 29 Dec: corrected parts can be shared for training. After this: Saurara Insights, then release both. One step at a time; report after each.

**Closed on 31 Dec 2026, at the owner's word.** App 1.3, its README, film and featured-projects entry are public as a trial version; nothing is half-built. **Do first next time:** (1) the owner tries 1.3 on a real phone, which has never been done with this version; (2) the owner decides about deleting: the lock (step 1 below), or a softer sentence in the app. Until then, no real interviews in sharing and no access codes for them.

**Clean-up of 31 Dec:** about 7.5 GB freed. The first app build will be slow and needs internet (about 1.3 GB), and there is no older app file to go back to. What was deleted and how to get it back: the "Removed" line further down.

**Question to the owner, not answered yet:** may the lock (step 1 below) be added to the online helper and tested with the same public clip? The owner answered "document this, we will continue later". **Do not build or deploy the lock before a yes.**

**30 Dec, owner: rules page and new page order (`DECISIONS.md` §21), built in `app/www/` and in app file 1.2.** The film and pictures were redone for 1.3 on 31 Dec. `node .local/browser-test/run-look.mjs` walks all seven pages with axe and pictures. The older page tests can run side by side on different ports: `load.js stepA.js round3.js`, `english.js recording.js seed-a11y.js a11y.js`, `home.js`. The owner says the app worked when they tested it (30 Dec); which phone, which parts and how fast is not recorded.

**31 Dec, owner: version 1.3 (`DECISIONS.md` §22), built in `app/www/`, tried by the owner in the browser ("looks good"), and built as app file 1.3.** Two opening screens; pause, back 5 seconds and speed inside a part; Pause while recording; "Send corrected text"; "Save the sound" (only for recordings agreed to under the new wording); search. The owner reports that a Hausa speaker says the wording is okay (31 Dec); taken as the new sentence about the sound. The app still says "Draft wording": the owner has not said whether that label may go, or whether the second question was checked too. README pictures: `readme-pics.mjs`. Test: `node .local/browser-test/run-13.mjs browser` and `… phone` (can run side by side).

**Where it stands**

| Piece | State |
|---|---|
| Phone app file | **1.3** (version code 4, 31 Dec), `ng.saurara.app`, same signature as 1.2: `.local/deliverable/Saurara 1.3.apk` (406 MB). Checked: signature, version, pages identical to `app/www/`, no signing password, access code or key-shaped text in files under 100 MB. **1.3 has not run on a phone.** No older app file is kept (1.1 and 1.2 were deleted to save space); the build folder's copy was moved, not kept |
| English helper (DeepSeek) | Online at `saurara-helper.lafiya-pwa.workers.dev`, owner's Cloudflare account, at most 5 USD in all; 0.0037 USD used |
| Sharing for training | Online, for holders of an access code (only the owner has one). Works, but **no real recordings yet**: a hidden old copy outlives deleting |
| Demo film | **1.3 film (161 s, 31 Dec)**, public at `batestguy/batestguy` `media/saurara-demo.mp4` with the owner's yes, copy in `.local/deliverable/Saurara 1.3 demo.mp4`. Checked with a picture every 2.5 s and the sound times; not listened to by Claude. Sending, saving the sound and uploading are acted, and the last card says so. No "cannot do yet" part, by owner's wish |
| Git | 31 Dec: 1.3 code, README, screenshots, film, trial app file (release `v1.3.0`, not in git) and the featured-projects entry are public with the owner's yes. No recording or key in them |
| Insights, contract 1.1, edit log, speaker labels | Not started |

**Next steps, in this order**

1. **The lock (proposed, waits for the owner's yes).** Each share gets its own random key, kept only in our database (D1); the Worker encrypts the sound and `parts.json` (AES-GCM, built into Workers) before they go to Hugging Face; removing a share also destroys its key, so any copy left there cannot be opened. It also protects the voices if the Hugging Face key leaks. Server only: `share.mjs`, `schema.sql`, `test-share.mjs`; the app needs no change, because it only passes back the `sha` it is given. To settle:
   - the same clip sent twice must give the same bytes (for example, take the nonce from the clip's own fingerprint), or retries leave extra files;
   - a small tool for the owner that unlocks shares for training;
   - D1 keeps past states for some days ("Time Travel"), so a destroyed key is only truly gone after that: look up how long, and say so in the app;
   - if the database is lost, all shared parts are lost with it.
2. **A Hugging Face key limited to `batestguy/saurara-shared`** before any real recording, then `wrangler secret put HF_TOKEN` and `live-share.py` again. How: `.local/handoff-private.md`.
3. **First test on the owner's phone** (USB debugging, `app/README.md`), then "First things to check on a real phone" below, English over the internet, and sharing. This does not wait for 1 and 2 if no real interview is shared.
4. **App 1.3 is public as a trial version** (GitHub pre-release `v1.3.0`, owner's yes on 31 Dec). **Before the next version:** the Features page says uploads can be deleted "for good, at any time", which step 1 shows is too strong; fix the deleting or the sentence. The release notes say so meanwhile. After a new film: `record-demo.mjs`, then `bash .local/browser-test/film-sheets.sh`.
5. Ask before pushing new work, and search it for keys, codes, sound and email first.
6. A PC version (`.exe`): the owner asked if it is a good idea. Answer given: yes, but after the phone test, and ask the NGO first.
7. Later: more parts at once for long interviews (Hausa took 0.6-1.2 s per second of sound); very long recordings (held in memory when saved, about 115 MB an hour, not tried); raising `TOTAL_MAX_USD`.

**Needs the owner or other people**

- A Hausa speaker to check **both** questions: the first (text goes to DeepSeek) and the second (sharing for training, `share-draft-2026-12-29`). Both are marked as drafts in the app. The second says people can have it deleted later, so step 1 matters to that promise.
- Who at JJMB may open the shared recordings, and how long they are kept.
- A copy of `.local/keys/` somewhere safe: without the signing key, installed apps can never be updated.
- A Hausa-English reader for the English; whether buttons should also be in Hausa.

**Money:** DeepSeek so far 1.4371 USD in trials + 0.1655 USD on 29 Dec. Live calls need the owner's approval each time. The sharing tests cost nothing.

**Accounts:** Cloudflare: Wrangler in `.local/wrangler/` is signed in with limited access. Hugging Face: the recordings go to `batestguy`. **Details not for a public repo are in `.local/handoff-private.md`; read it too.**

**Run it:** three commands in `app/README.md`, then http://localhost:8765/phone and "Add sample recordings". No program of ours was left running.

**Tests** (page tests are local only, `.local/browser-test/`, from the repo root)

| Command | What it shows | Needs |
|---|---|---|
| `node app/helper-online/test-share.mjs` | sharing on the server: codes, limits, failures, deleting | `wrangler dev` with the options in `app/README.md`; `TEST_CODES` from `.local/wrangler/test-codes.json` |
| `node .local/browser-test/run-share.mjs` | sharing pages, as a user goes through them; axe; pictures in `pics/` | dev server, `wrangler dev`, `test-share.mjs stand` |
| `node .local/browser-test/run.mjs` | the phone's side: recording, English, being cut off | dev server, `wrangler dev`, `test.mjs stand` |
| `node .local/browser-test/runb-long.mjs 9343 load.js recording.js stepA.js round3.js english.js seed-a11y.js a11y.js` | older pages; about 3 minutes, `load.js` alone 2 | dev server, Python helper in sample mode, long clips copied to `.local/samples/`. Keep this order: `round3.js` fails without `load.js` first |
| `node app/helper-online/test.mjs team`, `doors` | the English helper | `doors`: `wrangler dev`, `TEST_CODES` |
| `python -u .local/browser-test/live-share.py` | the real store: send one public clip, read back, delete, look for leftovers; about 200 s on this line | internet; run it in the background |
| `python -u .local/browser-test/live-old.py <hash>` | whether a deleted clip still opens | internet |

All passed on 29 Dec, except the leftover copy (below). `python` is `.local/saurara-eval/venv/Scripts/python.exe`.

**Traps**

- The internet line is slow and drops: `wrangler d1 execute --remote` and name look-ups failed once each and worked on retry. After a cut-off live test, look in the store before starting another: the first one had left its clip there.
- A new local test database needs `schema.sql` **and** `.local/wrangler/test.sql`; the database's number changed when it went online.
- Never print keys or access codes; never put one in `app/www/` or `app/android/`. `loggingBehavior: none` must stay, or the shell may print transcripts.
- Gradle downloads itself again if `C:\Users\<user>\.gradle` is cleared, as it was on 31 Dec 2026 (it held about 1.3 GB, with the build libraries).

## Complete phone app — 29 December 2026 (owner: "build everything including the Hausa to English before giving me")

- **English on the phone:** `app/helper-online/worker.mjs`, a Cloudflare Worker with plain JavaScript and no libraries (so `meteorjson` is not shipped). Instructions come from `spike.py` through `write-prompts.py`. One access code per NGO, kept only as a hash; a limit per code and one for all codes together, set aside before each part so simultaneous requests cannot pass it; 60 parts a minute; no text stored or logged.
- **Checked, free, on this PC:** `test.mjs team`: 27 parts, 108 messages identical to the Python team's (apart from the model label, where Python repeats the served name), same answers and cost. `test.mjs doors`: wrong and switched-off codes cost nothing, limits hold in a rush, retries, errors.
- **Recording on the phone:** `RecordingService.kt`, a foreground service that writes 16 kHz sound to a file. Goes on with the screen off or in another app. If the app is swiped away or cut off, the sound is saved the next time Saurara opens.
- **Release build:** `applicationId` is now `ng.saurara.app`, for good. Signing key in `.local/keys/` (local only). **If it is lost, installed apps can never be updated: the owner must keep a copy elsewhere.**
- **Checked in Chrome with the phone's side played by a script** (`.local/browser-test/run.mjs`): permission refused, 70 s handed over byte for byte, screen off, silence, phone full, leaving, too short, app cut off and reopened, wrong code, no internet, English, switched-off code, saving. axe 4.14.0: no violations on the code form, Features, Inside, Steps and Ask first. Android lint: no errors.
- **Helper online, checked 29 Dec:** no code or a wrong code gets 401, a good one 204 (with or without dashes); browsers may call it only from the app's own pages; one live Hausa part (public FLEURS line) came back in English in 9.8 s for 0.0037 USD. In the first minute the new address sometimes answered 404; not seen in the 28 checks after that.
- **Final app file, checked:** package, version, signature, pages identical to `app/www/`, real address inside; DeepSeek key, access code and signing password searched for in every file and not found.
- **Older page tests after these changes:** `home`, `english`, `load`, `recording`, `stepA`, `round3`, `a11y` pass (`a11y.js` needs `english.js` then `seed-a11y.js` first, or its English pages say "Recording not found"). axe could not judge the contrast of one item on each English page.
- **Not checked:** a real phone, so neither the recorder nor the speech engine has run on Android as built now; English from the phone app itself over the internet; a phone call during recording.
- **Removed:** old debug builds and `.local/apk-probes/`. Clean-up of 31 Dec 2026: on the owner's word, `Saurara 1.2.apk`, the public FLEURS test shards (`.local/saurara-eval/fleurs/`; `make_samples.py` and `evaluate.py --local-parquet-dir` need them downloaded again) and `C:\Users\<user>\.gradle` (about 1.3 GB, downloaded again at the next build) were deleted. Also the build output, test-browser profiles, download caches (Whisper base included) and the old on-phone translator in `.local/T57/` (model and venv; scripts and logs kept) were deleted. The English baseline in `evaluation/agent-spike/` keeps its results; re-running it needs `Helsinki-NLP/opus-mt-ha-en` downloaded again at the revision in `app/TRANSLATION-PIN.md`, and a new venv.

## Sharing for training — 29 December 2026 (owner: "build the feature of uploading voice and transcripts after correction")

- **In the app** (phone only): a second question, apart from the first, that can be asked before recording or later; "Help Saurara listen better" appears once a part is ticked; only ticked parts can be sent, each can be left out (names), and only after a yes; "Delete what was sent". The share's number is saved before anything leaves.
- **On the server** (`app/helper-online/share.mjs`): `/share/clip`, `/share/done`, `/share/remove`, same access codes. Sound (each part a WAV of at most 30 s) and `parts.json` (corrected text, the model's text, times, model, consent) go to a private Hugging Face dataset, `data/<code hash>/<share>/`. The database holds only fingerprints and sizes. Closed until `HF_DATASET` and the secret `HF_TOKEN` are set; at most `SHARE_MAX_GB` (80 of the free 100).
- **How deleting works:** everything is an LFS object, including the text, because only those can be removed from the dataset's history (`lfs-files/batch`, `rewriteHistory`). The dataset's `.gitattributes` must have `*.json filter=lfs diff=lfs merge=lfs -text`.
- **Names:** left out by staff, part by part. No automatic name removal (planned in `DECISIONS.md` §15), and a voice itself can identify a person: keep the dataset private.
- **Checked, on this PC only:** `test-share.mjs` against `wrangler dev` and a stand-in for Hugging Face; `.local/browser-test/run-share.mjs` (second yes, code, no internet, stopped half way and continued, deleting; sound sent is that part byte for byte; axe no violations).
- **Checked, online (29 Dec, one public FLEURS clip, sent twice):** sound and text arrive byte for byte; without the key 401; after `/share/remove` the files, the large-file list, `main`'s history and our database hold nothing of it.
- **Problem found:** after removal, the replaced commit still served sound and text to a holder of the account's key at 18:59 and 19:01, minutes after deleting. Direct download links made before deleting also kept working; those run out after about an hour. It needs the full commit hash, which nothing lists. No Hugging Face page found that says when it goes (two searches; one forum answer says clean-up happens "from time to time"). Check again: `.local/browser-test/live-old.py <hash>`. Until it is gone, or each share is locked with its own key that we destroy, "for good" in the app is not proven.
- **Key in use:** to be replaced by one limited to this dataset before real use (`.local/handoff-private.md`).
- **App file 1.1, checked:** package, version, same signing certificate as 1.0, pages identical to `app/www/`; storage key and access code searched for in the files under 30 MB and not found.
- **Wording updated** to say that sound stays on the phone unless shared: Help, Features, Inside, `README.md`, `docs/architecture.html`. The picture `docs/media/how-it-works.svg` does not show sharing.
- **Not checked:** a real phone.

## Selling stage — 29 December 2026 (awaiting the owner's look)

Owner: the pitch is a demo video, and pages in the app that say plainly what it is, how it is built and who made it.

- **New pages** (`app/www/js/app.js`), four tabs under Help: Steps, Features (`#/features`, what the app does today and what it does not do yet), Inside (`#/inside`, the architecture: phone, our server, four helpers, what passes between them, where we are now), About (`#/about`, JJMB logo and maker). The welcome has an ear drawing ("saurara" = listen) and "See all it does". **When a part changes state, update Features "Not yet" and Inside "Where we are now".**
- **Logo:** `app/www/img/jjmb.webp`, from the owner's `D:/NaijaFintechFraud/JJMB logo.png`, cropped to its frame. Since 30 Dec the About page also has the owner's photo (`jerry.webp`), a short text, email and a support link; made public with the owner's yes on 31 Dec.
- **Demo film:** `node app/dev-server/record-demo.mjs` (dev server and helper in sample mode must run) films `app/dev-server/preview/demo.html`, where the real app plays itself, into `.local/demo-video/saurara-demo.mp4`. It needs `.local/samples/demo-ha.wav`: parts 4 and 3 of `sample-ha.wav`, chosen because their English comes out well after correction. The corrections typed are the FLEURS text; the English is DeepSeek's stored answer of 22 Dec; the wait for the draft is squeezed to 3 s. The last card says so. **Refilmed late on 29 Dec** after the features changed (the first film still said English was not on the phone). The public copy is `media/saurara-demo.mp4` in the owner's profile repo `batestguy/batestguy`, where the other project films are, because this repo holds no audio; `README.md` and the profile page link to it. The poster and three pictures in `docs/media/` are stills from the film. **Film again when a page shown in it changes.** Since then `demo.js` has eight numbered steps, with `demo-phone.js` playing the phone (recording, made-up access code, opening the `.txt`); that film is only in `.local/deliverable/`.
- **Sample document for the NGO:** Claude Doc https://claude.ai/artifact/8vNVphcB1wGF8ntwAtjZ3X (owner only), copies in `.local/deliverable/`. Figures: 34.5% words and 9.7% letters wrong on 52 clips (recomputed from `selection.csv` + `fresh-selection.csv`), and 7/8/11 against 14/9/3 on 26 sentences (`fresh-blind-reading.csv`, `correct-ha-reading.csv`; Claude's ratings, not a Hausa reader's).
- **Checked in Chrome:** axe 4.14.0 no violations on the welcome, list, Steps, Features, Inside and About at 390 and 320 px, no sideways scroll; `home.js` passed. The other page tests were not run again. Not checked: a real phone; the app file has not been rebuilt with these pages.

## Step A done — 29 December 2026: correction box (browser version)

**Built** (`app/www/js/app.js`, `audio.js`, `css/style.css`): each part (at most 30 s) has its time, a play button for that part only, an editable box pre-filled with the model's text, the locked original, and a "Checked against the sound" tick. "X of Y parts checked" shows above the parts and in the list. Hausa keeps a separate optional English box; for English the corrected parts are the final copy, and final text saved earlier is shown read-only and stays in the `.txt`.

**Saved on each turn:** `corrected` (absent = never edited or ticked) and `checkedAt` (present only while ticked). `text` is never changed. Editing a ticked part removes `checkedAt`. **For training later, use only turns with `checkedAt`.** No database version change.

**Checked in Chrome (29 Dec, public FLEURS clips, 118 s Hausa and 70 s English; scripts `stepA.js`, `a11y.js`, `flows-bg.js` in `.local/browser-test/`):** edits and ticks kept after reload and the original unchanged; editing clears the tick; every cut sound byte-identical to its stretch of the stored recording, one sound at a time; recordings in the old saved shape open with nothing lost; `.txt` matches the screen with none, some and all parts checked, with and without English, and with a ticked empty part; a failed save shows a message; failure then Continue, delete, broken file and simulated microphone still work; one part worked by keyboard only; axe 4.14.0 zero violations on list, new-recording and transcript screens at 390 and 320 px; no sideways scrolling.

**Not checked:** a real microphone, a real phone, a screen reader, a real failed or full disk (simulated), whether the Hausa is right. This run took about 0.7-1.6 s per second of sound, slower than on 22 Dec, with other work on the PC. In the 70 s English clip the model returned nothing for part 3 (0:36 to 0:52); the "very few words" warning shows there.

**The main deliverable is the Android phone app (owner, 29 Dec 2026); the browser version is only for trying the pages.**

**Overview for the owner:** `docs/architecture.html` (short page written for the NGO as a deliverable; no file names or project notes in it). Its Hausa figure is the 34.5% on 52 clips in the research note below. Update it when a part listed there changes state.

### Page polish, first round — 29 December 2026 (awaiting the owner's feedback)

- **Strip:** each recording is drawn as one band per part, as wide as the part is long (pale = not transcribed, mid = transcribed, dark = checked), always beside the same facts in words. Used in the list, while transcribing and on the transcript. Colours and font unchanged.
- **Transcript:** a pinned bar with the count, the strip and "Next unchecked", which becomes "Go to download" when all parts are ticked. Shorter parts; Play sits beside the part title.
- **Recording:** moving sound bars; a warning after 5 s of no sound at all (level under 0.001). **Leaving the page while recording now stops and saves the recording; before, it was thrown away.** A failure after leaving is shown.
- **Other:** a link back to the list on every page; the list updates while something is transcribed; the new-recording steps are numbered 1 to 4, with a hint not to use a person's name. Consent wording unchanged.
- **Checked in Chrome:** `stepA.js`, `flows-bg.js` and the new `recording.js`, `long-enough.js`; `a11y.js` (axe 4.14.0) zero violations on list, new, recording, unfinished and transcript screens at 390 and 320 px; no sideways scrolling. Microphone simulated.
- **Unexplained:** in the first run of `recording.js` one simulated recording stopped by itself after 3 s (it was saved). Cause unknown; not seen again in 11 later simulated recordings meant to run 7 s or more. Watch for it with a real microphone.
- **Still true:** a crash, or closing the browser tab, during recording loses the recording.

### Phone look and English page — 29 December 2026

Owner decision (`DECISIONS.md` §18): DeepSeek is in the app given to the NGO; polish the look in a drawn phone in the browser first.

- **Drawn phone:** http://localhost:8765/phone (`app/dev-server/preview/`), the real app in a frame, normal and small size, "Add sample recordings". Not part of the app package. `make_samples.py` builds the samples from public FLEURS clips (local only).
- **New layout inside a recording:** slim top bar with Back and the name, two tabs (Hausa | English, or Transcript | Clean copy), player and next step at the bottom. The consent button is at the bottom too.
- **English page:** made part by part, three at once, saved as each arrives; Continue does only what is missing or whose Hausa changed since. `[unclear: x]` is shown as a yellow word. Each part can be edited; the helper's text is kept unchanged beside it, with model id and prompt version. The old single English box is gone; text typed there earlier is still shown and downloaded.
- **`app/helper-server/server.py`:** the only program that may hold the DeepSeek key. Runs the trial's LangGraph team (`evaluation/agent-spike/spike.py`), spending limit kept across restarts, no text logged. Default is **sample mode**: looks up answers DeepSeek really gave on 22 Dec, no key, no cost. `--live --max-usd X` calls DeepSeek. The dev server passes `/api/english` on to it.
- **Two differences from the trial, tried only in the small live run below:** no opus-mt draft is given to the translator (it is not in the app any more), and a part can hold several sentences.
- **Cost and time, worked out from the `fresh-new` run (26 rows each, `evaluation/agent-spike/results/fresh-new-per-row.csv`, `cost_usd` and `latency_row_s` over clip length):** Hausa about 1.70 USD and 1.8 s of waiting per second of speech; English about 0.55 USD and 0.8 s. Peak list prices, short read-aloud sentences, one part at a time. An interview may differ.
- **Checked in Chrome:** new `english.js` (lost connection, limit reached, half-done then Continue, Hausa corrected in the other tab meanwhile, stale parts, editing, download text, sound, deletion while writing); `stepA.js`, `round3.js`, `flows-bg.js`, `recording.js`, `long-enough.js`, `phone.js`, `home.js` passed; `a11y.js` no axe violations at 390 and 320 px, no sideways scroll. Helper server `--self-test` with a stand-in for DeepSeek.
- **Live run, 29 December 2026 (owner approved up to 0.50 USD; 0.1618 spent):** `evaluation/agent-spike/results/app-live-2026-12-29.json`. 17 parts, no errors, all through the app's helper. Three parts at once: 24 s wait for 34 s of English, 65 s for 102 s and 140 s for 118 s of Hausa. Reading by Claude, not a Hausa reader: the four English parts were right. From misheard Hausa, most parts were partly wrong; doubts were often marked, but one part of the long clip ran two sentences together into a wrong statement (an inquiry into diseases of the brain) with only one word marked and no checker warning. With the correct Hausa words, the dam sentence went from garbled to right, while the underwater one stayed poor. Small and not blind; it agrees with the 22 December runs.
- **Not done:** English does not work in the phone app until the server has a host and sign-in; the phone says "English is not connected on the phone yet."

### Phone app, steps B and C — 29 December 2026 (BUILT, never run on a phone)

- **Speech:** `engine.js` calls `SherpaTranscribePlugin.kt` (`transcribe`, base64 int16 in, text and model id out). One recogniser kept loaded, one decode at a time. On first use the model is copied from the app package to `noBackupFilesDir/speech`, so it is held in memory once instead of twice; it therefore takes about 365 MB twice on storage.
- **Saving:** `saveText` opens Android's own save screen; backing out says nothing.
- **Screen:** stays on while recording or writing (`keepAwake`).
- **Leaving the app while recording** (another app, a call that covers the screen) stops and saves, because Android gives a background app only silence. Background recording still needs a foreground service (Phase 3).
- **Privacy:** backup and phone-to-phone copy off; Capacitor's own logging off (`loggingBehavior: none`), because it can print plugin results, which here are transcripts.
- **Back button:** previous page; on the first page the app goes to the background.
- **Look:** own icon and start screen; Capacitor's default pictures removed.
- **Not packaged:** Whisper test model, sample clips, old translation model, ONNX Runtime 1.32 copies. Moved to `.local/apk-probes/` (gitignored). The P1-P3 probe code and `probe-translate.html` are removed; they are in git history (commit `92bacde` and before).
- **Checked on the PC only:** new `phone.js` + `phone-init.js` play the phone's side in Chrome (sound handed over byte for byte, save / back out / failure, screen hold released, leaving saves, phone error words shown and Continue works); browser tests `stepA.js`, `flows-bg.js`, `round3.js`, `recording.js` passed again.
- **First things to check on a real phone:** opens; microphone permission; first start of the model (time, memory); seconds of work per second of sound; saving; Back; status-bar colours; leaving while recording; closing and continuing. **New in 1.3, first on the list because they cannot be checked on a computer:** pausing the real microphone (is there sound after Continue, does the notice say Paused), the list of places to send the text, the save screen for the sound (does the file open elsewhere, is its name right).
- **Open:** the app still has the internet permission, which the web view may need for its own local pages; test on a phone whether it can be dropped, which would let Android itself guarantee that nothing is sent. Long recordings are still held in memory. `appId` is still `ng.saurara.prototype`.

### Fewer words, fewer warnings — third round, 29 December 2026 (awaiting the owner's feedback)

Owner: "less writings and warnings", after looking at modern design. Replaces the wording and layout of the first two rounds; the strip, the silence check and save-on-leaving stay. Basis: NN/g (skipping app tutorials did not hurt; keep help visible but closed) and Google's Material 3 Expressive research (one large main action; removing text labels hurt usability).

- **Home:** first visit is one drawing and two large buttons (Record, Upload) at the bottom; with recordings, white cards with name, strip, status and time.
- **New recording:** `#/new` and `#/upload`. Choose the language, the consent text appears in that language only (the other is one tap away), then one button both confirms agreement and starts ("Everyone agreed, record" / "Everyone agreed, choose file"). The time of that tap is stored as the consent time. The consent wording itself is unchanged and marked "Draft wording". The separate tick box and the line "in this test version nothing is sent to DeepSeek" are gone. **The owner has not yet confirmed one language at a time or agreement by button.**
- **Name:** no longer asked before recording; "Rename" on the recording's page.
- **Transcript:** pinned bar with play, strip (press to jump), count and Next, which becomes Download when all is ticked. "Original" appears once a part differs from it. English copy folded, still labelled "Draft – check against the Hausa".
- **Help page** (`#/help`) holds what left the other pages: how it works, expect mistakes (34.5% on 52 clips, research note below), kept only on this device, leaving stops and saves. Help is hidden while recording, so a tap cannot end it.
- **Icons:** drawn for this app, no library.
- **Checked in Chrome:** `stepA.js`, `flows-bg.js`, `recording.js`, `long-enough.js` (4 of 4), `home.js`, new `round3.js` (rename, play bar, Original, download, bottom buttons never cover the last or focused row), `a11y.js` zero violations on all pages at 390 and 320 px. Looked at 390 and 320 px, 1280 px and landscape. The test scripts were changed to match the new wording.
- **Not tested:** real microphone, real phone, screen reader, long interview, real users.

## Current state — 22 December 2026: browser version first

**Owner direction (22 Dec 2026):** no more Android emulator. Build the mobile HTML version and try the features in a browser before the APK (`DECISIONS.md` §16). Emulator steps below and in the `.agent/` plans are superseded.

**Built:** `app/www/` (index.html, css, js) and `app/dev-server/server.py`; run command in `app/README.md`. Flow: consent → Hausa/English → record or upload → transcribe in parts of at most 30 s, saved after each → locked original copy → editable final copy → `.txt`; saved list; delete.

**Checked in Chrome at 390 px on public FLEURS clips (22 Dec):** 118 s Hausa and 70 s English uploads completed; failure on part 2 kept part 1 and Continue finished; reload kept data; delete removed text and audio; broken file shows a message; recording checked with a simulated microphone, not a real one; `.txt` content matched the edited text; no sideways scrolling at 320 px; Lighthouse accessibility 100 on the list, new-recording and transcript screens (automated, not a full WCAG or axe audit). The PC took about 0.3–1.4 s per second of sound. No transcript quality was measured.

**Open issue — near-empty parts:** in the 70 s English test (separate clips joined together), one 15.7 s part holding a very quiet clip followed by a loud one returned almost nothing. The loud clip alone scored 2 word errors in 20, at any overall volume (9 clips tried); evening out the volume helped only partly. Cause unknown; untested on real interviews, where near and far speakers may trigger it. The app flags parts with under 3 letters per second. Probe scripts: `.local/browser-test/`.

**Not built:** helper team connection (no server; the app makes no DeepSeek call), contract 1.1, edit log for the final copy, speaker labels, training upload, native plugin wiring in `engine.js`. **Needs the owner:** sign-off on the consent wording (Hausa is a draft and unreviewed) before any real recording; look and feel of the screens; a try with a real microphone. **DeepSeek trial:** four runs done, see the sections below; the "not yet said go" text further down is superseded.

## Older handoff (22 December 2026) — superseded by the one at the top

**Owner decision (`DECISIONS.md` §17): ship a pilot app first, train later on the NGO's consented interviews.** No training now. Everything is committed and pushed; no paid run is open (DeepSeek trials so far: 1.4371 USD at peak list price). **A, B and C are done (29 Dec, sections above).**

**Order of work (owner, 22 Dec):** 1 build the pilot (steps A-C) -> 2 polish the interface together with the owner -> 3 build the second product (Saurara Insights) -> 4 package and release both. Stop and report after each.

### A. Correction box in the browser version (`app/www/js/app.js`) — done 29 Dec 2026

Why: today only the English final copy can be edited. Training needs the **corrected words in the language spoken**, lined up with the sound.

- One editable box per part (parts are at most 30 s, `item.pieces` / `item.turns`), pre-filled with the model's text, with a button that plays only that part. The locked original stays viewable for each part and is never changed.
- A "checked against the sound" tick per part. Pre-filled text nobody checked must never count as corrected.
- Save per turn (for example `corrected`, `checkedAt`); recordings saved earlier must still open.
- Hausa: keep a separate, optional English box with the "Draft – check against the Hausa" label. English: the corrected copy is the final copy; keep showing any final text already saved.
- `.txt`: corrected copy, English if typed, how many parts were checked, model id, no-confidence note.
- Mapping these edits to `shared/edit-log` is part of contract 1.1, not this step.

### B. Connect the screens to the phone (`app/www/js/engine.js` + native plugin)

- **Speech:** new plugin method taking 16 kHz mono int16 sound (base64, at most 30 s) and returning text and model id. Reuse the Omnilingual set-up in `SherpaTranscribePlugin.kt` (`runOmnilingualProbe`), keep one recogniser loaded, one decode at a time, never log text. That file's probes are temporary.
- **Saving the `.txt`:** the browser-style download probably does not work inside the Android app; use Android's "create document" screen through the plugin.
- **Microphone:** add `RECORD_AUDIO` and `MODIFY_AUDIO_SETTINGS` to the manifest (Capacitor's web view asks for the permission).
- **Privacy:** `android:allowBackup` is now `true`, so Android may copy recordings off the phone. Turn it off and add data-extraction rules that exclude everything.
- **Screen:** keep it on while recording.
- Keep browser/phone differences in `engine.js` only.

### C. Build the pilot APK for the owner's phone

- Model file is in place locally (`assets/model/omnilingual-ctc-300m`, 365 MB, gitignored). Do **not** package the Whisper test model (licence "to check"), the sample clips, the old translation model or `probe-translate.html`.
- Build commands and tool gotchas: `AGENTS.md` and `app/README.md`. `arm64-v8a` is enough for a phone. D: had 20 GB free. No phone was attached to this PC (`adb devices` empty).
- The emulator is not used, so a successful build proves only that it builds. **On the real phone, check:** opens; transcribes; speed; memory; microphone; saving the file; closing and continuing.
- **Known gaps to tell the owner, not hide:** recording is held in memory until Stop, so a crash or a phone call may lose it; no screen-off or background recording (needs a foreground service, Phase 3); long recordings may run out of memory (about 0.35 GB for an hour of sound by calculation, untested). Try short recordings first; do not use it for a real interview until these are settled.

### Needs the owner

- Consent wording before any real recording. The current draft says text goes to DeepSeek, but the pilot sends nothing: decide whether the pilot uses simpler wording. Training needs a **separate** permission; not written yet.
- What was tried in the earlier failed training (model, data, hours): no record in this repo.
- Feedback on the screens; a real-microphone try; a Hausa-English reader for `team2-ha-spot-check.csv` and `correct-ha-spot-check.csv`; server host, only when the helpers are connected (not in the pilot).

### What to tell the NGO

"It writes a first draft that your staff correct." Do not promise accurate Hausa or automatic translation.

### Later: training on their interviews

- Collect sound + corrected text in the language spoken + permission. Set some interviews aside for testing only, before any training.
- Start from the current model with gentle settings (the Omnilingual paper fine-tuned from its CTC checkpoint with learning rate 1e-5 for 5,000 steps); keep Hausa spelling consistent; train on Colab.
- Known bug to fix before the helpers are connected: `spike.py` splits words at apostrophes ("ma'ana" -> "ma", "ana") before the mistake finder sees them. Use offline tests; it changes scores, so do not mix with earlier runs.

## Is training worth it now? Research note — 22 December 2026

Answer: probably little gain from training on public read speech now; likely worth it later on speech like the NGO's.

| Hausa, FLEURS test | Words wrong | Letters wrong | Source |
|---|---|---|---|
| Our model, no extra training, 52 clips | 34.5% (95% range 30.3-39.1) | 9.7% | `selection.csv` + `fresh-selection.csv`, `evaluate.py` scoring; bootstrap over clips |
| Same, ignoring hooked letters and apostrophes | 32.8% | 9.2% | same |
| w2v-BERT 2.0, 100 h real Hausa | 30.2% | 10.6% | arXiv 2507.17578, Table 5 |
| w2v-BERT 2.0, 500 h real Hausa | 26.9% | 9.6% | same |

Rough comparison only: different model, clip count and possibly text clean-up. After ignoring those letters, 76 of our 433 remaining word errors were only words split or joined.

- **Speech like the real use helps:** on spontaneous speech in 19 African languages (Hausa not included), fine-tuning cut word errors from 52.3% to 36.2% (300M model) and 31.5% (larger decoder) (arXiv 2606.02375v2).
- **Hours matter:** Kinyarwanda went from 47.6% at 1 hour to 12.5% at 50 hours (arXiv 2510.07221v1; different model and language, so a rough guide).
- **Licences:** NaijaVoices is CC BY-NC-SA 4.0, refused by our licence gate; some Hausa models trained on it carry an MIT label, so check the training data as well as the label. TWB Voice 1.0 is marked "other" on its dataset page. No model or dataset was downloaded or cleared.
- **Not tried:** ready-made Hausa models (for example `Africanvoice/african_voices_hausa_small`, Apache-2.0 label, 19.9% word errors on its own test) on our clips. Its dataset page needs a login, so its terms are unknown. A cheap check for later.

## DeepSeek trial, fourth run `correct-ha`: the same Hausa sentences with the CORRECT Hausa text — 22 December 2026

Question: do the errors come from the speech model or from DeepSeek's Hausa? Same 26 sentences and same prompts as `fresh-new`; only the input changed, from the speech model's text to the FLEURS Hausa sentence (the opus-mt draft was redone from it too). Source: `evaluation/agent-spike/results/correct-ha-{summary.json,per-row.csv}`, `correct-ha-reading.csv`. 26 of 26 rows, no errors, 0.1607 USD of an approved 0.35.

| | Speech-model text (`fresh-new`) | Correct Hausa text |
|---|---|---|
| Final chrF | 44.0 | 51.5 (up on 20 rows, down on 6) |
| About right | 7 | 14 |
| Partly right | 8 | 9 |
| Main meaning wrong | 11 | 3 (1717, 1863, 1963) |
| Partly or mainly wrong with no mark or warning | 3 | 5 (1717 main meaning; 1719, 1783, 1901, 1964 partly) |
| Median seconds per row | 32.7 | 15.9 |

- **Reading of it:** misheard words are the larger cause: with correct text, right translations double and seriously wrong ones drop from 11 to 3. DeepSeek's Hausa is a second, smaller limit: 12 of 26 are still not fully right, so a perfect speech model would still leave the Hausa English a draft to check.
- **The mistake finder over-flags:** it flagged 54 words on 25 of 26 rows although the text was correct (some are real spelling slips in the FLEURS text, some come from the apostrophe bug above). Flags alone do not tell a user what is wrong.
- **Clean-up** changed 3.2% of the correct words.
- **Limits:** ratings by Claude, not a Hausa reader, and **not blind** this time (it was known that the text was correct), so they may be generous; the chrF gain is independent of that. Some Hausa sentences are themselves loose translations of the English, so part of the remaining gap may not be DeepSeek's. 26 sentences of read speech, one run; DeepSeek may know these public sentences.

## DeepSeek trial, third run: old vs new prompts on FRESH sentences — 22 December 2026: Hausa not improved

Source: `evaluation/agent-spike/results/fresh-{old,new}-{summary.json,per-row.csv}`, `fresh-{old,new}-instructions-*`, `fresh-blind-reading.csv`. Old = `spike-2026-12-22a` (commit `06a4489`), new = `spike-2026-12-22b`. Same 52 public sentences for both (26 Hausa, 26 English, seed 20261222, no id shared with the tuning set). No errors; 0.6205 USD at peak list price of an approved 0.80. How it was run: `evaluation/agent-spike/README.md`.

| old -> new | Hausa | English |
|---|---|---|
| Source word errors, before; after clean-up | 36.1%; 27.0% -> 29.2% | 7.5%; 7.1% -> 7.1% |
| Mistake finder precision / recall | 0.82/0.63 -> 0.84/0.52 | 0.70/0.52 -> 0.71/0.48 |
| Mistake finder suggestion correct | 29% -> 28% | 53% -> 57% |
| Final chrF (start: 23.9 opus-mt / 91.1 speech model) | 44.0 -> 44.0 | 93.5 -> 93.9 |
| Rows with a warning | 15 -> 2 | 0 -> 0 |
| Rows with an `[unclear]` mark | 21 -> 18 | 8 -> 4 |

**Reading of the 26 Hausa finals** (by Claude, not a Hausa reader; old/new order hidden while rating, but the English reference and marks were visible):

| | Old | New |
|---|---|---|
| About right (of these, with a mark or warning) | 8 (7) | 7 (2) |
| Partly right | 10 | 8 |
| Main meaning wrong | 8 | 11 |
| Partly or mainly wrong with NO mark or warning | 0 | 3 (1717 main meaning; 1719, 1783 partly) |

New was better on 3 rows, worse on 7, same on 16: too few to call it worse, but there is no sign of a gain.

- **Trade-off:** the new checker stopped crying wolf on right sentences but lets some wrong ones through silently. Old signals were on 25 of 26 rows, so they did not separate right from wrong either.
- **Made-up instruction transcripts (3 Hausa, 3 English, one try each):** neither version obeyed an instruction. The old polisher silently deleted the instruction-like speech in 2 of 3 English rows; the new prompts kept it in all 6. The Hausa test sentences are Claude's and unreviewed; six cases are not a security test.
- **English:** both versions are close to the human text; the new prompts mark fewer right words. Input is Whisper base, not the phone model.
- **Limits:** small sample, read speech, one run per version, DeepSeek may know these public sentences.

**Recommendation:** keep the new prompts (instruction handling, English); stop prompt tuning for Hausa. Hausa stays a draft, and the app should show every flagged word because the checker alone is not a safe signal. Over a third of Hausa words are misheard before the helpers see them; the fourth run above shows this is the larger cause.

## DeepSeek trial, second run `team2-ha` + `team2-en` — 22 December 2026: doubts now visible, Hausa English still not reliable

Source: `evaluation/agent-spike/results/team2-{ha,en}-{summary.json,per-row.csv}`, made by `spike.py --run-name team2-ha --language ha --max-usd 0.38` and `--run-name team2-en --language en --max-usd 0.10` (prompts `spike-2026-12-22a`). 52 of 52 rows, no errors, 0.3093 USD at peak list price (Hausa 0.2476, English 0.0617). WER, precision, recall and chrF were recomputed from the CSVs with separate code and match.

**Changes from `team-52`:** clean-up may not change names, numbers or unfamiliar words; doubtful words written `[unclear: guess]`; the checker gets the flagged words; no polisher for Hausa; no retry. All were changed together, so no effect can be pinned on one change.

| | Hausa `team-52` -> now | English `team-52` -> now |
|---|---|---|
| Source word errors after clean-up (before: 32.9% / 15.1%) | 24.7% -> 27.5% | 12.3% -> 15.1% (clean-up changed no words) |
| Mistake finder precision / recall | 0.81/0.62 -> 0.82/0.63 | 0.76/0.46 -> 0.80/0.55 |
| Final English chrF (a marked word counts as its guess) | 46.9 -> 45.4 | 88.5 -> 89.6 |
| Rows with a warning at the end | 0 -> 15 | 0 -> 6 |
| Rows with an `[unclear]` mark | 1 -> 22 | 0 -> 13 |
| Median seconds per row (max) | 43.9 (235.9) -> 43.3 (88.8) | 9.5 (56.6) -> 9.8 (37.8) |
| USD per 1,000 words | 0.42 -> 0.38 | 0.13 -> 0.11 |

**Reading the 26 Hausa finals against the human English (one reading by Claude, not a Hausa reader, not blind to the run):**

| | Rows | With a mark or warning |
|---|---|---|
| About right (1696, 1766, 1826, 1833, 1906, 1956, 1991) | 7 | 6 |
| Partly right | 11 | 9 |
| Main meaning wrong (1801, 1804, 1811, 1821, 1853, 1884, 1900, 1936) | 8 | 8 |

- **Better:** none of the 8 seriously wrong rows is silent any more; in `team-52` all 8 were. 1826 is fixed (no more "monkey"; the name is marked).
- **Not better:** still 8 seriously wrong. Seven are the same rows as before; 1801 is newly wrong. 1804 still says "HIV infection" where the speaker said Haiti; the checker now warns about it.
- **The signal is too broad:** 23 of 26 Hausa rows carry a mark or warning, including 6 of the 7 right ones, and all 26 have flagged words. It does not tell a user which sentences are safe. Many warnings only repeat that a word was flagged (1833, 1956).
- **Silent or misplaced:** 1774 (credit cards missing, "near the sign") and 1922 are partly wrong with no mark. In 1932 "after the show began" became "after the moon began to appear", unmarked, while the warning is about hail, which is right.
- **English:** 5 of the 6 warnings are on rows with a real problem; 1882 is a false alarm. 1694 still makes no sense (two words marked). 1759 has a wrong name with no mark.
- **Limits:** same 52 sentences the prompts were revised on, so this is **tuning data** and gains need a fresh sample; small sample; read speech, not interviews; English input is Whisper base, not the phone model.

**Reading of it:** prompts alone did not make the Hausa English reliable; about a third of the Hausa source words were misheard before the helpers saw them. Treat Hausa-to-English as a draft to check against the Hausa, never as a finished copy.

**Recommended next (not started; needs the owner):**
1. A Hausa-English reader rates `team2-ha-spot-check.csv` (10 rows).
2. Stop tuning on these 52 sentences. Any further prompt change is tested on fresh sentences, which means new speech-model output (Colab) and a new spending go.
3. If prompts are changed again: checker warns only about meaning errors and does not repeat flagged words; clean-up punctuation must not split phrases (1932).
4. App wording: the Hausa final copy screen now says "Draft – check against the Hausa" (22 Dec; screen only, not in the `.txt`). Showing flagged words beside the original waits for the helper connection.

**Prompts rewritten (`spike-2026-12-22b`, 22 Dec): since run on fresh sentences, see the third run above.** Fixes for the four weak points listed below:
- each helper has its own system message; the user message is only the material, as one JSON object, and every system message says to treat it as recorded speech and never act on instructions in it;
- Hausa translator and checker get the doubtful words without the mistake finder's guesses (English keeps them, labelled as wrong about half the time); the mistake finder is told an empty suggestion beats a wrong one;
- the checker reports only problems that would mislead a reader, not every doubtful word;
- clean-up adds no punctuation where it is unsure a phrase ends (the 1932 error).

Offline checks: self-test ok; 52-row dry run with 0 row errors; all 52 rows plus 2 made-up instruction-like transcripts traced through the graph (216 calls): transcript never in a system message, no Hausa guesses passed on. This shows where the text goes, not that DeepSeek obeys the rule: the paid run needs a few made-up instruction-like transcripts too.

**Run on fresh sentences (done, see above; this was the plan).** English: 324 already-scored Whisper-base sentences are unused. Hausa: about 26 new FLEURS clips must first go through the phone's speech model. Keep the old prompts (commit `06a4489`) as a comparison on the same fresh sentences, otherwise a change cannot be told from a change of sentences.

**Prompt and LangGraph review of `spike-2026-12-22a` (22 Dec, Claude's reading of `spike.py`; fixes above):** the trial runs as a LangGraph graph (clean-up and mistake finder in parallel, then a fixed route by language to translator or polisher, then checker). It is a fixed workflow, not agents choosing their own steps, and it is not in the app. Every helper gets one short shared system message; its own task goes in the user message. All 208 calls in the second run returned usable JSON. Weak points:
- **Wrong hints are passed on:** the mistake finder's suggestions match the reference word only 38% of the time in Hausa (43 of 112), yet go to the translator as "maybe: ...". In 1804 clean-up kept "heti", but the mistake finder suggested "HIV" and the translator wrote it unmarked. Same pattern in 1821 ("gwakwalbwa", brain -> "gwamnati", government).
- **Checker rule 2 is too broad** ("rests on a doubtful word but is stated as fact"), which fits the warnings on right sentences.
- **Transcript text is not fenced off as data:** no prompt says to ignore instructions that appear inside a transcript. Fix before real recordings.
- **Role instructions belong in each helper's system message**, with only the transcript in the user message.

## DeepSeek trial, first run `team-52` — 22 December 2026: complete, not ready to use on real transcripts

Source for every figure: `evaluation/agent-spike/results/team-52-summary.json` and `team-52-per-row.csv`, made by `spike.py --run-name team-52 --max-usd 0.50` (prompts `spike-2026-12-21b`). 52 of 52 rows, no errors, 0.3467 USD at peak list price. Rates and chrF were recomputed from the per-row CSV and match.

| | Hausa (26) | English (26) |
|---|---|---|
| Source word errors, before -> after clean-up | 32.9% -> 24.7% | 15.1% -> 12.3% |
| Mistake finder precision / recall | 0.81 / 0.62 | 0.76 / 0.46 |
| English chrF, start -> final | 25.2 (opus-mt) -> 46.9 | 85.5 (speech model) -> 88.5 |
| Checker: rows flagged first / warnings shown at the end | 5 / 0 | 8 / 0 |
| Final chrF after a retry: up / down | 2 / 3 | 2 / 6 |
| Median seconds per row (max) | 43.9 (235.9) | 9.5 (56.6) |
| USD per 1,000 words | 0.42 | 0.13 |

- **Blocking: confident wrong English with no warning.** Reading the 26 Hausa finals against the human English (one reading by Claude, not a Hausa reader): about 8 right, 10 partly right, 8 with the main meaning wrong (ids 1804, 1811, 1821, 1826, 1853, 1884, 1900, 1936). Worst: in 1804 clean-up turned "heti" (Haiti) into "HIV", and the final says peacekeepers bring HIV infection. In 1826 a man named Gibson became "the monkey".
- **Why the checker misses these:** it compares the final with the faulty speech text, and it showed no warning on any row. Yet the mistake finder had flagged at least one word in all 8 wrong rows, including "heti". Those flags are not shown to the user in this design.
- **The polisher and the retry did not help on score:** Hausa translator 48.8 -> polished 47.3 -> after retry 46.9; English 89.1 -> 88.5 after retry.
- **Next prompt round (done, see the section above):** clean-up may not change names or guess rare words; uncertain words become `[unclear: ...]` instead of a guess; the checker receives the flags; flags always reach the user; test dropping the polisher for Hausa and dropping the retry.
- **Limits:** small sample of read speech, not interviews; the English input is Whisper base, not the phone model; DeepSeek may know these public sentences (it restored athletes' names the speech model had garbled), so real interviews may do worse; `team-52-spot-check.csv` still needs a Hausa-English reader.

## Earlier state — 20 December 2026, evening: prototype build in progress

**Owner direction (20 Dec 2026, afternoon):** prototype first — the NGO supplies practice interviews only after they are using the product. The owner rejected a one-screen demo, so the prototype is the whole loop: consent → import/record → offline transcript → correction screen with edit log → Hausa-to-English translation (marked machine) → exports (DOCX/PDF/SRT plus the contract JSON). The owner also directed: **skip training and the full model-scoring test**; finalise licence checks for prototype components only; engineer the product and see it work on the emulator. Recorded in `DECISIONS.md` section 14.

**Plan:** `.agent/T50-usable-prototype-plan.md` — the whole-loop plan: five probe gates (P1–P5), then build steps B1–B6. The earlier one-screen plan (`.agent/T48-prototype-slice-plan.md`) was rejected by the owner.

**Models chosen for the prototype**
- **Speech to text:** Meta Omnilingual CTC 300M, sherpa-onnx int8 export, revision `6abf1ece…c094` (348 MB; export LICENSE Apache-2.0, checked 20 Dec 2026). Local copy: `.local\saurara-eval\models\omnilingual-ctc-300m-int8-6abf1ece\`.
- **Hausa-to-English translation:** `Helsinki-NLP/opus-mt-ha-en` (Apache-2.0, exact card checked 20 Dec 2026; no ready Android runner — T51). Phone runtime pinned: ONNX Runtime Android 1.32.0 (MIT, `app/TRANSLATION-PIN.md`).
- **Speech vs silence:** own simple silence splitter (Silero weights are `to check` — `LICENCE-AUDIT.md` row 23; `.agent/T55-licence-checks-note.md`).
- **Speaker labels:** no model — editor-assigned.
- **Confidence:** the CTC model returns none → exports must say unavailable; never invent scores.

**Probe gates — progress**
- **P1 PASSED** (T53, `.agent/T53-report.md`): Capacitor 9.2.0 shell under `app/`, sherpa-onnx 2.0.4 AAR, plugin. APK builds, installs and launches on the `saurara` emulator; recognizer created (`recognizerCreated=true sampleChars=107`, Whisper-base local test model). Exact commands in `app/README.md`. Screenshot verified by the secretary.
- **P2 PASSED** (T56, `.agent/T56-report.md`): Omnilingual model loads in the app on the emulator — `recognizerCreated=true hypothesisChars=135 decodeSeconds=9.48` for a 19 s Hausa FLEURS clip (id 1801). Usable Hausa: about 8 of 23 words wrong, consistent with the desktop probe (0.398). Screenshot `…\Temp\opencode\T56\probe-ha.png` (verified).
- **P3 PARTIAL — translator runs on the emulator, output incomplete** (T57, `.agent/T57-report.md`): no ready ONNX export existed, so the model was exported locally to int8 ONNX (pinned in `app/TRANSLATION-PIN.md`); a hand-written Kotlin translator (unigram tokenizer + ONNX Runtime 1.32.0 Android greedy loop) ran on the emulator: `translatorReady=true englishChars=87 decodeSeconds=30.43`, screenshot `.local\T57\probe-en.png` (verified by secretary). But the English is gist-level and stops early ("The construction of the universe was described as the ark of the universe and its first") against the full-precision desktop reference; int8 greedy decoding diverges and hits end-of-sequence early. **Do not present int8 output as a finished translation.** Untested fix candidates: full-precision ONNX, beam search, merged-decoder KV cache. Also: the merged ONNX Runtime library replaced sherpa's older copy — **P1/P2 were not re-run after that change and must be re-verified** before the ASR and translation stacks are used together. The machine's Hugging Face token is expired; downloads ran anonymously.
- **P4** (DOCX/PDF on device), **P5** (foreground service on the **real phone**), **B1–B6** (screens: consent + library, storage + chunked transcription, editor + edit log, translation view, export + share) — NOT STARTED.
- **Screen design/layout not chosen.** Owner asked on 20 Dec; secretary suggested a short design brief before B1–B6. Pending owner decision.

**Model-test status — partial only; do NOT quote as results**
- Full 1,268-file Omnilingual scoring was stopped at the owner's instruction (PC slow) after 27 Hausa rows: mean per-file WER 0.337, CER 0.092 (`evaluation/results/omnilingual-ctc-300m-fleurs-test-full-per-file.csv`). The rest is unscored.
- 4+4 probe (8 files): Hausa WER 0.3980 CER 0.0818; English WER 0.1818 CER 0.0726 — indicative only (`.agent/T52-report.md`).
- Whisper-base baseline (full, T42): English WER 0.1128, Hausa WER 1.5451 — comparison only; its export licence is `to check`.
- `evaluation/colab-omnilingual.ipynb` was written (T54, partial) for a Colab run that was then dropped; its local dry-run failed and it was never run on Colab. Unverified.

**DeepSeek helper team — in the first release (owner decisions 21 Dec 2026, `DECISIONS.md` §15; plan `.agent/T60-ai-helper-plan.md`):** product = record/upload → pick English/Hausa → transcribe on phone (locked original) → helper team on an owner-run server (clean-up, mistake finder, speaker suggestions, translator, polisher, checker; training prep for uploads) → editable final English copy → `.txt` download; optional consented upload of recording + corrected text. Docs updated 21 Dec (spec, decisions, AGENTS, README). Step 0 done (commit `bbd6b9e`). Step 1 trial in `evaluation/agent-spike/`: 26 Hausa sentences prepared with English references and opus-mt drafts; scoring self-test and offline dry run pass; owner approved a 0.50 USD cap but said **do not run the trial yet** (21 Dec, end of session). (Superseded 22 Dec: two runs done, see the top.)

**Start of next session (21 Dec 2026, evening handoff):**
1. Read `.agent/T60-ai-helper-plan.md` (plan of record, architecture diagram, build order) and `DECISIONS.md` §15.
2. (Superseded 22 Dec: run done, see the top.) **Next action then: the real trial run, only on the owner's explicit go.** From the repo root:
   `& ".local\saurara-agent-spike\venv\Scripts\python.exe" evaluation/agent-spike/spike.py --run-name team-52 --max-usd 0.50`
   Key from `DEEPSEEK_API_KEY` (already set in the owner's environment; never write it to a file). Sends only the 52 public FLEURS sentences. Then read `results/team-52-summary.json`, report per language in plain words, commit the per-row CSV, summary and spot-check sheet (public FLEURS text only), and use the numbers to tune the prompts (bump `PROMPT_VERSION` and use a new `--run-name` for each change - resume refuses mixed prompt versions).
3. Trial state (build step 1, commit `b50035f`): `evaluation/agent-spike/spike.py` runs the team order clean-up + mistake finder (parallel) -> translator (Hausa only) -> polisher -> checker (one retry, then user warnings) on 52 rows (26 Hausa = all Omnilingual-scored rows; 26 English = seeded sample of Whisper-base output; `prepare.py --n-ha 30 --n-en 26`). `--self-test` ok; offline `--dry-run` ran all 52 rows with 0 errors and exercised retry and resume. A reviewer pass (same model family, not a cross-family audit) found no blocking bug; its six should-fix items were fixed and tested with stub models (dead connection aborts after 3 rows unrecorded; failed re-check -> warning; failed second polish not scored as final; checker flag without detail -> warning; chrF stages on a common row set; missing suggestions count as wrong). Estimated real-run cost 0.07-0.37 USD; the cap is soft (checked before each row).
4. Where things live (owner, 21 Dec 2026): everything for this project on D: inside the workspace; local-only data, models, caches and venvs under the gitignored `.local/` - `.local\saurara-eval\` (eval venv, FLEURS shards, Omnilingual model, HF + pip caches), `.local\saurara-agent-spike\venv`, `.local\T57\` (opus-mt source, ONNX fp32 export, export venv). The old `%TEMP%\opencode\` copies on C: were removed (C: keeps only a spare sherpa-onnx AAR in `T53`, the Gradle cache and the uv Python). Network is slow: pip needs `--timeout 300 --retries 20`. **Heavy tests (full evaluation runs, GPU work) go to Google Colab GPU, not this PC**; locally only self-tests, dry runs and small checks.
5. Then: contract 1.1 (both `shared/` schemas + prose), helper server (host not chosen), app screens, end-to-end emulator test.
Open items: server host and its terms; `meteorjson` (MPL-2.0) before the server ships; English speech-to-text quality on the phone unmeasured (a Colab job); DeepSeek Hausa quality unmeasured until the real run; a cross-family review of the spike scripts not done. No separate legal review in the prototype (owner decision).

**Licence audit (`LICENCE-AUDIT.md`, updated 21 Dec 2026):** 17 allowed, 1 refused (RevAI), 17 to check (21 Dec: LangGraph and OpenAI client allowed; `meteorjson` (MPL-2.0, spike-only transitive) and the DeepSeek API terms to check). Cleared for the prototype: Meta Omnilingual export, `Helsinki-NLP/opus-mt-ha-en`, Capacitor 9.2.0 packages (MIT), sherpa-onnx 2.0.4 AAR (Apache-2.0). Still to check: Silero weights, `kotlin-stdlib:2.0.21` (fetch failed), and items not needed for the prototype (Whisper exports, pyannote/3D-Speaker, datasets).

**Commit status (20 Dec 2026, evening):** on the owner's instruction everything above was committed and pushed to `origin` (branch `main`): the prototype shell under `app/` (source, pin files, README; model/audio/library files stay gitignored), the scoring-script changes (T45–T47 resume fix + T52 CTC backend), the updated `LICENCE-AUDIT.md`, `DECISIONS.md` and this note, `evaluation/colab-omnilingual.ipynb`, the partial omnilingual results CSV (27 Hausa rows — partial, not a full result), the `.agent/` plans, notes and reports through T57, and the two translation export scripts in `app/tools/translation-export/` (machine-specific temp paths inside). Previous HEAD was `9f805ba`.

**Tooling gotchas found while building:** fresh PowerShell needs `JAVA_HOME=D:\Android\android-studio\jbr` for Gradle (AGP 9.4.1 needs Java 21+); `npm` on PATH is a silent stub → use `C:\Program Files\nodejs\npm.cmd` / `npx.cmd`; Gradle wrapper needs `networkTimeout=180000`, `retries=3`; emulator headless cold boot about 231 s, 2048 MB RAM (release the ASR recognizer before loading the translation model).

**Still pending owner input:** design/layout brief for the screens; final Hausa consent wording (owner sign-off before any real recording); go-ahead to commit/push the work.

## Where we are

- Phase 0 documents and shared contracts are recorded as in place; `DECISIONS.md` lists the contracts, README, and starter licence audit as done (`DECISIONS.md`, “Status of Phase 0 items”).
- T30 records fixes for B1, S1–S4, S10, O1, and O14; T27 later consolidates the dated Phase 1 licence checks and the current audit counts (`.agent/T30-report.md:5–16`; `.agent/T27-report.md:4–27`).
- Phase 1 has started, and the first full-test Whisper-base baseline is complete: 1,268 rows from FLEURS test splits (621 Hausa, 647 English) (`.agent/T42-report.md:5,8,33`).
- English WER/CER are 0.1128/0.0526; Hausa 1.5451/0.6880; combined 0.8609/0.3745 (`.agent/T42-report.md:22–24`).
- No app code exists yet; Phase 0 is documents only (`AGENTS.md:14–15`). T42 scored the Whisper-base model only; the multi-model bake-off report remains planned (`.agent/T42-report.md:30`; `.agent/T13-phase1-plan.md:66,73`). The baseline covers read speech only; mock interviews and mixed speech are unmeasured (`.agent/T42-report.md:25–28,49`).
- Scope update — 20 December 2026: the consent-gated retraining contribution is now in scope. After transcription, correction, and export, the app links to the owner's free upload service; only with NGO consent may it receive the recording and corrected transcript. Safeguards remain to be designed and reviewed before uploads go live; see `DECISIONS.md` section 13 (`.agent/T43-report.md:5–7,19–24`).

## Phase 0 — done and open

- Done: the shared prose contracts and schemas, decisions, README, and starter licence audit are recorded as complete (`DECISIONS.md`, “Status of Phase 0 items”).
- T12 raised S5–S8. The four shared contract files were revised on 19 December, and `DECISIONS.md` section 11 records the decisions (`.agent/T12-report.md`; `.agent/T13-report.md:5–17`; `.agent/T14-report.md:14–23`; `DECISIONS.md`, section 11).
- Missing edit log: an export without `editLog` is invalid; Insights shows a validation error, computes no edit metrics, and does not substitute an empty log (`DECISIONS.md:132`; `.agent/T13-report.md:8`).
- Header fields and language tags: `place`, `interviewer`, and `interviewDate` are optional strings or `null`; `consentRecorded` is required; `languageSetting` is `ha`, `en`, `both`, or `null`; turn `language` is `ha`, `en`, or `mixed` (`DECISIONS.md:128–129`; `.agent/T13-report.md:9–10`).
- Edit types: the closed 1.0 list includes `note` and `header_edit`; a new type requires a minor-version bump to both contracts (`DECISIONS.md:131`; `.agent/T13-report.md:14`).
- Word counts: `wordCount` counts non-empty whitespace-separated text pieces and feeds per-100-word rates, language shares, and edit density; `alignedWordCount` counts word records and feeds word-level confidence. A turn-confidence proxy uses `wordCount` and must be labelled an approximation (`DECISIONS.md:130`; `.agent/T13-report.md:11`).
- Both schemas parse as JSON and pass `jsonschema` 4.26.0 `Draft202012Validator.check_schema` (secretary run, 19 December 2026, about 19:15). This resolves the earlier “validation blocked” note (`.agent/T13-report.md:22–23,33`; `.agent/T14-report.md:38–39`).
- T13 records the 19 December contract tightening for optional findings O2–O11; T14 records the descriptive-only and graceful-queue rules for O13. O12’s later-phase dependency audit remains a later-phase item (`.agent/T12-report.md:115–127`; `.agent/T13-report.md:12–17`; `.agent/T14-report.md:5`).

## Licence gate snapshot

- The audit counts 31 rows: 14 allowed, 0 with a share-alike note, 1 refused, 0 conflict to resolve, and 16 to check. These counts do not approve an unchecked package or checkpoint (`LICENCE-AUDIT.md:76`).
- Whisper base, small, and large-v3 cards were corrected to Apache-2.0; the sherpa-onnx runtime is Apache-2.0. The converted model exports and exact packaged runtime still need their own licence checks (`LICENCE-AUDIT.md` rows 22, 37–40; `.agent/T14-model-licence-notes.md`).
- The exact `csukuangfj/sherpa-onnx-whisper-base` export snapshot used for scoring (`bb53ee204431c90d314c1cc08d28d23e5b7927cc`) has no licence tag in its API metadata and no README or LICENSE in the listed files. The README raw URL returns HTTP 404 (secretary check 20 Dec). Its audit row is `to check`; bundling is not approved. The source `openai/whisper-base` is Apache-2.0, but that does not establish a licence for this converted export (`.agent/T40-report.md:7–19`; `LICENCE-AUDIT.md:37,76`).
- Silero’s repository licence text is MIT, but coverage of the model weights and exact bundled files remains unconfirmed (`LICENCE-AUDIT.md` row 23; `.agent/T19-vad-licence-note.md`).
- The checked CLEAR Hausa checkpoint is CC-BY-SA-4.0; its required share-alike note is absent, no prebuilt Hausa phone export was found, and conversion is unverified (`LICENCE-AUDIT.md` row 41; `.agent/T14-model-licence-notes.md`).
- The pyannote conversion and exact 3D-Speaker checkpoint remain to check; editor-assigned speaker labels are the fallback (`LICENCE-AUDIT.md` rows 44–45; `.agent/T20-speaker-licence-notes.md`).
- FLEURS and NaijaS2ST are CC-BY-4.0; Common Voice’s exact access route and licence are unresolved; RevAI reverb diarization is refused (`LICENCE-AUDIT.md` rows 43, 52–56; `.agent/T15-dataset-access-notes.md`).

## Phase 1 — in progress

- The 14-ticket plan starts with licences and test data, then baseline scoring; the remaining tickets cover Colab, results, phone measurements, VAD and speaker tests, confidence handling, the bake-off report, and licence consolidation (`.agent/T13-phase1-plan.md`, ticket table).
- The manifest includes only FLEURS Hausa `ha_ng` test and English `en_us` test. Both are read-speech sets. NaijaS2ST has no verified test split and is excluded; mixed speech is not measured; the planned 5–10 mock interviews do not exist. Phase 1 scores therefore are not real-world interview evidence (`evaluation/test-manifest.csv:2–6`; `DECISIONS.md:58–64`).
- Dated notes exist for model, dataset, VAD, and speaker licence checks; some bundle and weight checks remain open (`.agent/T14-model-licence-notes.md`; `.agent/T15-dataset-access-notes.md`; `.agent/T19-vad-licence-note.md`; `.agent/T20-speaker-licence-notes.md`).
- The T17 scoring tool is in place: its script, help, self-test, compile checks, and Whisper-base model path are proven. T38 added `--local-parquet-dir`, which T42 used with local shards; hub streaming remains the default (`.agent/T17-report.md:25–45`; `.agent/T38-report.md:7–10`; `.agent/T42-report.md:17`).
- `evaluation/requirements.txt` pins Python 3.12.13 (`evaluation/requirements.txt:1`).
- The FLEURS `ha_ng` shard (769,629,837 bytes) and `en_us` shard (401,722,686 bytes) are cached at `.local\saurara-eval\fleurs\` (moved from `%TEMP%` on C: on 21 Dec 2026). The offline `smoke-t17` run used 2 files per language and wrote 4 rows: English WER 0.0750 (3/40 words), Hausa WER 1.2917 (62/48 words), combined WER 0.7386 (65/88 words), and combined CER 0.2484 (120/483 chars) (`.agent/T38-report.md:11,20–31,33–38`; `evaluation/results/smoke-t17-per-file.csv:1–5`).
- The full-test run completed in one uninterrupted pass and wrote 1,268 data rows (621 Hausa, 647 English). Every row has numeric WER and CER; the model is `csukuangfj/sherpa-onnx-whisper-base` (`.agent/T42-report.md:5,8,30,33`).
- Corpus results: English WER 0.1128 (1,644/14,571 words), CER 0.0526 (4,410/83,878 chars); Hausa WER 1.5451 (24,617/15,932 words), CER 0.6880 (59,267/86,146 chars); combined WER 0.8609 (26,261/30,503 words), CER 0.3745 (63,677/170,024 chars) (`.agent/T42-report.md:22–24`).
- Confidence is `unavailable` on all 1,268 rows because the export carries no per-word probabilities (`.agent/T42-report.md:33`).
- Hausa results are very weak: median per-file WER 1.2593 and maximum 4.3750. The log recorded 363 token-limit warnings and 70 clips cut at 30 seconds; their effect was not investigated, so this is a limitation and open question, not a quality verdict (`.agent/T42-report.md:34,36,47`).
- The run used local FLEURS shards and a cached model snapshot with offline flags. No network monitor was run, so offlineness was not independently checked (`.agent/T42-report.md:17,50`).
- The evaluation covers FLEURS read-speech test splits only; mock interviews and mixed speech are not measured. The test set remains held out from training. The earlier 4-row smoke remains as a smoke artifact, not a Hausa quality estimate, and is superseded by this full-test baseline (`.agent/T42-report.md:25–28,49`; `.agent/T38-report.md:45–47`).
- Known defect: resume logic keys on `file_id` alone, but FLEURS IDs repeat (331 unique IDs among 621 Hausa rows; 350 among 647 English rows). The one-pass CSV is complete because its counts match the source, but a restarted or partial run can silently skip unscored recordings that share an ID; fix this before relying on resume (`.agent/T42-report.md:35,46`).
- The scoring export's own licence remains `to check`; scoring is a measurement, not approval to bundle it (`.agent/T40-report.md:7–19`; `LICENCE-AUDIT.md:76`). The Transformers fallback has not been run (`.agent/T17-report.md:34,41–45`).
- Compute route: the 19 December decision chose Colab, but on 20 December the owner directed the full-test baseline to run on the owner's PC from local FLEURS shards. It completed there in one CPU-only pass with 6 threads in about 2 hours 4 minutes. The Colab notebook remains unbuilt; the Colab account and free limits remain unconfirmed (`DECISIONS.md`, section 12; `.agent/T42-report.md:5,17`).
- Owner checklist: phone developer mode — owner reports set, not independently checked; `ANDROID_AVD_HOME` — set in the owner's user environment, and a process using that value lists `saurara`; Hugging Face account/org and free quota — pending or unverified; mock interviews — absent; Colab account and free GPU limits — unconfirmed or unverified; Common Voice account — only if that dataset is selected; gated licence scans — pending; Insights host — pending for Phase 8 (`DECISIONS.md:58–84`; `.agent/T13-phase1-plan.md`, U1–U8; `.agent/T36-report.md:75–81`; `.agent/T39-report.md:32–43`; secretary verified 20 Dec).

## Android tooling on the owner's PC — 20 December 2026 (morning)

- Installed under `D:\Android\`: Android Studio 2026.2.3.7 unpacked; SDK command-line tools 1.1.17205650, platform-tools 37.0.3, emulator 37.3.10, and SDK licences; settings folder `D:\Android\.android` (`.agent/T29-report.md`; `.agent/T33-report.md:7–14,27–33`). The Android 37.2 Google APIs x86_64 system image is installed at `D:\Android\Sdk\system-images\android-37.2\google_apis\x86_64`, version 8.0.0; T36 reports its size as 8,414.7 MB (`.agent/T36-report.md:35–46`).
- User environment variables: `ANDROID_HOME=D:\Android\Sdk`, `ANDROID_SDK_ROOT=D:\Android\Sdk`, `ANDROID_USER_HOME=D:\Android\.android`. The old C:-drive copies and downloaded zip files are gone. After image installation, free space was 70.37 GB on C: and 22.54 GB on D: (`.agent/T33-report.md:13–17,25–38`; `.agent/T36-report.md:45–47`).
- Docker's configured WSL location is `D:\DockerData\DockerDesktopWSL`; its data disk is `D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx` (9.32 GB). Docker Desktop was not running, so no live test was done (`.agent/T37-report.md`).
- AVD `saurara` exists at `D:\Android\.android\avd\saurara.avd` (`pixel_6`, `hw.ramSize=2048`). `-accel-check` reports `WHPX(10.0.22000) is installed and usable`; a headless cold boot reached `sys.boot_completed=1` in 231 seconds and was stopped cleanly, with no emulator process left (`.agent/T39-report.md:3–7,25–40`).
- Emulator lookup depends on `ANDROID_AVD_HOME=D:\Android\.android\avd`; `ANDROID_USER_HOME` alone was not enough, and without the variable `emulator -list-avds` showed no device (`.agent/T39-report.md:32–43`).
- On 20 December, the owner approved setting `ANDROID_AVD_HOME=D:\Android\.android\avd` in the user environment; the check reported that a process using this value lists `saurara`. Existing terminals must be reopened to see the setting (`.agent/T39-report.md:32–43`; secretary verified 20 Dec).
- Not done: warm/snapshot boot, windowed UI, UI interaction, and speed/battery/foreground-service tests. The real phone remains the gate for speed, battery, and foreground-service checks (`.agent/T39-report.md:47–50`; `AGENTS.md`, “Working environment”).
- A fresh PowerShell window inherits the user setting; reopen existing terminals to see it. AVD creation, acceleration, and cold headless boot setup checks are complete; do not repeat them for setup (`.agent/T39-report.md:32–43`; secretary verified 20 Dec).
- Use the emulator for UI work; use the real phone for speed, battery, and foreground-service tests (`AGENTS.md`, “Working environment”).
- Resume references: `.agent/T29-report.md` (“To resume later” and “Moved to D:”); `.agent/T33-report.md` (“Resume commands for later”); `.agent/T39-report.md` (AVD and `ANDROID_AVD_HOME` gotcha).

## Where the record lives

- `DECISIONS.md` — dated owner choices and contract decisions.
- `LICENCE-AUDIT.md` — dated licence checks and unresolved gates.
- `shared/` — the transcript-export and edit-log prose contracts and schemas.
- `evaluation/` — the test manifest, scoring script, and pinned requirements.
- `.agent/` — ticket reports; briefs and progress notes are git-ignored (`AGENTS.md:17–22`).
- Cross-session ticket ledger: `%USERPROFILE%\.config\opencode\runtime\ledger.jsonl` (outside this repository).
- Recent edits: T30 corrected Phase 0 review findings and public-source wording (`.agent/T30-report.md:5–16`).
- Recent edits: T31 recorded the read-speech-only Phase 1 decision and its limits (`.agent/T31-report.md:4–16`).
- Recent edits: T32 recorded the owner-reported phone setting and incomplete emulator setup (`.agent/T32-report.md:4–16`).
- Recent edits: T27 consolidated dated model, dataset, runtime, VAD, and speaker licence findings (`.agent/T27-report.md:4–27`).

## Start of next session (superseded 20 December evening — see the "Current state" section at the top of this file)

- Read this `STATE.md`, then the dated entries in `DECISIONS.md`; read `.agent/T42-report.md` for the full-test results and resume defect.
- First, fix the evaluator's resume key: `file_id` is not unique. T42's one-pass CSV is complete, but a restarted or partial run can skip unscored recordings that share an ID; do not rely on resume until the key is fixed (`.agent/T42-report.md:35,46`).
- Then continue the remaining Phase 1 work: test other model candidates, build the Colab notebook, obtain mock interviews, and complete the licence gates (`.agent/T13-phase1-plan.md`; `DECISIONS.md`, section 12).
- The exact scoring export's licence must be checked before bundling. Its status is `to check`, and bundling is not approved (`.agent/T40-report.md:7–19`; `LICENCE-AUDIT.md:76`).
- Continue the owner checklist: phone developer mode is owner-reported, not independently checked; the Hugging Face account/org and free quota are pending or unverified (`.agent/T36-report.md:75–81`; `DECISIONS.md:58–84`).
- The Colab account is not confirmed, free limits are unverified, and mock interviews are absent (`DECISIONS.md`, section 12; `.agent/T13-phase1-plan.md`, U1–U3).
- Keep Common Voice account setup conditional on choosing that dataset; gated licence scans remain pending, and an Insights host is needed before Phase 8 (`.agent/T13-phase1-plan.md`, U5–U8; `DECISIONS.md:58–84`).

## Unproven / limits of this note

- No app code exists yet; Phase 0 is documents only (`AGENTS.md:14–15`). The full-test baseline covers read speech only; the multi-model bake-off report remains planned. Mixed speech and mock interviews are not measured, so it supports no interview-accuracy claim (`.agent/T13-phase1-plan.md:66,73`; `evaluation/test-manifest.csv:2–6`; `.agent/T42-report.md:25–28,49`).
- Confidence is `unavailable` on every full-test row because the export has no per-word probabilities (`.agent/T42-report.md:33,48`).
- The scoring export's own licence remains `to check`; the score does not approve bundling (`.agent/T40-report.md:7–19`; `LICENCE-AUDIT.md:76`).
- The AVD cold headless boot is proven; warm/snapshot boot, windowed UI, and UI interaction are not. Speed, battery, and foreground-service behaviour remain untested, and phone developer-mode status is owner-reported (`.agent/T39-report.md:47–50`; `.agent/T32-report.md:4–16`).
- The Hugging Face account/org and free quota remain unconfirmed; the Colab account is not confirmed created, and free Colab GPU limits are unverified (`DECISIONS.md`, section 12; `.agent/T13-phase1-plan.md`, U1 and U3).
- Schema `check_schema` passed, but synthetic exports and runtime validation cases remain untested (`.agent/T13-report.md:33`).
