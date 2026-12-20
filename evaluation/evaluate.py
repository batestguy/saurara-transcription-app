#!/usr/bin/env python
"""Score ONE licence-cleared baseline (Whisper base) on the approved
FLEURS Hausa (ha_ng) and English (en_us) TEST splits from
evaluation/test-manifest.csv. Phase 1 smoke/full scoring (T17/T18).

Model path (T14, 2026-12-19): openai/whisper-base is Apache-2.0; the
sherpa-onnx export csukuangfj/sherpa-onnx-whisper-base (int8 encoder/
decoder + tokens) run with the sherpa-onnx runtime (Apache-2.0) is the
primary path because it is the phone's runtime. A transformers
(openai/whisper-base) fallback exists if sherpa-onnx cannot be installed
in the scoring environment (e.g. Colab); say which backend ran in the
output CSV (model_path column).

Encoder family: Whisper is an encoder-decoder (seq2seq) model, NOT a CTC
model, so word timestamps are expected. sherpa-onnx Whisper results may
or may not carry per-word probabilities; when they do not, this script
writes confidence_status=unavailable with a reason instead of inventing
a score (AGENTS.md "Degrade, don't guess"; CTC exports such as
Omnilingual-300M return empty ys_log_probs/words there).

Normalisation (applied IDENTICALLY to reference and hypothesis, recorded
in every output row): Unicode casefold to lower case; every character
whose Unicode category starts with "P" (punctuation) replaced by a
space; all whitespace runs collapsed to one space; leading/trailing
space stripped. WER is over the resulting word tokens; CER over the
resulting character string (spaces included).

Overall WER/CER are corpus rates (sum of edits / sum of reference
lengths), not the mean of per-file rates.

Resumable: rows are appended and flushed per file to
evaluation/results/<run-name>-per-file.csv; a rerun with the same
--run-name skips recordings already present. FLEURS ids repeat (the
same sentence read by several speakers), so "already present" is keyed
on (configuration, split, file_id, reference_text, audio_duration_s)
plus occurrence order -- never file_id alone. No extra CSV column is
needed, so existing result CSVs resume as fully done. Use --overwrite
to restart. This assumes stored rows are a prefix of the stream in
stream order, and that stream order does not change between runs;
hand-edited or reordered CSVs are not supported. Resume must use
--local-parquet-dir: the hub/streaming decoder has not been shown to
produce the same decoded duration (hence the same resume key) as the
local parquet decoder (T47/S1); resuming without it prints a warning.

Notebook-friendly: pure functions (normalise, wer_cer, ...) import with
only the standard library; heavy imports (numpy/sherpa-onnx/datasets)
are lazy inside functions, so `--help` and `--self-test` work anywhere.

Limitations (also printed with every run): read-speech only (FLEURS);
mock interviews do not exist yet and are NOT measured; mixed speech has
no data and is NOT measured. Test splits only - never train on these
items (Phase 2).
"""

from __future__ import annotations

import argparse
import csv
import unicodedata
from pathlib import Path

NORMALISATION_RULE = (
    "casefold-lowercase; Unicode punctuation (category P*) -> space; "
    "collapse whitespace runs to one space; strip"
)
MODEL_ID_SHERPA = "csukuangfj/sherpa-onnx-whisper-base"
MODEL_ID_TRANSFORMERS = "openai/whisper-base"
MODEL_ID_OMNILINGUAL_REPO = ("csukuangfj/sherpa-onnx-omnilingual-asr-1600-"
                             "languages-300M-ctc-int8-2025-11-12")
MODEL_ID_OMNILINGUAL_REVISION = "6abf1ece20cd2308bdb7d13cd78ec1c44fa4c094"
MODEL_ID_OMNILINGUAL = (f"{MODEL_ID_OMNILINGUAL_REPO}"
                        f"@{MODEL_ID_OMNILINGUAL_REVISION}")
ENCODER_FAMILY = "whisper-encoder-decoder (seq2seq, not CTC)"
ENCODER_FAMILY_OMNILINGUAL = "omnilingual-ctc-300m (CTC, sherpa-onnx int8)"
LANG_CODE = {"Hausa": "ha", "English": "en"}
LIMITATIONS = [
    "Read-speech only (FLEURS ha_ng / en_us test splits).",
    "Mock interviews do not exist yet: NOT measured; read-speech scores "
    "are not real-world interview evidence.",
    "Mixed speech: no data, NOT measured (gap row in the manifest).",
    "Test items must never be used for training (Phase 2 hold-out).",
]
RESULT_COLUMNS = [
    "file_id", "dataset_id", "configuration", "split", "language_condition",
    "language_code", "reference_text", "hypothesis_text",
    "reference_normalized", "hypothesis_normalized", "wer", "cer",
    "word_edits", "ref_words", "hyp_words", "char_edits", "ref_chars",
    "hyp_chars", "audio_duration_s", "sampling_rate_in", "confidence_status",
    "confidence_detail", "model_id", "backend", "encoder_family",
    "normalisation",
]


