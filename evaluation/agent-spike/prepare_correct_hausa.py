"""Ceiling test input: the Hausa rows of fresh-selection.csv with the speech-model text replaced by
the correct Hausa sentence (FLEURS reference), to separate speech-model errors from translation
errors. Stdlib only. Then run opus_mt_baseline.py and spike.py on the output.
Output: results/correct-ha-selection.csv
"""
import csv
from pathlib import Path

R = Path(__file__).resolve().parent / "results"
with (R / "fresh-selection.csv").open(encoding="utf-8", newline="") as f:
    rows = [r for r in csv.DictReader(f) if r["language"] == "ha"]
for r in rows:
    r["hypothesis_src"], r["wer"] = r["reference_src"], "0.000000"
    r["asr_model_id"] = "none: correct FLEURS Hausa text"
with (R / "correct-ha-selection.csv").open("w", encoding="utf-8", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0]))
    w.writeheader()
    w.writerows(rows)
print(f"rows={len(rows)}")
