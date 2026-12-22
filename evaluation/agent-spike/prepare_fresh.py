"""Fresh-sentence selection for comparing two prompt versions: FLEURS test sentences whose ids
were NOT in results/selection.csv (the set the prompts were tuned on), in either language.

Runs in the pinned evaluation venv:
  python evaluation/agent-spike/prepare_fresh.py --fleurs-dir .local/saurara-eval/fleurs \
      --model-dir .local/saurara-eval/models/omnilingual-ctc-300m-int8-6abf1ece

Hausa: seeded random sample of unused ha_ng test ids that have an en_us sentence; one clip per id
(first in file order) goes through the phone's speech model (evaluate.py's Omnilingual backend).
English: seeded random sample of the unused, already-scored Whisper-base sentences.
Output: results/fresh-selection.csv (same columns as selection.csv). Audio is read, never written.
Prints counts only.
"""
from __future__ import annotations

import argparse
import csv
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]
from evaluate import corpus_rates, iter_condition_examples, sherpa_omnilingual_backend, wer_cer  # noqa: E402
from prepare import FIELDS, SOURCES  # noqa: E402

USED = HERE / "results" / "selection.csv"
OUT = HERE / "results" / "fresh-selection.csv"
SEED = 20261222


def main(argv=None) -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--fleurs-dir", required=True, type=Path)
    ap.add_argument("--model-dir", required=True)
    ap.add_argument("--n", type=int, default=26, help="rows per language")
    ap.add_argument("--num-threads", type=int, default=4)
    args = ap.parse_args(argv)
    import pandas as pd

    def table(config, cols):
        return pd.read_parquet(args.fleurs_dir / config / "test" / "0000.parquet", columns=cols)

    en_by_id: dict[str, str] = {}
    en = table("en_us", ["id", "raw_transcription"])
    for rid, text in zip(en["id"], en["raw_transcription"]):
        en_by_id.setdefault(str(rid), str(text))
    with USED.open(encoding="utf-8", newline="") as f:
        used = {r["file_id"] for r in csv.DictReader(f)}

    rng = random.Random(SEED)
    ha_pool = sorted({str(i) for i in table("ha_ng", ["id"])["id"]} & set(en_by_id) - used, key=int)
    ha_ids = set(rng.sample(ha_pool, args.n))
    en_first: dict[str, dict] = {}
    with SOURCES["en"][0].open(encoding="utf-8", newline="") as f:
        for r in csv.DictReader(f):
            if r["configuration"] == "en_us" and r["file_id"] in en_by_id and r["file_id"] not in used:
                en_first.setdefault(r["file_id"], r)
    en_pool = sorted(en_first, key=int)
    en_ids = sorted(rng.sample(en_pool, args.n), key=int)

    backend = sherpa_omnilingual_backend(args.model_dir, args.num_threads)
    ha_rows, stats = {}, []
    for ex in iter_condition_examples("google/fleurs", "ha_ng", "test", args.fleurs_dir):
        fid = ex["file_id"]
        if fid not in ha_ids or fid in ha_rows:
            continue
        hyp, _, _ = backend.transcribe(ex["samples"], ex["sampling_rate"], "ha")
        s = wer_cer(ex["reference"], hyp)
        stats.append(s)
        ha_rows[fid] = {"row_key": f"ha:{fid}", "language": "ha", "file_id": fid,
                        "reference_src": ex["reference"], "hypothesis_src": hyp, "wer": f"{s['wer']:.6f}",
                        "reference_en": en_by_id[fid], "asr_model_id": backend.model_id}
        if len(ha_rows) == len(ha_ids):
            break
    rows = [ha_rows[i] for i in sorted(ha_rows, key=int)]
    rows += [{"row_key": f"en:{i}", "language": "en", "file_id": i,
              "reference_src": en_first[i]["reference_text"], "hypothesis_src": en_first[i]["hypothesis_text"],
              "wer": en_first[i]["wer"], "reference_en": en_by_id[i], "asr_model_id": en_first[i]["model_id"]}
             for i in en_ids]
    with OUT.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(rows)
    print(f"ha_pool={len(ha_pool)} en_pool={len(en_pool)} rows={len(rows)} "
          f"empty_hausa={sum(not r['hypothesis_src'].strip() for r in rows)} "
          f"hausa_wer={corpus_rates(stats)['wer']:.4f} seed={SEED} -> {OUT.name}")


if __name__ == "__main__":
    main()