# ---------------------------------------------------------------- scoring
def normalise(text: str) -> str:
    """casefold; Unicode punctuation -> space; collapse whitespace; strip."""
    out = []
    for ch in (text or "").casefold():
        out.append(" " if unicodedata.category(ch).startswith("P") else ch)
    return " ".join("".join(out).split())


def edit_distance(ref: list, hyp: list) -> int:
    """Levenshtein distance (substitutions/insertions/deletions cost 1)."""
    if len(ref) < len(hyp):
        ref, hyp = hyp, ref
    previous = list(range(len(hyp) + 1))
    for i, r in enumerate(ref, start=1):
        current = [i]
        for j, h in enumerate(hyp, start=1):
            current.append(min(
                previous[j] + 1,                # deletion
                current[j - 1] + 1,             # insertion
                previous[j - 1] + (r != h),     # substitution / match
            ))
        previous = current
    return previous[-1]


def wer_cer(reference: str, hypothesis: str) -> dict:
    """WER/CER for one file under NORMALISATION_RULE, plus edit counts."""
    ref_n, hyp_n = normalise(reference), normalise(hypothesis)
    ref_w, hyp_w = ref_n.split(), hyp_n.split()
    ref_c, hyp_c = list(ref_n), list(hyp_n)
    w_edits = edit_distance(ref_w, hyp_w)
    c_edits = edit_distance(ref_c, hyp_c)
    # Empty-reference edge (not expected in FLEURS): 0 edits -> 0.0; any
    # hypothesised content against an empty reference counts per token.
    wer = w_edits / len(ref_w) if ref_w else (0.0 if w_edits == 0 else float(w_edits))
    cer = c_edits / len(ref_c) if ref_c else (0.0 if c_edits == 0 else float(c_edits))
    return {
        "reference_normalized": ref_n, "hypothesis_normalized": hyp_n,
        "wer": wer, "cer": cer, "word_edits": w_edits, "char_edits": c_edits,
        "ref_words": len(ref_w), "hyp_words": len(hyp_w),
        "ref_chars": len(ref_c), "hyp_chars": len(hyp_c),
    }


def corpus_rates(rows: list[dict]) -> dict:
    """Corpus WER/CER (sum edits / sum reference lengths) for CSV rows."""
    def rate(edit_key, ref_key):
        edits = sum(int(float(r[edit_key])) for r in rows)
        refs = sum(int(float(r[ref_key])) for r in rows)
        return (edits / refs if refs else float("nan")), edits, refs
    wer, we, wr = rate("word_edits", "ref_words")
    cer, ce, cr = rate("char_edits", "ref_chars")
    return {"n_files": len(rows), "word_edits": we, "ref_words": wr,
            "wer": wer, "char_edits": ce, "ref_chars": cr, "cer": cer}


# ---------------------------------------------------------------- resume
def resume_key(configuration, split, file_id, reference_text,
               audio_duration_s):
    """Identity of one recording for resume purposes, from CSV columns only.

    FLEURS ids repeat for different speakers reading the same sentence,
    so file_id (and even file_id + reference_text) does not identify a
    recording; audio_duration_s (already stored per row, to 0.001 s)
    separates those speakers. Recordings identical on every field fall
    back to occurrence order in the stream.
    """
    return (configuration or "", split or "", file_id or "",
            reference_text or "", audio_duration_s or "")


RESUME_KEY_FIELDS = ("configuration", "split", "file_id",
                       "reference_text", "audio_duration_s")


