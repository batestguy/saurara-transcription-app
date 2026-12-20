# Saurara — licence audit (starter)

Updated: 20 December 2026

19 December row updates: Whisper follows the Apache-2.0 correction in `AGENTS.md`; the w2v-BERT share-alike note is not yet written. The 20 December check found no licence stated in the Whisper-base sherpa export; its status remains `to check`.

Rows without a later dated source reflect the licence facts recorded in `AGENTS.md` as checked on 17 December 2026. Updated rows cite their exact source and check date. Planned uses and phases are taken from `Saurara.txt`. An entry marked `to check` is not approval to add that component.

## Licence rule

> Allowed: MIT, Apache 2.0, BSD, CC0, CC-BY. CC-BY-SA only with a share-alike note in the model card and licence audit. Refuse non-commercial, research-only, or custom user-cap licences. Check and date every model, dataset and library **before** adding it; record the licence per exact model card (some cards conflict with repo badges).

The project itself is under Apache 2.0, as stated by the root `LICENSE` file (lines 2–4).

For the tables below, `allowed` means the licence stated in the project facts is in the allowed group. It does not replace checking and dating the exact package, dataset or model card before use. `allowed with share-alike note` applies only when the required note is included in both the exact model card and this audit. `refused` means the project rule excludes the licence. `conflict to resolve` and `to check` mean do not add or use the item until the stated check is complete.

## App libraries

