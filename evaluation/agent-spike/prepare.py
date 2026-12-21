"""Step 1 of the agent spike: pick FLEURS Hausa test rows and attach the human
English reference sentence (FLEURS en_us shares sentence ids with ha_ng).

Runs in the pinned evaluation venv (needs pandas + pyarrow only):
  python evaluation/agent-spike/prepare.py --fleurs-dir <dir with ha_ng/ and en_us/> --n 30

Inputs:
  evaluation/results/omnilingual-ctc-300m-fleurs-test-full-per-file.csv
    (ASR hypotheses vs Hausa references; Hausa rows only)
  <fleurs-dir>/en_us/test/0000.parquet (local copy of google/fleurs, CC-BY-4.0)
Output:
  evaluation/agent-spike/results/selection.csv

Selection is deterministic: Hausa rows, one per FLEURS sentence id (first in
file order), only ids that have an en_us sentence, then a seeded random sample.
No audio is read or written. Prints counts only.
"""
from __future__ import annotations

import argparse
import csv
import random
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
ASR_CSV = REPO / "evaluation" / "results" / "omnilingual-ctc-300m-fleurs-test-full-per-file.csv"
OUT = HERE / "results" / "selection.csv"
SEED = 20261221
FIELDS = ["file_id", "reference_ha", "hypothesis_ha", "wer", "reference_en", "asr_model_id"]


def main(argv=None) -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--fleurs-dir", required=True, type=Path)
    ap.add_argument("--n", type=int, default=30)
    ap.add_argument("--seed", type=int, default=SEED)
    args = ap.parse_args(argv)

    import pandas as pd  # pinned eval venv

    en = pd.read_parquet(args.fleurs_dir / "en_us" / "test" / "0000.parquet",
                         columns=["id", "raw_transcription"])
    en_by_id: dict[str, str] = {}
    for rid, text in zip(en["id"], en["raw_transcription"]):
        en_by_id.setdefault(str(rid), str(text))

    seen, pool = set(), []
    with ASR_CSV.open(encoding="utf-8", newline="") as f:
        for r in csv.DictReader(f):
            if r["configuration"] != "ha_ng" or r["file_id"] in seen:
                continue
            seen.add(r["file_id"])
            if r["file_id"] in en_by_id:
                pool.append(r)

    pool.sort(key=lambda r: int(r["file_id"]))
    picked = random.Random(args.seed).sample(pool, min(args.n, len(pool)))
    picked.sort(key=lambda r: int(r["file_id"]))

    OUT.parent.mkdir(parents=True, exist_ok=True)
    with OUT.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        for r in picked:
            w.writerow({"file_id": r["file_id"], "reference_ha": r["reference_text"],
                        "hypothesis_ha": r["hypothesis_text"], "wer": r["wer"],
                        "reference_en": en_by_id[r["file_id"]], "asr_model_id": r["model_id"]})
    print(f"hausa_unique_ids={len(seen)} with_english={len(pool)} picked={len(picked)} "
          f"seed={args.seed} -> {OUT.relative_to(REPO)}")


if __name__ == "__main__":
    main()