def count_resume_keys(rows):
    """Occurrence count per resume_key over existing CSV rows, in row order.

    Reconstructing occurrences from row order is what keeps pre-fix
    result CSVs (no occurrence column) recognised as done. Stored rows
    must be a prefix of the stream in stream order (see module
    docstring); hand-edited or reordered CSVs are not supported.

    Raises ValueError on a short/truncated row (a resume-key field is
    None) or a row with extra fields, instead of silently treating the
    missing field as "" (T47/S2).
    """
    counts = {}
    for n, r in enumerate(rows, start=2):
        if None in r:
            raise ValueError(
                f"existing results CSV data row {n} has more fields than "
                f"the header (None key present); refusing to resume -- "
                "fix the file or restart with --overwrite")
        missing = [f for f in RESUME_KEY_FIELDS if r.get(f) is None]
        if missing:
            raise ValueError(
                f"existing results CSV data row {n} is missing resume-key "
                f"field(s) {missing} (short/truncated row); refusing to "
                "resume -- fix the file or restart with --overwrite")
        k = resume_key(r.get("configuration"), r.get("split"),
                       r.get("file_id"), r.get("reference_text"),
                       r.get("audio_duration_s"))
        counts[k] = counts.get(k, 0) + 1
    return counts


def read_resume_counts(out_csv: Path) -> dict:
    """Validate an existing results CSV before appending to it (T47/S2/S3).

    Raises ValueError if the file is empty, its header differs from
    RESULT_COLUMNS, any row is short (see count_resume_keys), or the
    file does not end with a newline (possible truncated last line,
    which a new row would otherwise be glued onto).
    """
    with out_csv.open("rb") as fh:
        fh.seek(0, 2)
        size = fh.tell()
        if size == 0:
            raise ValueError(
                f"existing results CSV {out_csv} is empty (no header); "
                "refusing to resume -- fix the file or restart with "
                "--overwrite")
        fh.seek(-1, 2)
        last = fh.read(1)
    if last != b"\n":
        raise ValueError(
            f"existing results CSV {out_csv} does not end with a newline; "
            "its last line may be truncated -- refusing to resume (a new "
            "row would be glued onto it); fix the file or restart with "
            "--overwrite")
    with out_csv.open(newline="", encoding="utf-8") as fh:
        reader = csv.DictReader(fh)
        if reader.fieldnames != RESULT_COLUMNS:
            raise ValueError(
                f"existing results CSV {out_csv} header does not match "
                f"RESULT_COLUMNS: got {reader.fieldnames!r}, expected "
                f"{RESULT_COLUMNS!r}; refusing to resume -- fix the file "
                "or restart with --overwrite")
        return count_resume_keys(reader)


# ---------------------------------------------------------------- manifest
def read_manifest(manifest_path: Path) -> tuple[list[dict], list[dict]]:
    """Return (included rows, skipped rows). Gap rows are skipped, not errors."""
    with manifest_path.open(newline="", encoding="utf-8") as fh:
        rows = list(csv.DictReader(fh))
    included = [r for r in rows if r.get("use_in_phase1") == "included_phase1_test"]
    skipped = [r for r in rows if r.get("use_in_phase1") != "included_phase1_test"]
    return included, skipped


# ---------------------------------------------------------------- backends
def _resample_to_16k(samples, sr_in: int):
    """Linear-interpolation resample to 16 kHz mono float32 (numpy, lazy)."""
    import numpy as np
    x = np.asarray(samples, dtype=np.float32).reshape(-1)
    if sr_in == 16000:
        return x
    n_out = int(round(len(x) * 16000 / sr_in))
    return np.interp(
        np.linspace(0, len(x) - 1, n_out), np.arange(len(x)), x
    ).astype(np.float32)


def _confidence_from_result(result, encoder_family: str = ENCODER_FAMILY) -> tuple[str, str]:
    """Per-word confidence if the backend exposes it, else explicit unavailable."""
    words = getattr(result, "words", None) or []
    probs = []
    for w in words:
        p = getattr(w, "prob", None)
        if p is None and isinstance(w, dict):
            p = w.get("prob") or w.get("probability")
        if p is not None:
            probs.append(f"{getattr(w, 'word', '')}:{float(p):.4f}")
    if probs:
        return "available", ";".join(probs)
    return ("unavailable",
            "backend result carries no per-word probabilities "
            f"(encoder family: {encoder_family})")


