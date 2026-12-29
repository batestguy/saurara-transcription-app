"""Sample recordings for the drawn phone (http://localhost:8765/phone).

  .local/saurara-eval/venv/Scripts/python.exe app/dev-server/make_samples.py

Joins public FLEURS test clips (google/fleurs, CC-BY-4.0) into one Hausa and one English recording,
one sentence a part, with the text the speech models gave in the December 2026 trial. The matching
English is looked up by app/helper-server/server.py. The first rows in file order that fit one part
(30 s) are taken, so they are not picked for being good. Written to .local/samples/ (never committed: audio).
"""
import csv
import json
import struct
import wave
from pathlib import Path

import numpy as np
import pyarrow.parquet as pq

REPO = Path(__file__).resolve().parents[2]
OUT, RATE, PAUSE = REPO / ".local/samples", 16000, 0.6
ROWS = REPO / "evaluation/agent-spike/results/fresh-new-per-row.csv"


def sound(data: bytes) -> np.ndarray:
    """16 kHz mono WAV bytes (float32 or int16) to int16."""
    at, kind = 12, None
    while at < len(data):
        name, size = data[at:at + 4], struct.unpack("<I", data[at + 4:at + 8])[0]
        chunk = data[at + 8:at + 8 + size]
        if name == b"fmt ":
            kind, channels, rate = struct.unpack("<HHI", chunk[:8])
            assert channels == 1 and rate == RATE
        if name == b"data":
            if kind == 3:
                return (np.clip(np.frombuffer(chunk, "<f4"), -1, 1) * 32767).astype("<i2")
            return np.frombuffer(chunk, "<i2")
        at += 8 + size + (size & 1)
    raise ValueError("no sound in this clip")


def main(count: int = 4) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    with open(ROWS, encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    items = []
    for language, folder, title in (("ha", "ha_ng", "Sample in Hausa"), ("en", "en_us", "Sample in English")):
        clips = {}
        for batch in pq.ParquetFile(REPO / f".local/saurara-eval/fleurs/{folder}/test/0000.parquet").iter_batches(
                batch_size=32, columns=["id", "audio"]):
            for r in batch.to_pylist():
                clips.setdefault(str(r["id"]), r["audio"]["bytes"])
        pcm, pieces, turns, at = [], [], [], 0
        for r in (r for r in rows if r["language"] == language):
            part = np.concatenate([sound(clips[r["file_id"]]), np.zeros(int(RATE * PAUSE), "<i2")])
            if len(part) > 30 * RATE or len(turns) == count:
                continue
            pieces.append([at, at + len(part)])
            turns.append({"start": at / RATE, "end": (at + len(part)) / RATE, "text": r["hypothesis_src"]})
            pcm.append(part)
            model = r["asr_model_id"]
            at += len(part)
        key = f"sample-{language}"
        with wave.open(str(OUT / f"{key}.wav"), "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(RATE)
            w.writeframes(np.concatenate(pcm).tobytes())
        items.append({"id": key, "title": title, "language": language, "seconds": at / RATE, "pieces": pieces, "turns": turns,
                      "consent": {"given": False, "wording": "public sample, no consent needed"},
                      "modelId": model, "finalText": ""})
        print(key, f"{at / RATE:.0f} s", len(turns), "parts")
    (OUT / "samples.json").write_text(json.dumps(items, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    main()
