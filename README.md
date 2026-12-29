# Saurara

**An Android app that turns Hausa conversations into English text, checked by the people who were there.**

*Saurara* means "listen" in Hausa. The app is made for NGO staff who interview people in Hausa and have to report in English. The phone writes down what was said, staff correct it against the sound, and the corrected Hausa becomes English.

[![Watch the 2-minute demo: the Saurara app on a phone, with Hausa text being corrected](docs/media/saurara-demo-poster.webp)](https://cdn.jsdelivr.net/gh/batestguy/batestguy@main/media/saurara-demo.mp4)

**[Watch the demo (2 min)](https://cdn.jsdelivr.net/gh/batestguy/batestguy@main/media/saurara-demo.mp4)**. It was filmed in the browser version on a computer. The only sound is two short Hausa clips; everything else is explained on screen.

## Where it stands (29 December 2026)

| Part | State |
|---|---|
| Record or upload, first draft, correction, English, download | Built; tested in a browser |
| Android app 1.1 | Built and signed. **Not yet tried on a real phone**, so there is no public download |
| Online English helper | Online, opened only with an access code; one live sentence tested |
| Consent wording | Draft. The Hausa still needs a check by a Hausa speaker before any real interview |
| Speaker labels, mixed Hausa and English, Saurara Insights (summaries of many interviews) | Not started |

## What it does

1. **Ask first.** The app shows words to read aloud, in Hausa or English, before recording starts.
2. **Record or upload.** Recording is built to go on with the screen off, and to save what it has if the app is cut off.
3. **Get a first draft.** A speech model on the phone writes the Hausa (or English) in parts of up to 30 seconds. This needs no internet.
4. **Correct it.** Play any part, type over mistakes, tick what is right. The model's first version is always kept.
5. **Make the English.** Four AI helpers clean up the text, look for mistakes, translate and check. Guesses are marked in yellow.
6. **Download one text file** with the English, the words as spoken, the times, and what was checked.

<p>
<img src="docs/media/correct.webp" width="32%" alt="Correcting the Hausa draft: each part has a play button, a text box and a Checked tick">
<img src="docs/media/english.webp" width="32%" alt="The English copy, with one guessed phrase marked in yellow">
<img src="docs/media/inside.webp" width="32%" alt="The Inside page: sound, speech model and staff on the phone; only the corrected text goes out">
</p>

## How it works

![On the phone, sound goes to the speech model, which writes the first draft, and staff listen and correct it. Only text goes to the online helper: clean-up and mistake finder, then translator, then checker. An English draft with guesses marked comes back to the staff.](docs/media/how-it-works.svg)

- **The sound stays on the phone, unless people choose to share it.** For the English, only text is sent, to our helper and on to DeepSeek, and the consent words say so.
- **Sharing for training is a separate choice.** After a second yes, staff can send checked parts, sound and corrected text, to a private store to teach Saurara. They leave out parts with names, and can delete what they sent.
- **No key in the app.** The helper holds the DeepSeek key. Each organisation gets an access code with its own spending limit, and one limit covers all codes together.
- **Nothing said is stored or logged by the helper.** Its database holds a scrambled form of each code, the name it was given to, a request count and money spent.
- **No tracking** in the app.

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

The browser version runs the same pages as the phone app. Commands for the browser version, the Android build and the online helper are in [`app/README.md`](app/README.md). The speech model (about 365 MB) and the speech engine are not in this repository; that page says which files are needed.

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

Built with [Omnilingual](https://huggingface.co/facebook/omniASR-CTC-300M) by Meta (Apache 2.0), [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) (Apache 2.0), [Capacitor](https://capacitorjs.com) (MIT) and DeepSeek. Test sentences and demo sound: FLEURS by Google, CC BY 4.0.

This repository holds no recordings, no real interviews, no model files and no keys.