class SherpaBackend:
    """Whisper base via sherpa-onnx (phone runtime). Lazy heavy imports."""

    def __init__(self, model_dir: str | None = None, num_threads: int = 4):
        import sherpa_onnx
        from huggingface_hub import snapshot_download
        if model_dir is None:
            model_dir = snapshot_download(
                repo_id=MODEL_ID_SHERPA,
                allow_patterns=["base-encoder.int8.onnx",
                                "base-decoder.int8.onnx", "base-tokens.txt"],
            )
        d = Path(model_dir)
        self.recognizer = sherpa_onnx.OfflineRecognizer.from_whisper(
            encoder=str(d / "base-encoder.int8.onnx"),
            decoder=str(d / "base-decoder.int8.onnx"),
            tokens=str(d / "base-tokens.txt"),
            num_threads=num_threads, debug=False,
        )
        self.model_id, self.name = MODEL_ID_SHERPA, "sherpa_onnx"
        self.encoder_family = ENCODER_FAMILY

    def transcribe(self, samples, sr_in: int, lang_code: str) -> tuple[str, str, str]:
        x = _resample_to_16k(samples, sr_in)
        stream = self.recognizer.create_stream()
        stream.accept_waveform(16000, x.tolist())
        # Whisper language is fixed at recognizer construction
        # (sherpa_backend_for_language builds one recognizer per language
        # condition); lang_code here is only for the transformers path.
        _ = lang_code
        self.recognizer.decode_stream(stream)
        result = stream.result
        status, detail = _confidence_from_result(
            result, getattr(self, "encoder_family", ENCODER_FAMILY))
        return result.text.strip(), status, detail

class TransformersBackend:
    """Fallback: openai/whisper-base via transformers pipeline (words
    timestamps but no probabilities -> confidence unavailable). Untested
    unless this backend was actually selected in a run."""

    def __init__(self, model_id: str = MODEL_ID_TRANSFORMERS):
        from transformers import pipeline
        self.pipe = pipeline("automatic-speech-recognition", model=model_id,
                             return_timestamps="word")
        self.model_id, self.name = model_id, "transformers"
        self.encoder_family = ENCODER_FAMILY

    def transcribe(self, samples, sr_in: int, lang_code: str) -> tuple[str, str, str]:
        import numpy as np
        x = _resample_to_16k(samples, sr_in)
        out = self.pipe({"array": np.asarray(x), "sampling_rate": 16000},
                        generate_kwargs={"language": lang_code,
                                         "task": "transcribe"})
        return (out.get("text", "").strip(), "unavailable",
                "transformers Whisper pipeline returns word timestamps "
                f"but no probabilities (encoder family: {ENCODER_FAMILY})")


def make_backend(name: str, model_dir: str | None):
    if name == "sherpa":
        return SherpaBackend(model_dir=model_dir)
    if name == "transformers":
        return TransformersBackend()
    raise ValueError(f"unknown backend {name!r} (use sherpa|transformers)")


def sherpa_backend_for_language(lang_code: str, model_dir: str | None,
                                num_threads: int = 4):
    """Sherpa recognizer built with the Whisper language prompt.

    from_whisper accepts language= in current sherpa-onnx; fall back to a
    language-free build if the installed version does not.
    """
    import sherpa_onnx
    from huggingface_hub import snapshot_download
    if model_dir is None:
        model_dir = snapshot_download(
            repo_id=MODEL_ID_SHERPA,
            allow_patterns=["base-encoder.int8.onnx",
                            "base-decoder.int8.onnx", "base-tokens.txt"],
        )
    d = Path(model_dir)
    kwargs = dict(encoder=str(d / "base-encoder.int8.onnx"),
                  decoder=str(d / "base-decoder.int8.onnx"),
                  tokens=str(d / "base-tokens.txt"),
                  num_threads=num_threads, debug=False)
    # NOTE (T17 smoke, 2026-12-19): this int8 export has no cross-attention
    # outputs, so enable_token_timestamps only warns and yields empty
    # timestamps; result.words and ys_log_probs are empty too (verified on
    # the export's test_wavs/0.wav). Confidence therefore correctly comes
    # out as explicit "unavailable" for the sherpa path.
    try:
        rec = sherpa_onnx.OfflineRecognizer.from_whisper(
            language=lang_code, task="transcribe", **kwargs)
    except TypeError:
        rec = sherpa_onnx.OfflineRecognizer.from_whisper(**kwargs)
    backend = object.__new__(SherpaBackend)
    backend.recognizer, backend.model_id, backend.name = (
        rec, MODEL_ID_SHERPA, "sherpa_onnx")
    backend.encoder_family = ENCODER_FAMILY
    return backend


