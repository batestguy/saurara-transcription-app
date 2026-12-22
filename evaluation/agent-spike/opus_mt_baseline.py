"""Step 2 of the agent spike: desktop opus-mt-ha-en draft translation of each ASR
Hausa hypothesis (what the phone translator is trying to produce): the draft the
DeepSeek translator receives as a hint, and the baseline it must beat. English rows
get no draft (opus_mt_en left empty).

Runs in a venv with torch (CPU), transformers and sentencepiece, e.g. the P3
export venv (app/TRANSLATION-PIN.md toolchain):
  python evaluation/agent-spike/opus_mt_baseline.py --model-dir <local snapshot>

Model: Helsinki-NLP/opus-mt-ha-en @ 71a171f838d1d6b618a55a31f8ed5c33ecbc47bc
(Apache-2.0, see LICENCE-AUDIT.md). fp32, greedy (num_beams=1) to match the
phone's greedy loop. If --model-dir is omitted the pinned revision is fetched.

Input:  evaluation/agent-spike/results/selection.csv
Output: evaluation/agent-spike/results/selection-with-opus.csv (adds opus_mt_en,
        opus_mt_model_id; both empty on English rows)
Prints counts only.
"""
from __future__ import annotations

import argparse
import csv
from pathlib import Path

HERE = Path(__file__).resolve().parent
IN = HERE / "results" / "selection.csv"
OUT = HERE / "results" / "selection-with-opus.csv"
REPO_ID = "Helsinki-NLP/opus-mt-ha-en"
REV = "71a171f838d1d6b618a55a31f8ed5c33ecbc47bc"


def main(argv=None) -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--model-dir", default=None)
    ap.add_argument("--input", type=Path, default=IN)
    ap.add_argument("--output", type=Path, default=OUT)
    ap.add_argument("--max-new-tokens", type=int, default=256)
    args = ap.parse_args(argv)

    from transformers import MarianMTModel, MarianTokenizer
    src = args.model_dir
    if src is None:
        from huggingface_hub import snapshot_download
        src = snapshot_download(repo_id=REPO_ID, revision=REV)
    tok = MarianTokenizer.from_pretrained(src)
    model = MarianMTModel.from_pretrained(src).eval()

    import torch
    with args.input.open(encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    for r in rows:
        if r["language"] != "ha":
            r["opus_mt_en"], r["opus_mt_model_id"] = "", ""
            continue
        batch = tok([r["hypothesis_src"]], return_tensors="pt", truncation=True)
        with torch.no_grad():
            out = model.generate(**batch, num_beams=1, do_sample=False,
                                 max_new_tokens=args.max_new_tokens)
        r["opus_mt_en"] = tok.decode(out[0], skip_special_tokens=True)
        r["opus_mt_model_id"] = f"{REPO_ID}@{REV} fp32 greedy"

    with args.output.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)
    ha = [r for r in rows if r["language"] == "ha"]
    empty = sum(1 for r in ha if not r["opus_mt_en"].strip())
    print(f"rows={len(rows)} hausa_translated={len(ha)} empty_translations={empty} -> {args.output.name}")


if __name__ == "__main__":
    main()