| Component | Planned use (phase) | Licence and check date | Status | Source | Note |
|---|---|---|---|---|---|
| Capacitor 9 | App framework (Phase 3) | to check — not stated in the project facts | to check | `Saurara.txt`, Phase 0 and Phase 3; `AGENTS.md`, App stack | Check the exact package and version before adding it. |
| sherpa-onnx runtime (`k2-fsa/sherpa-onnx`) | Speech engine and Android plugin (Phase 3) | Apache-2.0 (checked 19 Dec 2026) | allowed | [Repository LICENSE](https://raw.githubusercontent.com/k2-fsa/sherpa-onnx/master/LICENSE), accessed 19 Dec 2026 | The repository LICENSE states Apache-2.0. Pin the exact packaged version and AAR/JNI artefact licence at app scaffold time. |
| Silero VAD | Voice activity detection (Phases 1 and 3) | MIT (checked 19 Dec 2026) | allowed | [Repository LICENSE](https://raw.githubusercontent.com/snakers4/silero-vad/master/LICENSE) and [README](https://raw.githubusercontent.com/snakers4/silero-vad/master/README.md), both accessed 19 Dec 2026 | The LICENSE says MIT and names `Copyright (c) 2020-present Silero Team`. The README's `CC BY-NC 4.0` text is badge alt text; its image URL says MIT and its link points to the MIT LICENSE. Allowed on the shipped licence text. Confirm the exact bundled files at bundle time; whether MIT covers the model weights remains unconfirmed. |
| SQLite | Local database option (Phase 3) | to check — not stated in the project facts | to check | `Saurara.txt`, Phase 3; `AGENTS.md`, App stack | Check the exact library or implementation selected. |
| `@capacitor-community/sqlite` | Local database plugin (Phase 3) | to check — not stated in the project facts | to check | `Saurara.txt`, Phase 3; `AGENTS.md`, App stack | The project facts say it uses SQLCipher even when unencrypted; they do not state the plugin or SQLCipher licence. Check both if selected. |
| Ajv | Insights export validator (Phase 6) | MIT | allowed | `AGENTS.md`, Insights and ODK; `Saurara.txt`, Phase 6 | Check and date the exact package version before adding it. |
| Vega-Lite | Insights charts (Phase 8) | BSD-3 | allowed | `AGENTS.md`, Insights and ODK; `Saurara.txt`, Phase 8 | The project facts identify it as the only option verified for all planned chart types offline; check the exact version before use. |
| ECharts | Alternative Insights chart library (Phase 8) | Apache-2.0 | allowed | `AGENTS.md`, Insights and ODK; `Saurara.txt`, Phase 8 | The box-plot plugin caveat remains to be checked; check the exact library and any plugin before use. |
| Chart.js | Alternative Insights chart library (Phase 8) | MIT | allowed | `AGENTS.md`, Insights and ODK; `Saurara.txt`, Phase 8 | The box-plot plugin caveat remains to be checked; check the exact library and any plugin before use. |

## Speech models

The licence for each Whisper variant is listed separately. The exact source-model cards were checked on 19 December 2026; pin the checkpoint or revision and check each converted package before bundling.

| Component | Planned use (phase) | Licence and check date | Status | Source | Note |
|---|---|---|---|---|---|
| Whisper base | Speech recognition (Phase 1) | Source model: Apache-2.0 (checked 19 Dec 2026); sherpa export: no licence stated (checked 20 Dec 2026) | to check | [OpenAI model card raw README](https://huggingface.co/openai/whisper-base/raw/main/README.md), accessed 19 Dec 2026; [export API metadata](https://huggingface.co/api/models/csukuangfj/sherpa-onnx-whisper-base), accessed 20 Dec 2026; [export README](https://huggingface.co/csukuangfj/sherpa-onnx-whisper-base/raw/main/README.md), attempted 20 Dec 2026 but could not be fetched | The exact source card says `license: apache-2.0`. The export API reports SHA `bb53ee204431c90d314c1cc08d28d23e5b7927cc`, matching the checked snapshot; it has no `cardData` or licence tag and lists no README or LICENSE. Its README raw URL could not be fetched; no licence is stated in the export repo. Keep the converted package `to check`; the source-model licence does not establish the export licence. |
| Whisper small | Speech recognition (Phase 1) | Apache-2.0 (checked 19 Dec 2026) | allowed | [OpenAI model card raw README](https://huggingface.co/openai/whisper-small/raw/main/README.md), accessed 19 Dec 2026 | The exact card says `license: apache-2.0`. A sherpa-onnx export exists, but its own licence metadata was not read; check it before bundling. |
| Whisper large-v3 | Speech recognition; teacher option (Phase 1) | Apache-2.0 (checked 19 Dec 2026) | allowed | [OpenAI model card raw README](https://huggingface.co/openai/whisper-large-v3/raw/main/README.md), accessed 19 Dec 2026 | The exact card says `license: apache-2.0`. A sherpa-onnx export exists, but its own licence metadata was not read; check it before bundling. Its int8 size is listed in the project facts as unsuitable for the 4 GB phone. |
| Meta Omnilingual CTC 300M (`facebook/omniASR-CTC-300M`) | Speech recognition (Phase 1) | Apache-2.0 (checked 19 Dec 2026) | allowed | [Exact card raw README](https://huggingface.co/facebook/omniASR-CTC-300M/raw/main/README.md), accessed 19 Dec 2026 | The card says Apache-2.0 for the model and code; its CC-BY-4.0 dataset is a separate asset. A sherpa-onnx export exists, but its own licence metadata was not read; check it before bundling. |
| `CLEAR-Global/w2v-bert-2.0-clearglobal-hausa-asr-1.0.0` | Hausa speech recognition (Phase 1) | CC-BY-SA-4.0 (checked 19 Dec 2026; required share-alike note is absent from both the exact model card and this audit) | to check — share-alike note required first | [Exact card raw README](https://huggingface.co/CLEAR-Global/w2v-bert-2.0-clearglobal-hausa-asr-1.0.0/raw/main/README.md), accessed 19 Dec 2026 | Only this checkpoint was checked; “flagship” is not established by the note. Before use, add the required share-alike note to both the exact model card and this audit. No prebuilt Hausa sherpa export was found and conversion is unverified. The base model and other CLEAR checkpoints were not checked; TWB Voice remains a separate `to check` dataset. |
| `google/gemma-4-E2B` | Laptop or teacher option (Phase 1) | Apache-2.0 (checked 19 Dec 2026) | allowed | [Exact card raw README](https://huggingface.co/google/gemma-4-E2B/raw/main/README.md) and [linked Google licence page](https://ai.google.dev/gemma/docs/gemma_4_license), both accessed 19 Dec 2026 | The base card and linked publisher page state Apache-2.0. Phone path was not checked; retain as laptop/teacher only, not a phone candidate. The `-it` variant card was not read directly. |
| RevAI reverb diarization | Diarization candidate (Phase 1) | non-commercial | refused | `AGENTS.md`, Models, datasets, licences | Refused by the project rule; do not use. |
| `pyannote/segmentation-3.0` → `csukuangfj/sherpa-onnx-pyannote-segmentation-3-0` | Diarization candidate (Phase 1) | Upstream card tag: MIT (checked 19 Dec 2026); shipped-conversion licence unresolved | to check | [Upstream model card](https://huggingface.co/pyannote/segmentation-3.0) and [sherpa-onnx conversion page](https://huggingface.co/csukuangfj/sherpa-onnx-pyannote-segmentation-3-0), both accessed 19 Dec 2026 | Upstream files are gated behind accepting conditions and login. The conversion page has no licence metadata; the exact int8 filename and shipped `LICENSE` were not verified. The separate pyannote-audio code licence does not establish model-weight terms. Keep the bundle `to check` until the shipped files and terms are confirmed. |
| `modelscope/3D-Speaker` toolkit and embedding | Diarization candidate (Phase 1) | Toolkit Apache-2.0 (checked 19 Dec 2026); exact checkpoint licence unresolved | to check | [Repository LICENSE](https://raw.githubusercontent.com/modelscope/3D-Speaker/main/LICENSE) and [README](https://raw.githubusercontent.com/modelscope/3D-Speaker/main/README.md), both accessed 19 Dec 2026 | The toolkit licence requires retaining notices and the licence. The README lists example `zh-cn` checkpoints, but no exact embedding checkpoint or its ModelScope licence was read; the sherpa ONNX asset licence was also not read. Keep the checkpoint `to check`; Hausa/English suitability is unproven. |
| `Helsinki-NLP/opus-mt-ha-en` | Hausa-to-English translation (Phase 5) | to check — not stated in the project facts | to check | `AGENTS.md`, App stack; `Saurara.txt`, Phase 5 | Check the exact model card. The Android runner is also unverified. |

## Datasets

| Component | Planned use (phase) | Licence and check date | Status | Source | Note |
|---|---|---|---|---|---|
| FLEURS Hausa (`google/fleurs`, config `ha_ng`) | Hausa test and training data (Phases 1 and 2) | CC-BY-4.0 (checked 19 Dec 2026) | allowed | [Dataset card](https://huggingface.co/datasets/google/fleurs), accessed 19 Dec 2026 | The card states CC-BY-4.0. No gate was observed; account-free download is an inference from the ungated flag, not a tested download. Confirm the selected files and split before use. |
| FLEURS English test split (`google/fleurs`, config `en_us`) | English test data (Phase 1) | CC-BY-4.0 (checked 19 Dec 2026) | allowed | [Dataset card](https://huggingface.co/datasets/google/fleurs), accessed 19 Dec 2026 | The card states CC-BY-4.0. No gate was observed; account-free download is inferred from the ungated flag, not tested. No download was attempted. |
| NaijaS2ST Hausa (`McGill-NLP/NaijaS2ST`, split `hausa`) | Training data (Phase 2) | CC-BY-4.0 (checked 19 Dec 2026) | allowed | [Dataset card](https://huggingface.co/datasets/McGill-NLP/NaijaS2ST) and [API search](https://huggingface.co/api/datasets?search=NaijaS2ST), both accessed 19 Dec 2026 | The card states CC-BY-4.0 and requires attribution; the repository API has no `license:` tag. No gate was observed, but the dataset was not downloaded. |
| HanwaTTS-v2 | Synthetic speech for training (Phase 2) | MIT, with an underlying-rights caveat | allowed | `AGENTS.md`, Models, datasets, licences; `Saurara.txt`, Phase 2 | Keep synthetic data under half; check the exact dataset card and underlying-rights caveat before use. |
| Common Voice Hausa (Mozilla Data Collective; exact page not located) | Test and training data (Phases 1 and 2) | Dataset-specific licence unresolved (checked 19 Dec 2026) | to check | [MDC catalogue](https://datacollective.mozillafoundation.org/datasets), [terms](https://datacollective.mozillafoundation.org/terms) and [API reference](https://datacollective.mozillafoundation.org/api-reference), accessed 19 Dec 2026 | The catalogue rendered only “Loading datasets…”; the exact Common Voice Hausa page and licence were not read. Platform-wide terms require registration and acceptance of the dataset licence before access; whether approval applies to Common Voice, its price/compensation, and request/export timing remain unresolved. Do not assume the former Hugging Face route works. |
| TWB Voice | Possible training data (Phase 2) | to check — not stated in the project facts | to check | `Saurara.txt`, Phase 2 | The spec says to leave it out until its licence is confirmed. |
| CLEAR Global Hausa training data | Possible training data (Phase 2; separate from the w2v-BERT model above) | to check — not stated in the project facts | to check | `Saurara.txt`, Phase 2 | The spec says to leave it out until its licence is confirmed. |
| Hand-checked mock interviews and read-speech test sets | Evaluation data (Phases 0–2) | to check — not stated in the project facts | to check | `AGENTS.md`, Data discipline; `Saurara.txt`, Phases 0–2 | Use synthetic or consented mock data, keep test and training data separate, and record the source and permission for each exact set. |

## Tooling and hosting

| Component | Planned use (phase) | Licence and check date | Status | Source | Note |
|---|---|---|---|---|---|
| Test tools (not yet named) | Model evaluation and project tests (Phases 1, 6 and 12) | to check — not stated in the project facts | to check | `Saurara.txt`, Phases 0, 1 and 12 | Select the exact tools, then check and date their licences before adding them. |
| PWA helpers (not yet named) | Insights manifest, service worker and offline app (Phases 8 and 12) | to check — not stated in the project facts | to check | `Saurara.txt`, Phases 0, 8 and 12 | No helper is named; check each exact dependency before adding it. |
| GitHub Pages or Cloudflare Pages Free | Planned static hosting for Insights (Phase 8) | Not a licence entry; service terms to check | to check | `AGENTS.md`, Insights and ODK; `Saurara.txt`, Phases 0 and 8 | These are planned options, not a confirmed host. Choose one and check its terms before relying on it. |
| Hugging Face account or organisation | Private model storage (Phase 0) | Not a software licence; account terms and free quota to check | to check | `AGENTS.md`, Working environment; `Saurara.txt`, Phase 0 | Account setup and the free quota are unverified. |

## How to update this audit

Add a row for each exact model card, dataset card or library version. Record the date checked, attach the source URL or repository file, and state the outcome. Do not change an entry from `to check` without a dated source. For CC-BY-SA, put the share-alike note in both the exact model card and this audit.

## Closing summary

Recounted across the four tables: app libraries 9, speech models 10, datasets 8, and tooling and hosting 4 (31 rows). Statuses: 14 allowed, 0 allowed with share-alike note, 1 refused, 0 conflict to resolve, and 16 to check. The host and account entries count as `to check` because their service terms or quota are unverified; they are not software licences.