def sherpa_omnilingual_backend(model_dir: str | None,
                              num_threads: int = 4):
    """Omnilingual CTC 300M int8 via sherpa-onnx (T52).

    `from_omnilingual_asr_ctc` in sherpa-onnx 2.0.4 takes only
    (model, tokens, num_threads, decoding_method, debug, provider) --
    there is NO language argument. One recognizer is therefore shared
    by all language conditions and `lang_code` is not passed (SherpaBackend
    .transcribe already ignores it). Recorded here so the CSV/report
    never implies a per-file language was set.
    """
    import sherpa_onnx
    from huggingface_hub import snapshot_download
    if model_dir is None:
        model_dir = snapshot_download(
            repo_id=MODEL_ID_OMNILINGUAL_REPO,
            revision=MODEL_ID_OMNILINGUAL_REVISION,
            allow_patterns=["model.int8.onnx", "tokens.txt"],
        )
    d = Path(model_dir)
    rec = sherpa_onnx.OfflineRecognizer.from_omnilingual_asr_ctc(
        model=str(d / "model.int8.onnx"),
        tokens=str(d / "tokens.txt"),
        num_threads=num_threads, debug=False,
    )
    backend = object.__new__(SherpaBackend)
    backend.recognizer, backend.model_id, backend.name = (
        rec, MODEL_ID_OMNILINGUAL, "sherpa_onnx")
    backend.encoder_family = ENCODER_FAMILY_OMNILINGUAL
    return backend


# ------------------------------------------------------------------ scoring
def iter_condition_examples(dataset_id: str, config: str, split: str,
                            local_parquet_dir: str | Path | None = None):
    """Stream test-split rows {file_id, reference, samples, sr} (datasets).

    With local_parquet_dir, read <dir>/<config>/<split>/*.parquet locally
    (no network; T38) instead of streaming from the hub (default).
    """
    if local_parquet_dir:
        # Local parquet stores audio as WAV bytes {bytes, path}; datasets'
        # own audio decoding needs torchcodec (not installed, T38), so
        # decode the WAV bytes directly with numpy (float WAV in FLEURS).
        files = sorted((Path(local_parquet_dir) / config / split).glob("*.parquet"))
        if not files:
            raise FileNotFoundError(
                f"no local parquet files under {Path(local_parquet_dir) / config / split}")
        import struct
        import numpy as np
        import pyarrow.parquet as pq
        for f in files:
            for batch in pq.ParquetFile(f).iter_batches(batch_size=8):
                for ex in batch.to_pylist():
                    audio = ex.get("audio") or {}
                    raw = audio.get("bytes") if isinstance(audio, dict) else None
                    if raw is None:
                        raise RuntimeError(f"no audio bytes for id={ex.get('id')}")
                    # Minimal RIFF parse: FLEURS WAVs are IEEE-float (format 3,
                    # 16 kHz mono), which stdlib wave rejects.
                    if raw[:4] != b"RIFF" or raw[8:12] != b"WAVE":
                        raise RuntimeError(f"audio bytes are not WAV for id={ex.get('id')}")
                    fmt = data = None
                    off = 12
                    while off + 8 <= len(raw) and (fmt is None or data is None):
                        cid, csize = raw[off:off + 4], struct.unpack("<I", raw[off + 4:off + 8])[0]
                        body = raw[off + 8:off + 8 + csize]
                        if cid == b"fmt ":
                            fmt = struct.unpack("<HHIIHH", body[:16])
                        elif cid == b"data":
                            data = body
                        off += 8 + csize + (csize % 2)
                    if fmt is None or data is None:
                        raise RuntimeError(f"no fmt/data chunk for id={ex.get('id')}")
                    wfmt, ch, sr, _byterate, _block, bits = fmt
                    if wfmt == 3 and bits == 32:
                        arr = np.frombuffer(data, dtype="<f4").astype(np.float32)
                    elif wfmt == 3 and bits == 64:
                        arr = np.frombuffer(data, dtype="<f8").astype(np.float32)
                    elif wfmt == 1 and bits == 16:
                        arr = np.frombuffer(data, dtype="<i2").astype(np.float32) / 32768.0
                    elif wfmt == 1 and bits == 32:
                        arr = np.frombuffer(data, dtype="<i4").astype(np.float32) / 2147483648.0
                    elif wfmt == 1 and bits == 8:
                        arr = (np.frombuffer(data, dtype=np.uint8).astype(np.float32) - 128.0) / 128.0
                    else:
                        raise RuntimeError(f"unsupported WAV format {wfmt} bits {bits}")
                    if ch > 1:
                        arr = arr.reshape(-1, ch).mean(axis=1)
                    yield {
                        "file_id": str(ex.get("id") or ex.get("path") or ""),
                        "reference": ex.get("transcription") or ex.get("raw_transcription") or "",
                        "samples": arr,
                        "sampling_rate": int(sr),
                    }
        return
    from datasets import load_dataset
    ds = load_dataset(dataset_id, config, split=split, streaming=True)
    for ex in ds:
        audio = ex.get("audio") or {}
        ref = ex.get("transcription") or ex.get("raw_transcription") or ""
        yield {
            "file_id": str(ex.get("id") or ex.get("path") or ""),
            "reference": ref,
            "samples": audio.get("array"),
            "sampling_rate": int(audio.get("sampling_rate") or 16000),
        }


