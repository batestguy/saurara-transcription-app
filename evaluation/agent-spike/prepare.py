"""Step 1 of the agent spike: pick public FLEURS test rows for both input languages
and attach the human English reference sentence (FLEURS en_us shares sentence ids
with ha_ng).

Runs in the pinned evaluation venv (needs pandas + pyarrow only):
  python evaluation/agent-spike/prepare.py --fleurs-dir <dir with en_us/> --n-ha 30 --n-en 26

Inputs:
  evaluation/results/omnilingual-ctc-300m-fleurs-test-full-per-file.csv
    Hausa path: the phone's speech model (Omnilingual CTC 300M) on FLEURS ha_ng.
  evaluation/results/whisper-base-fleurs-test-full-per-file.csv
    English path: Whisper base on FLEURS en_us - the only English speech-model output
    scored so far (desktop run, not the phone model; see the summary limitations).
  <fleurs-dir>/en_us/test/0000.parquet (local copy of google/fleurs, CC-BY-4.0):
    `raw_transcription` (cased, punctuated) is the English reference for both paths.
Output:
  evaluation/agent-spike/results/selection.csv
    row_key (language:file_id, unique - the two languages share FLEURS ids), language,
    file_id, reference_src (speech-model scoring reference, source language),
    hypothesis_src (speech-model output), wer, reference_en, asr_model_id

Selection is deterministic: per language, one row per FLEURS id (first in file order),
only ids that have an en_us sentence, then a seeded random sample of up to n rows.
No audio is read or written. Prints counts only.
"""
from __future__ import annotations

import argparse
import csv
import random
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
SOURCES = {
    "ha": (REPO / "evaluation" / "results" / "omnilingual-ctc-300m-fleurs-test-full-per-file.csv", "ha_ng"),
    "en": (REPO / "evaluation" / "results" / "whisper-base-fleurs-test-full-per-file.csv", "en_us"),
}
OUT = HERE / "results" / "selection.csv"
SEED = 20261221
FIELDS = ["row_key", "language", "file_id", "reference_src", "hypothesis_src", "wer",
          "reference_en", "asr_model_id"]


def pick(path: Path, config: str, en_by_id: dict[str, str], n: int, seed: int):
    seen, pool = set(), []
    with path.open(encoding="utf-8", newline="") as f:
        for r in csv.DictReader(f):
            if r["configuration"] != config or r["file_id"] in seen:
                continue
            seen.add(r["file_id"])
            if r["file_id"] in en_by_id:
                pool.append(r)
    pool.sort(key=lambda r: int(r["file_id"]))
    picked = random.Random(seed).sample(pool, min(n, len(pool)))
    picked.sort(key=lambda r: int(r["file_id"]))
    return len(seen), len(pool), picked


def main(argv=None) -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--fleurs-dir", required=True, type=Path)
    ap.add_argument("--n-ha", type=int, default=30)
    ap.add_argument("--n-en", type=int, default=26)
    ap.add_argument("--seed", type=int, default=SEED)
    args = ap.parse_args(argv)

    import pandas as pd  # pinned eval venv

    en = pd.read_parquet(args.fleurs_dir / "en_us" / "test" / "0000.parquet",
                         columns=["id", "raw_transcription"])
    en_by_id: dict[str, str] = {}
    for rid, text in zip(en["id"], en["raw_transcription"]):
        en_by_id.setdefault(str(rid), str(text))

    out_rows = []
    for lang, n in (("ha", args.n_ha), ("en", args.n_en)):
        path, config = SOURCES[lang]
        unique, with_en, picked = pick(path, config, en_by_id, n, args.seed)
        for r in picked:
            out_rows.append({"row_key": f"{lang}:{r['file_id']}", "language": lang,
                             "file_id": r["file_id"], "reference_src": r["reference_text"],
                             "hypothesis_src": r["hypothesis_text"], "wer": r["wer"],
                             "reference_en": en_by_id[r["file_id"]], "asr_model_id": r["model_id"]})
        print(f"{lang}: unique_ids={unique} with_english={with_en} picked={len(picked)}")

    OUT.parent.mkdir(parents=True, exist_ok=True)
    with OUT.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(out_rows)
    print(f"rows={len(out_rows)} seed={args.seed} -> {OUT.relative_to(REPO).as_posix()}")


if __name__ == "__main__":
    main()
