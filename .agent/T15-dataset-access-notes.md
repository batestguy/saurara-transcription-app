# T15 — Phase 1 dataset access and licences

Access date for every row: 2026-12-19. Ten fetches used; no dataset downloaded, no account created.
FACT and INFERENCE are kept separate below.

| Dataset (exact name / repository) | Licence as stated (quoted) | Where obtainable now | Account / terms step | Verdict |
|---|---|---|---|---|
| FLEURS Hausa — `google/fleurs`, config `ha_ng` | Page tag: "License: cc-by-4.0". Card: "All datasets are licensed under the Creative Commons license (CC-BY)" | https://huggingface.co/datasets/google/fleurs (config `ha_ng` listed, 4.18k rows; card example: `load_dataset("google/fleurs", "ha_ng", split="train")`) | No gate observed: API returns `"private":false,"gated":false`; page readable without login. INFERENCE: public download without a Hugging Face account appears possible; not tested (downloads forbidden by brief). | allowed with attribution |
| FLEURS English — `google/fleurs`, config `en_us` | Same card/tag as above: "License: cc-by-4.0"; "All datasets are licensed under the Creative Commons license (CC-BY)" | https://huggingface.co/datasets/google/fleurs (config `en_us` listed, 3.64k rows; splits train/validation/test) | Same as Hausa row: `"gated":false` in API. This resolves the "to check" for the English split in `LICENCE-AUDIT.md:51`. | allowed with attribution |
| NaijaS2ST Hausa — `McGill-NLP/NaijaS2ST`, split `hausa` | Card, Licensing section: "This dataset is released under the Creative Commons Attribution 4.0 International (CC BY 4.0) license unless otherwise stated. Users must provide appropriate attribution when using this dataset." | https://huggingface.co/datasets/McGill-NLP/NaijaS2ST (splits listed: english, yoruba, hausa 16.5k rows, pidgin, igbo) | No gate observed: search API returns `"gated":false,"private":false`. Note: API tags for this repo carry no `license:` tag — licence rests on card text. | allowed with attribution |
| Common Voice Hausa — Mozilla Data Collective (exact dataset page not located) | **Unresolved.** No Common Voice-specific licence line was read. The MDC catalogue page returned only "Loading datasets…" (script-rendered) on two attempts; the final fetch of commonvoice.mozilla.org/en/datasets returned empty. Per brief, not filled from memory. | MDC homepage/routes only: https://datacollective.mozillafoundation.org/datasets (unreadable listing) | General MDC terms (quoted below) require an account and acceptance of the dataset licence before download; provider approval may also apply. Whether/how this applies to the Common Voice Hausa dataset specifically is unverified. | to check (unresolved) |

## Common Voice route — what the general MDC terms say (not CV-specific)

Source: Mozilla Data Collective Terms of Service, "Last Updated: October 28, 2026", https://datacollective.mozillafoundation.org/terms (accessed 2026-12-19).

- §1(d): "In order to use the Platform, you will be required to register for an account ("Data Consumer Account")…"
- §1(e): "in order to access or download a Dataset, you must first review and accept the applicable Data Consumer License provided by the Data Provider"; approval-request datasets exist ("For a Dataset requiring approval of an access request…").
- API page https://datacollective.mozillafoundation.org/api-reference (accessed 2026-12-19): "You will only be able to download datasets after accepting terms"; API credentials via "Profile > API".

FACT: these are platform-wide terms. INFERENCE (not verified): the Common Voice route on MDC needs an MDC account plus acceptance of that dataset's licence, possibly an approval step. Export/request timing for Common Voice was not established in this session.

## Direct answers

- **Does the FLEURS route need any account at all?** No gate was observed: the repository API reports `"gated":false` and `"private":false`, and the card was readable without logging in. Both `ha_ng` (Hausa) and `en_us` (English) sit in the same CC-BY-4.0 repository. A download was not attempted (brief forbids it), so "no account needed to download" is inference from the ungated flag, not a tested fact.
- **What does the Common Voice route need now?** UNRESOLVED for the specific dataset. Platform-wide MDC terms require registration and acceptance of the dataset's Data Consumer License before access/download, and the API route requires credentials after accepting terms. The Common Voice Hausa licence itself, its exact MDC page, price/compensation status, and any request/export timing were not verified — the catalogue listing is script-rendered and returned "Loading datasets…" unreadable.

## Sources fetched (2026-12-19)

1. https://huggingface.co/datasets/google/fleurs
2. https://huggingface.co/api/datasets/google/fleurs
3. https://huggingface.co/api/datasets?search=NaijaS2ST
4. https://huggingface.co/datasets/McGill-NLP/NaijaS2ST
5. https://datacollective.mozillafoundation.org/ (home)
6. https://datacollective.mozillafoundation.org/datasets (listing: "Loading datasets…")
7. https://datacollective.mozillafoundation.org/datasets?search=Common%20Voice (same loading state)
8. https://datacollective.mozillafoundation.org/terms
9. https://datacollective.mozillafoundation.org/api-reference
10. https://commonvoice.mozilla.org/en/datasets (empty response — host outside the brief's listed hosts; see report Deviations)