def evaluate(manifest_path: Path, out_csv: Path, backend_name: str = "sherpa",
             model_dir: str | None = None, limit_per_condition: int | None = None,
             overwrite: bool = False, num_threads: int = 4,
             local_parquet_dir: str | Path | None = None) -> dict:
    included, skipped = read_manifest(manifest_path)
    for r in skipped:
        print(f"SKIP manifest row use_in_phase1={r.get('use_in_phase1')} "
              f"condition={r.get('language_condition')!r} (gap/unresolved, "
              "not scored, not an error)")
    if not included:
        raise SystemExit("no included_phase1_test rows in manifest")

    out_csv.parent.mkdir(parents=True, exist_ok=True)
    # Resume key (T45): key on columns already in every output CSV plus
    # occurrence order (see resume_key), never file_id alone.
    done_counts: dict[tuple[str, ...], int] = {}
    if out_csv.exists() and not overwrite:
        done_counts = read_resume_counts(out_csv)
        print(f"resume: {sum(done_counts.values())} stored row(s) "
              f"in {out_csv}; matching recordings will be skipped")
        if not local_parquet_dir:
            print("WARNING: resuming without --local-parquet-dir: resume "
                  "keys rely on the decoded audio duration, and the "
                  "hub/streaming decoder has not been shown to produce "
                  "the same duration as the local parquet decoder; use "
                  "--local-parquet-dir for resume until that is checked "
                  "(T47/S1)")
    seen_counts: dict[tuple[str, ...], int] = {}
    mode = "w" if overwrite or not out_csv.exists() else "a"

    backends: dict[str, object] = {}

    def backend_for(condition: str, lang: str):
        if backend_name == "sherpa-omnilingual":
            # Language-agnostic CTC recognizer: build once, share it.
            if "omnilingual" not in backends:
                backends["omnilingual"] = sherpa_omnilingual_backend(
                    model_dir, num_threads)
            return backends["omnilingual"]
        if condition not in backends:
            if backend_name == "sherpa":
                backends[condition] = sherpa_backend_for_language(
                    lang, model_dir, num_threads)
            else:
                backends[condition] = make_backend(backend_name, model_dir)
        return backends[condition]

    with out_csv.open(mode, newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=RESULT_COLUMNS)
        if mode == "w":
            writer.writeheader()
            fh.flush()
        for row in included:
            condition = row["language_condition"]
            lang = LANG_CODE.get(condition, "")
            backend = backend_for(condition, lang)
            for n_this, ex in enumerate(iter_condition_examples(
                    row["dataset_id"], row["configuration"], row["split_name"],
                    local_parquet_dir=local_parquet_dir)):
                if limit_per_condition is not None and n_this >= limit_per_condition:
                    break
                fid = ex["file_id"] or f"{row['configuration']}-{n_this}"
                if ex["samples"] is None:
                    raise RuntimeError(f"no audio array for file_id={fid}")
                key = resume_key(row["configuration"], row["split_name"], fid,
                                 ex["reference"],
                                 f"{len(ex['samples']) / ex['sampling_rate']:.3f}")
                occurrence = seen_counts.get(key, 0)
                seen_counts[key] = occurrence + 1
                if occurrence < done_counts.get(key, 0):
                    continue
                hyp, conf_status, conf_detail = backend.transcribe(
                    ex["samples"], ex["sampling_rate"], lang)
                s = wer_cer(ex["reference"], hyp)
                duration = len(ex["samples"]) / ex["sampling_rate"]
                writer.writerow({
                    "file_id": fid, "dataset_id": row["dataset_id"],
                    "configuration": row["configuration"],
                    "split": row["split_name"],
                    "language_condition": condition, "language_code": lang,
                    "reference_text": ex["reference"], "hypothesis_text": hyp,
                    "reference_normalized": s["reference_normalized"],
                    "hypothesis_normalized": s["hypothesis_normalized"],
                    "wer": f"{s['wer']:.6f}", "cer": f"{s['cer']:.6f}",
                    "word_edits": s["word_edits"], "ref_words": s["ref_words"],
                    "hyp_words": s["hyp_words"], "char_edits": s["char_edits"],
                    "ref_chars": s["ref_chars"], "hyp_chars": s["hyp_chars"],
                    "audio_duration_s": f"{duration:.3f}",
                    "sampling_rate_in": ex["sampling_rate"],
                    "confidence_status": conf_status,
                    "confidence_detail": conf_detail,
                    "model_id": backend.model_id, "backend": backend.name,
                    "encoder_family": getattr(backend, "encoder_family",
                                              ENCODER_FAMILY),
                    "normalisation": NORMALISATION_RULE,
                })
                fh.flush()  # checkpoint per file: a rerun skips done rows
                print(f"[{condition}] {fid} WER={s['wer']:.4f} CER={s['cer']:.4f} "
                      f"conf={conf_status}")
    return summarize_csv(out_csv)


