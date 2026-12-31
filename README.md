# Saurara

**Record a Hausa interview. Correct it by ear. Hand in English.**

*Saurara* means "listen" in Hausa. NGO staff interview people in Hausa and must report in English. Saurara is an Android app for that job: the phone writes down what was said **without internet**, staff fix it while listening, and the corrected Hausa becomes an English draft with its guesses marked in yellow.

**[Download the Android app (406 MB, trial version)](https://github.com/batestguy/saurara-transcription-app/releases/download/v1.3.0/Saurara-1.3-arm64.apk)** · **[Watch the demo film (2 min 40 s)](https://cdn.jsdelivr.net/gh/batestguy/batestguy@main/media/saurara-demo.mp4)** · [Release notes](https://github.com/batestguy/saurara-transcription-app/releases/tag/v1.3.0)

[![Watch the demo film: staff listen to a part and correct the Hausa draft](docs/media/saurara-demo-poster.webp)](https://cdn.jsdelivr.net/gh/batestguy/batestguy@main/media/saurara-demo.mp4)

**Why it is different**

- **Made for Hausa first**, and the pages people read before they are recorded are in Hausa too.
- **The first draft is written on the phone.** No signal needed in the field, and the sound is not sent anywhere for it.
- **People stay in charge.** Every part can be heard again, fixed and ticked, and the machine's first version is kept.
- **Permission comes first.** Recording starts only after the person agrees; sharing for training is a second, separate yes.
- **It says how often it is wrong.** The test results are [below](#how-good-is-it).

## Screenshots

The real pages of version 1.3, in the browser version with public sample clips.

<p>
<img src="docs/media/opening.webp" width="24%" alt="The opening: moving yellow bars and the name Saurara on deep blue">
<img src="docs/media/rules.webp" width="24%" alt="The rules in Hausa, with two buttons: No, and I agree">
<img src="docs/media/recording.webp" width="24%" alt="Recording: a clock, bars that move with the sound, and Pause and Stop buttons">
<img src="docs/media/correct.webp" width="24%" alt="Correcting the Hausa draft: the open part has Play, Back 5 seconds, a speed button, the text to fix and a Checked tick">
</p>
<p>
<img src="docs/media/english.webp" width="24%" alt="The English copy, with a guessed word marked in yellow">
<img src="docs/media/finish.webp" width="24%" alt="The Finish page: Download corrected text, Send corrected text, Save the sound">
<img src="docs/media/upload.webp" width="24%" alt="Lower on the Finish page: Save the sound, Upload voice and corrected text, Delete">
<img src="docs/media/search.webp" width="24%" alt="Searching for karama finds ƙarama in a recording">
</p>

## Where it stands (31 December 2026)

| Part | State |
|---|---|
| Record or upload, pause, first draft, correction, English, search, download, send | Built; tested in a browser |
| Android app 1.3 | Built and signed for 64-bit phones with Android 8 or later (about 406 MB, speech model inside). **[Trial download](https://github.com/batestguy/saurara-transcription-app/releases/tag/v1.3.0).** 1.3 has not been tried on a real phone yet, so use it for practice recordings first |
| Online English helper | Online, opened only with an access code; one live sentence tested |
| Sharing checked parts for training | Online, opened only with an access code; tested with one public clip. No real recordings until deleting is settled: an old copy could still be opened with the store’s key minutes after it was deleted |
| Consent wording | Draft. A Hausa speaker has approved the new sentence about the sound (31 December 2026) |
| Speaker labels, mixed Hausa and English, Saurara Insights (summaries of many interviews) | Not started |

## What it does

1. **Agree first.** Before every recording the person reads the rules on the phone, in Hausa or English, or has them read aloud. Recording starts only when they tap to agree.
2. **Record or upload.** Pause and carry on when needed. Recording is built to go on with the screen off, and to save what it has if the app is cut off.
3. **Get a first draft.** A speech model on the phone writes the Hausa (or English) in parts of up to 30 seconds. This needs no internet.
4. **Correct it.** The draft reads as one document. Tap any part to hear it, slower if needed, type over mistakes and tick what is right. The model's first version is always kept.
5. **Make the English.** Four AI helpers clean up the text, look for mistakes, translate and check. Guesses are marked in yellow.
6. **Finish.** Download or send one text file with the English, the words as spoken, the times, and what was checked. If the people recorded were told so, staff can also save a copy of the sound.

### Every button on the Finish page

| Button | What it does | Needs |
|---|---|---|
| **Download corrected text** | Saves one text file where you choose | Nothing |
| **Send corrected text** | Sends the same file by WhatsApp, email or another app on the phone | Internet for most apps |
| **Save the sound** | Saves a sound file where you choose. Only for recordings agreed to under the new wording | Space: about 2 MB a minute |
| **Upload voice and corrected text** | Sends the checked parts you pick, over the internet, to a private store that teaches Saurara. Works in the phone app only | A second yes from the people recorded, an access code, internet |
| **Delete** | Deletes the sound and text from the phone. What was uploaded stays; to delete that too, do it first, under "Shared for training" | Nothing |

English is made on the English page, with **Make English copy** (access code and internet). **Search** on the first page looks in names, words and English, and finds ƙ, ɗ, ɓ and ƴ when you type plain letters.

## How it works

![On the phone, sound goes to the speech model, which writes the first draft, and staff listen and correct it. Only text goes to the online helper: clean-up and mistake finder, then translator, then checker. An English draft with guesses marked comes back to the staff.](docs/media/how-it-works.svg)

- **The sound stays with the staff, unless people choose to share it.** The app sends it nowhere by itself; staff can save a copy. For the English, only text is sent, to our helper and on to DeepSeek, and the consent words say so.
- **Sharing for training is a separate choice.** After a second yes, staff can send checked parts, sound and corrected text, to a private store to teach Saurara. They leave out parts with names, and can delete what they sent.
- **No key in the app.** The helper holds the DeepSeek key. Each organisation gets an access code with its own spending limit, and one limit covers all codes together.
- **Nothing said is stored or logged by the helper.** Its database holds a scrambled form of each code, the name it was given to, a request count and money spent.
- **No tracking** in the app.

## Tools that make it work

| Tool | Its job here |
|---|---|
| **sherpa-onnx** with ONNX Runtime | Runs the speech model inside the phone, with no internet |
| **Omnilingual** CTC 300M by Meta (compressed to 365 MB) | Turns Hausa or English speech into the first draft |
| **Capacitor** with **Kotlin** | Makes plain web pages into an Android app; Kotlin handles the microphone, pausing and recording with the screen off |
| **Cloudflare Workers** and **D1** | The small online helper: holds the DeepSeek key, checks access codes and keeps to a spending limit |
| **DeepSeek** | Four steps: clean up, find mistakes, translate, check |
| **LangGraph** | Used to design and test that team on the computer before it went online |
| **Hugging Face** | A private store for the voice parts people agree to share |
| **axe** | Checks the pages for people who use screen readers or keyboards |

The pages themselves are plain HTML, CSS and JavaScript with no build step.

## How good is it?

It makes mistakes, which is why people check every part. All figures are from [FLEURS](https://huggingface.co/datasets/google/fleurs), public clips of people reading aloud. Real interviews are likely to be harder, and none have been tested.

| Question | Result | Source |
|---|---|---|
| Hausa words wrong in the first draft | 34.5% (95% interval 30.3 to 39.1), 52 clips | [`selection.csv`](evaluation/agent-spike/results/selection.csv), [`fresh-selection.csv`](evaluation/agent-spike/results/fresh-selection.csv) |
| Hausa letters wrong in the first draft | 9.7%, same clips | same |
| English from the **uncorrected** draft, 26 sentences | 7 about right, 8 partly right, 11 main meaning wrong | [`fresh-blind-reading.csv`](evaluation/agent-spike/results/fresh-blind-reading.csv) |
| English from the **correct** Hausa, same 26 sentences | 14 about right, 9 partly right, 3 main meaning wrong | [`correct-ha-reading.csv`](evaluation/agent-spike/results/correct-ha-reading.csv) |

Correcting the Hausa first makes the English much better. The English was rated by an AI model (Claude) against the reference sentences, **not by a Hausa speaker**. Method and limits: [`evaluation/agent-spike/README.md`](evaluation/agent-spike/README.md) and [`STATE.md`](STATE.md).

## Try it or build it

**On a phone:** [download the trial version](https://github.com/batestguy/saurara-transcription-app/releases/tag/v1.3.0) (64-bit, Android 8 or later). Recording, the Hausa draft, correcting and sending work without a code. The English needs an access code: [ask for one](https://github.com/batestguy#contact).

**On a computer:** The browser version runs the same pages as the phone app. Commands for the browser version, the Android build and the online helper are in [`app/README.md`](app/README.md). The speech model (about 365 MB) and the speech engine are not in this repository; that page says which files are needed.

## What is in this repository

| Folder or file | What it holds |
|---|---|
| [`app/www/`](app/www) | The app's pages: plain HTML, CSS and JavaScript, no build step |
| [`app/android/`](app/android) | The Android app (Capacitor, Kotlin, sherpa-onnx) |
| [`app/helper-online/`](app/helper-online) | The online English helper and its tests |
| [`app/dev-server/`](app/dev-server) | The browser version, the drawn phone and the demo film maker |
| [`evaluation/`](evaluation) | Speech and translation tests, with results for each clip |
| [`shared/`](shared) | The planned file format that Saurara Insights will read |
| [`STATE.md`](STATE.md), [`DECISIONS.md`](DECISIONS.md), [`LICENCE-AUDIT.md`](LICENCE-AUDIT.md) | Progress, decisions and licence checks |

## Credits and licence

Made by JJMB Data Science Hub, Bauchi, Nigeria. The code is under [Apache 2.0](LICENSE).

Licences of everything inside the app: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). Built with [Omnilingual](https://huggingface.co/facebook/omniASR-CTC-300M) by Meta (Apache 2.0), [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) (Apache 2.0), [Capacitor](https://capacitorjs.com) (MIT) and DeepSeek. Test sentences and demo sound: FLEURS by Google, CC BY 4.0.

This repository holds no recordings, no real interviews, no model files and no keys.
