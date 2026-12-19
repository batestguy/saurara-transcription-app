# T34 report

## Changed
- `STATE.md:1-86` — finalized the handoff note with project status, Phase 0 decisions, licence snapshot, Phase 1 status, Android setup, record locations, next-session steps, and limits.
- `.gitignore:8-9` — added only `__pycache__/` and `*.pyc`.
- `.agent/T34-report.md` and `.agent/T34-progress.md` — updated with the final findings and work log.

## Sources
- Final read-back confirms `STATE.md` is 86 lines, has all requested sections, and contains no local account name or account-specific home path.
- Read-back of `.gitignore` confirms only the two requested patterns were added; existing ticket-scratch and OS/editor ignores remain.
- Read `AGENTS.md`, `Saurara.txt`, `DECISIONS.md`, `LICENCE-AUDIT.md`, `.agent/T12-report.md`, `.agent/T13-phase1-plan.md`, `.agent/T13-report.md`, `.agent/T14-report.md`, `.agent/T14-model-licence-notes.md`, `.agent/T15-dataset-access-notes.md`, `.agent/T19-vad-licence-note.md`, `.agent/T20-speaker-licence-notes.md`, `.agent/T16-report.md`, `evaluation/test-manifest.csv`, `.agent/T17-report.md`, `evaluation/requirements.txt`, `.agent/T29-report.md`, `.agent/T30-report.md`, `.agent/T31-report.md`, `.agent/T32-report.md`, `.agent/T27-report.md`, and `.agent/T33-report.md`.
- The initial `git status`/`git log` shell call was denied; no repository status or history claim is made.
- `DECISIONS.md`, section 11, and `.agent/T13-report.md:5–17` / `.agent/T14-report.md:14–23` record the S5–S8 decisions and 19 December contract revisions. The user supplied the later secretary-run schema check; this supersedes the earlier blocked-validation note in those reports.
- `DECISIONS.md:84` says the owner reports phone developer mode is set, but it was not independently checked; the emulator is not ready and has not booted.
- `DECISIONS.md:58-64` says Phase 1 scoring is read-speech only; mock interviews are absent and mixed speech is not measured.
- `LICENCE-AUDIT.md:76` closes with 31 rows: 15 allowed, 0 with share-alike note, 1 refused, 15 to check. Whisper cards were corrected to Apache-2.0; sherpa-onnx runtime is Apache-2.0; Silero's repository licence text is MIT, but model-weight coverage remains unconfirmed. CLEAR's checked checkpoint still needs its share-alike note, has no found prebuilt Hausa phone export, and conversion is unverified. Pyannote and 3D-Speaker assets remain to check; FLEURS and NaijaS2ST are CC-BY-4.0; Common Voice access/licence is unresolved; RevAI remains refused.
- `.agent/T12-report.md:82-110` lists B1 and S1–S10 as findings and O1–O15 as optional. Its S5–S8 labels are superseded by the later section 11 decisions.
- `.agent/T13-phase1-plan.md:48-67` sequences 14 tickets from licence/data checks through the bake-off report and licence consolidation. Its owner checklist is U1-U8: Hugging Face setup; mock interviews; compute route; Mozilla account if Common Voice is selected; licence scans; phone availability; emulator; Insights host. The last two are deferrable beyond Phase 1.
- `.agent/T14-model-licence-notes.md:3-16` records the dated model-card checks. Its older CLEAR row calls the checkpoint conditionally allowed although the note is absent; the newer `LICENCE-AUDIT.md:41` is the current safe status (`to check — share-alike note required`). The exact sherpa package and converted-model licence lines were not all checked.
- `.agent/T15-dataset-access-notes.md:3-26` records FLEURS Hausa and English and NaijaS2ST as CC-BY-4.0 with no downloads attempted; Common Voice's exact MDC page/licence and route remain unresolved. The current Phase 1 decision uses only FLEURS read-speech splits.
- `.agent/T19-vad-licence-note.md:57-73` resolves Silero on the publisher's MIT licence text, but does not establish that MIT covers the model weights or exact bundled files; publisher confirmation and bundle-time checks remain open.
- `.agent/T20-speaker-licence-notes.md:23-34` finds pyannote's upstream MIT tag but gated files and no licence metadata for the converted bundle; 3D-Speaker's toolkit is Apache-2.0, but its exact checkpoint licence is unread. Neither shipped bundle clears the gate, so editor-assigned speaker labels remain the fallback.
- `.agent/T16-report.md:4-10,21-23` records two included read-speech test splits (FLEURS Hausa and English), plus gaps for mixed speech and absent mock interviews; NaijaS2ST is excluded because no separate test split was verified. The report says its manifest holds dataset pointers, not audio or transcript text.
- `evaluation/test-manifest.csv:2-6` confirms only `ha_ng` Hausa and `en_us` English FLEURS test splits are included. Mixed speech and mock interviews are explicitly `no_data_not_measured`; the 5–10 planned mock interviews do not exist yet. NaijaS2ST Hausa has no verified test split and is excluded.
- `.agent/T17-report.md:1-23` explicitly remains in progress. Its checked record includes `--help`, `--self-test`, and `py_compile` outputs; no baseline score is reported. The planned baseline is Whisper base through the sherpa-onnx int8 export, with the export licence still to check before download.
- `evaluation/requirements.txt:1-28` records a pinned Windows Python 3.12.13 environment and `sherpa-onnx` 2.0.4; it warns Colab may resolve transitive packages differently.
- `.agent/T29-report.md:37-45,68-90` says the Android 37.2 Google APIs x86_64 image download was cancelled, no virtual device exists, acceleration was not checked, and the emulator never booted. Its original resume block uses C: paths; its dated T33 note says to replace them with `D:\Android\Sdk`.
- `.agent/T33-report.md:3-18,25-38,52-72` confirms Android Studio, SDK, and `.android` now live under `D:\Android\`; all three user environment variables point there, old C: copies and downloaded zips are gone, and the recorded free space was 68.01 GB on C: and 30.69 GB on D:. It supplies the D:-based four-step resume sequence. The system image, AVD, acceleration check, and boot test remain unrun.
- `.agent/T30-report.md:5-16` records fixes for B1, S1–S4, S10, O1, and O14, including opening schema-version objects, updating public-source citations, and correcting the README wording.
- `.agent/T31-report.md:4-16` records the owner’s 19 Dec decision to use only FLEURS Hausa/English read-speech test splits for Phase 1, with no mock interviews and mixed speech not measured; it says this limits every Phase 1 result and is not real-world interview evidence.
- `.agent/T32-report.md:4-16` records the owner-reported developer-mode status and the emulator’s unfinished state, including the cancelled Android 37.2 image download, no AVD, no acceleration check, no boot, and unknown Windows Hypervisor Platform state.
- `.agent/T27-report.md:4-27` records dated Phase 1 licence-audit updates: Whisper is Apache-2.0; sherpa runtime Apache-2.0; Silero MIT with weight/bundle limits; FLEURS English is added; CLEAR, pyannote, and 3D-Speaker remain gated or unresolved. It confirms the current final tally of 15 allowed, 0 share-alike, 1 refused, 0 conflicts, and 15 to check across 31 rows.
- `.agent/T13-report.md:5-17` and `.agent/T14-report.md:4-23` record the 19 Dec revisions across all four shared contract files: the S5–S8 decisions, missing-log rule, header fields and language sets, word-count denominators, edit types, and reader checks.

## Removed
- Removed the ignored ticket-brief citation and the hedge about checking later reports before treating fixes as verified. T30, T31, T32, and T27 were read and their recorded facts are now cited directly.
- Removed the earlier claim that S5–S8 remain open or conflict with `DECISIONS.md`; the later contract files and section 11 record decisions for all four.
- Removed the next-session step to seek confirmation of S5–S8 because they are settled; it now points to the still-open Whisper export licence check.

## Open
- The baseline score is absent; the Whisper base export licence and confidence behavior still need checking (`.agent/T17-report.md`; `.agent/T14-model-licence-notes.md`).
- The emulator has not booted; the phone developer-mode status remains owner-reported, and the Hugging Face account/free quota and compute route remain unconfirmed (`.agent/T29-report.md`; `.agent/T32-report.md`; `.agent/T13-phase1-plan.md`, U1 and U3).
- The schema check was supplied by the user as a secretary-run result; it was not re-run in this continuation.
- Git working-tree status and recent commit history (shell permission denied).
- Synthetic exports and runtime validation cases remain untested (`.agent/T13-report.md:33`).