def summarize_csv(out_csv: Path) -> dict:
    with out_csv.open(newline="", encoding="utf-8") as fh:
        rows = list(csv.DictReader(fh))
    summary: dict[str, dict] = {}
    for cond in sorted({r["language_condition"] for r in rows}):
        summary[cond] = corpus_rates(
            [r for r in rows if r["language_condition"] == cond])
    if rows:
        summary["combined"] = corpus_rates(rows)
    print("\n=== OVERALL (corpus WER = sum word edits / sum reference words) ===")
    for name, s in summary.items():
        print(f"{name}: n_files={s['n_files']} WER={s['wer']:.4f} "
              f"({s['word_edits']}/{s['ref_words']} words) "
              f"CER={s['cer']:.4f} ({s['char_edits']}/{s['ref_chars']} chars)")
    for line in LIMITATIONS:
        print(f"LIMITATION: {line}")
    print(f"Normalisation: {NORMALISATION_RULE}")
    if rows:
        print(f"Backend/model: {rows[0]['backend']} {rows[0]['model_id']} "
              f"({rows[0]['encoder_family']})")
    return summary


# ------------------------------------------------------------------ self-test
def self_test() -> None:
    assert normalise("Hello,  WORLD!") == "hello world"
    s = wer_cer("the cat sat", "the cat sat")
    assert s["wer"] == 0.0 and s["cer"] == 0.0, s
    s = wer_cer("the cat sat", "the dog sat down")
    assert s["word_edits"] == 2 and abs(s["wer"] - 2 / 3) < 1e-9, s
    s = wer_cer("kitten", "sitting")  # classic Levenshtein = 3
    assert s["char_edits"] == 3, s
    s = wer_cer("", "")
    assert s["wer"] == 0.0 and s["cer"] == 0.0, s
    rows = [{"word_edits": "1", "ref_words": "10", "char_edits": "2",
             "ref_chars": "50"},
            {"word_edits": "3", "ref_words": "30", "char_edits": "3",
             "ref_chars": "50"}]
    r = corpus_rates(rows)
    assert abs(r["wer"] - 4 / 40) < 1e-9 and abs(r["cer"] - 5 / 100) < 1e-9, r
    # T45: same file_id + reference, different durations = different keys,
    # so deleting the first of a duplicate pair leaves the second intact.
    fake = [
        {"configuration": "ha_ng", "split": "test", "file_id": "1991",
         "reference_text": "text", "audio_duration_s": "1.000"},
        {"configuration": "ha_ng", "split": "test", "file_id": "1991",
         "reference_text": "text", "audio_duration_s": "2.500"},
    ]
    counts = count_resume_keys(fake)
    assert len(counts) == 2 and sorted(counts.values()) == [1, 1], counts
    after_delete = count_resume_keys(fake[1:])
    assert resume_key("ha_ng", "test", "1991", "text", "1.000") \
        not in after_delete
    assert resume_key("ha_ng", "test", "1991", "text", "2.500") \
        in after_delete
    _self_test_resume_loop()
    print("self-test OK: normalisation, WER/CER (incl. empty ref), corpus rates")


def _self_test_resume_loop() -> None:
    """T47/S4: run evaluate() end-to-end twice on a stubbed fixture.

    Stdlib-only: monkeypatches the example stream and the sherpa backend
    factory, uses a temp dir. (a) A second run with no change appends
    zero rows. (b) Deleting the first of two rows that share file_id and
    reference (different durations) makes the next run append exactly
    that missing recording.
    """
    import tempfile
    examples = [
        {"file_id": "1991", "reference": "same text",
         "samples": [0.0] * 16000, "sampling_rate": 16000},
        {"file_id": "1991", "reference": "same text",
         "samples": [0.0] * 32000, "sampling_rate": 16000},
    ]

    class StubBackend:
        model_id, name = "stub-model", "stub"

        def transcribe(self, samples, sr_in, lang_code):
            return "same text", "unavailable", "stub backend"

    def fake_iter(dataset_id, config, split, local_parquet_dir=None):
        for ex in examples:
            yield dict(ex)

    def fake_backend(lang_code, model_dir, num_threads=4):
        return StubBackend()

    real_iter = globals()["iter_condition_examples"]
    real_factory = globals()["sherpa_backend_for_language"]
    globals()["iter_condition_examples"] = fake_iter
    globals()["sherpa_backend_for_language"] = fake_backend
    try:
        with tempfile.TemporaryDirectory() as td:
            td = Path(td)
            manifest, out = td / "manifest.csv", td / "out-per-file.csv"
            with manifest.open("w", newline="", encoding="utf-8") as fh:
                w = csv.writer(fh)
                w.writerow(["dataset_id", "configuration", "split_name",
                            "language_condition", "use_in_phase1"])
                w.writerow(["fake", "ha_ng", "test", "Hausa",
                            "included_phase1_test"])

            def run():
                # local_parquet_dir is only passed through to the stubbed
                # iterator; it also keeps the T47/S1 warning out of here.
                evaluate(manifest, out, backend_name="sherpa",
                         local_parquet_dir="stub", overwrite=False)

            def read_rows():
                with out.open(newline="", encoding="utf-8") as fh:
                    return list(csv.DictReader(fh))

            run()
            assert [r["audio_duration_s"] for r in read_rows()] == \
                ["1.000", "2.000"], read_rows()
            run()  # (a) nothing missing: appends zero rows
            assert len(read_rows()) == 2, read_rows()
            kept = read_rows()[1:]  # delete first of the duplicate pair
            with out.open("w", newline="", encoding="utf-8") as fh:
                w = csv.DictWriter(fh, fieldnames=RESULT_COLUMNS)
                w.writeheader()
                w.writerows(kept)
            run()  # (b) appends exactly the deleted recording
            rows = read_rows()
            assert len(rows) == 2, rows
            assert sorted(r["audio_duration_s"] for r in rows) == \
                ["1.000", "2.000"], rows
    finally:
        globals()["iter_condition_examples"] = real_iter
        globals()["sherpa_backend_for_language"] = real_factory


def main(argv=None) -> None:
    p = argparse.ArgumentParser(
        description="Whisper-base WER/CER on FLEURS test splits (Phase 1). "
                    "Smoke: --limit-per-condition 3. Full run is T18 (Colab).")
    p.add_argument("--manifest", default="evaluation/test-manifest.csv")
    p.add_argument("--run-name", default="whisper-base-fleurs-test",
                   help="results file is results/<run-name>-per-file.csv")
    p.add_argument("--results-dir", default=None,
                   help="default: <manifest dir>/results")
    p.add_argument("--backend",
                   choices=["sherpa", "transformers", "sherpa-omnilingual"],
                   default="sherpa")
    p.add_argument("--model-dir", default=None,
                   help="local sherpa model dir (else HF cache); for "
                        "--backend sherpa-omnilingual it must contain "
                        "model.int8.onnx and tokens.txt")
    p.add_argument("--limit-per-condition", type=int, default=None,
                   help="smoke-test cap per language condition")
    p.add_argument("--num-threads", type=int, default=4)
    p.add_argument("--overwrite", action="store_true",
                   help="restart the run instead of resuming")
    p.add_argument("--local-parquet-dir", default=None,
                   help="local dir with <config>/<split>/*.parquet (no network "
                        "fetch); default streams from the hub")
    p.add_argument("--self-test", action="store_true",
                   help="pure-Python scoring tests on made-up strings; exit")
    args = p.parse_args(argv)
    if args.self_test:
        self_test()
        return
    manifest = Path(args.manifest)
    if not manifest.exists():  # allow running from inside evaluation/
        alt = Path(__file__).resolve().parent.parent / args.manifest
        if alt.exists():
            manifest = alt
    results_dir = (Path(args.results_dir) if args.results_dir
                   else manifest.parent / "results")
    evaluate(manifest, results_dir / f"{args.run_name}-per-file.csv",
             backend_name=args.backend, model_dir=args.model_dir,
             limit_per_condition=args.limit_per_condition,
             overwrite=args.overwrite, num_threads=args.num_threads,
             local_parquet_dir=args.local_parquet_dir)


if __name__ == "__main__":
    main()
