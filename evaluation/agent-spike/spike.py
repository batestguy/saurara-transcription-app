"""Step 3 of the agent spike: run three helper agents (tidy, translate-fix,
flag-errors) as a LangGraph graph against DeepSeek on public FLEURS Hausa rows,
and score each one. Feasibility evidence only - no app code, no personal data.

  # no network, fake model - checks the whole pipeline and the scoring
  python evaluation/agent-spike/spike.py --dry-run --run-name dry
  # real run - needs DEEPSEEK_API_KEY in the environment and a spend cap
  python evaluation/agent-spike/spike.py --run-name flash-30 --max-usd 0.50
  # stdlib-only checks of the scoring helpers
  python evaluation/agent-spike/spike.py --self-test

Input:  results/selection-with-opus.csv (prepare.py, then opus_mt_baseline.py)
Output: results/<run>-per-row.csv   one row per sentence, texts + per-agent scores
        results/<run>-summary.json  corpus metrics, cost, latency, command, prices
        results/<run>-spot-check.csv first 10 rows side by side for a human rating

What is measured (and what is not):
  tidy         words changed after normalisation (should be ~0: tidy may fix case
               and punctuation, not words) and Hausa WER before/after.
  translate    chrF (character n-gram F-score, beta=2) against the human FLEURS
               English sentence, for the opus-mt draft and for the DeepSeek fix.
  flag-errors  word-level precision/recall of flagged hypothesis words against the
               words the ASR actually got wrong (alignment to the Hausa reference).
  speakers     NOT measured: FLEURS is single-speaker read speech, so there is no
               ground truth. The spike makes no speaker claim.
Cost uses the prices passed in (default: DeepSeek peak list price for
deepseek-flash, checked 21 Dec 2026) and the usage the API returns.

The API key is read from DEEPSEEK_API_KEY only; it is never written anywhere.
Console output is counts only - no sentence text.
"""
from __future__ import annotations

import argparse
import csv
import json
import os
import sys
import time
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import TypedDict

# LangSmith (pulled in by langchain-core) can upload traces, prompts included. Force it off:
# no telemetry, and sentence text never leaves the machine except in the DeepSeek request.
for _var in ("LANGSMITH_TRACING", "LANGCHAIN_TRACING_V2", "LANGCHAIN_TRACING"):
    os.environ[_var] = "false"
os.environ.pop("LANGSMITH_API_KEY", None)
os.environ.pop("LANGCHAIN_API_KEY", None)

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
sys.path.insert(0, str(REPO / "evaluation"))
from evaluate import corpus_rates, normalise, wer_cer  # noqa: E402  (stdlib-only module top)

IN = HERE / "results" / "selection-with-opus.csv"
PROMPT_VERSION = "spike-2026-12-21a"
DEFAULT_MODEL = "deepseek-flash"
DEFAULT_BASE_URL = "https://api.deepseek.com"
# USD per 1M tokens, deepseek-flash PEAK list price (api-docs.deepseek.com/quick_start/pricing,
# read 21 Dec 2026). Off-peak is half. Peak is used so estimates err high.
DEFAULT_PRICES = {"input_cache_hit": 0.006, "input_cache_miss": 0.30, "output": 1.20}

# ---------------------------------------------------------------- prompts
SYSTEM = ("You help check machine transcripts of Hausa speech. You never invent content. "
          "Reply with a single JSON object and nothing else.")

TIDY = ("Below is a raw Hausa speech-recognition transcript: lower case, no punctuation.\n"
        "Add sentence case and punctuation only. Do NOT change, add, remove, split, join or "
        "re-spell any word, even if it looks wrong.\n"
        'Reply as {{"tidy": "<text>"}}.\n\nTranscript:\n{hyp}')

TRANSLATE = ("Below is a Hausa speech-recognition transcript (it may contain recognition "
             "errors) and a draft English machine translation of it.\n"
             "Write the best faithful English translation of what the speaker most likely "
             "said. Use the draft where it is right; fix it where it is wrong or incomplete. "
             "Do not add facts that are not in the Hausa.\n"
             'Reply as {{"translation": "<english>"}}.\n\nHausa:\n{hyp}\n\nDraft English:\n{draft}')

FLAG = ("Below is a Hausa speech-recognition transcript with each word numbered.\n"
        "List the numbers of words that are probably mis-recognised (wrong word, wrong "
        "spelling, a word wrongly split or joined). Do not list words you think are right.\n"
        'Reply as {{"flagged": [<word numbers>]}}.\n\nWords:\n{numbered}')


# ---------------------------------------------------------------- scoring helpers (stdlib)
def align_hyp_errors(ref_words: list[str], hyp_words: list[str]) -> list[bool]:
    """For each hypothesis word: True if it is a substitution or insertion in a
    minimum-edit alignment against the reference (ties prefer match/sub)."""
    n, m = len(ref_words), len(hyp_words)
    d = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1):
        d[i][0] = i
    for j in range(m + 1):
        d[0][j] = j
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            d[i][j] = min(d[i - 1][j - 1] + (ref_words[i - 1] != hyp_words[j - 1]),
                          d[i - 1][j] + 1, d[i][j - 1] + 1)
    wrong = [False] * m
    i, j = n, m
    while i > 0 or j > 0:
        if i > 0 and j > 0 and d[i][j] == d[i - 1][j - 1] + (ref_words[i - 1] != hyp_words[j - 1]):
            wrong[j - 1] = ref_words[i - 1] != hyp_words[j - 1]
            i, j = i - 1, j - 1
        elif j > 0 and d[i][j] == d[i][j - 1] + 1:
            wrong[j - 1] = True   # insertion
            j -= 1
        else:
            i -= 1                # deletion: no hypothesis word to blame
    return wrong


def _char_ngrams(text: str, n: int) -> Counter:
    s = " ".join(text.split())
    return Counter(s[k:k + n] for k in range(len(s) - n + 1))


def chrf_stats(hyp: str, ref: str, max_n: int = 6) -> list[tuple[int, int, int]]:
    """Per n: (matches, hyp n-grams, ref n-grams). Whitespace is removed first, as in
    sacrebleu's chrF default (character order 6, beta 2)."""
    h, r = "".join(hyp.split()), "".join(ref.split())
    out = []
    for n in range(1, max_n + 1):
        hc, rc = _char_ngrams(h, n), _char_ngrams(r, n)
        out.append((sum((hc & rc).values()), sum(hc.values()), sum(rc.values())))
    return out


def chrf_from_stats(stats: list[tuple[int, int, int]], beta: float = 2.0) -> float:
    """chrF on a 0-100 scale: average char n-gram precision and recall over n, then F-beta."""
    ps, rs = [], []
    for match, hyp_n, ref_n in stats:
        if hyp_n and ref_n:
            ps.append(match / hyp_n)
            rs.append(match / ref_n)
    if not ps:
        return 0.0
    p, r = sum(ps) / len(ps), sum(rs) / len(rs)
    if p == 0 and r == 0:
        return 0.0
    b2 = beta * beta
    return 100 * (1 + b2) * p * r / (b2 * p + r)


def chrf(hyp: str, ref: str) -> float:
    return chrf_from_stats(chrf_stats(hyp, ref))


def corpus_chrf(pairs: list[tuple[str, str]]) -> float:
    tot = None
    for h, r in pairs:
        s = chrf_stats(h, r)
        tot = s if tot is None else [tuple(a + b for a, b in zip(x, y)) for x, y in zip(tot, s)]
    return chrf_from_stats(tot or [])


def self_test() -> None:
    assert align_hyp_errors("a b c".split(), "a x c".split()) == [False, True, False]
    assert align_hyp_errors("a b c".split(), "a b y c".split()) == [False, False, True, False]
    assert align_hyp_errors("a b c".split(), "a c".split()) == [False, False]
    assert align_hyp_errors([], ["z"]) == [True]
    assert abs(chrf("the cat sat", "the cat sat") - 100.0) < 1e-9
    assert chrf("zzzz", "the cat sat") == 0.0
    assert 0 < chrf("the cat sit", "the cat sat") < 100
    assert abs(corpus_chrf([("ab", "ab")]) - 100.0) < 1e-9
    assert parse_json_reply('```json\n{"tidy": "A."}\n```') == {"tidy": "A."}
    assert parse_json_reply("not json") is None
    assert row_cost({"prompt_cache_hit_tokens": 0, "prompt_cache_miss_tokens": 1_000_000,
                     "completion_tokens": 0}, DEFAULT_PRICES) == DEFAULT_PRICES["input_cache_miss"]
    print("self-test: ok")


# ---------------------------------------------------------------- model client
def parse_json_reply(text: str):
    t = (text or "").strip()
    if t.startswith("```"):
        t = t.strip("`")
        t = t[t.find("{"):] if "{" in t else t
    a, b = t.find("{"), t.rfind("}")
    if a < 0 or b < a:
        return None
    try:
        return json.loads(t[a:b + 1])
    except json.JSONDecodeError:
        return None


def row_cost(usage: dict, prices: dict) -> float:
    hit = usage.get("prompt_cache_hit_tokens") or 0
    miss = usage.get("prompt_cache_miss_tokens")
    if miss is None:  # provider did not split cache hits: bill all prompt tokens as misses
        miss = (usage.get("prompt_tokens") or 0) - hit
    out = usage.get("completion_tokens") or 0
    return (hit * prices["input_cache_hit"] + miss * prices["input_cache_miss"]
            + out * prices["output"]) / 1_000_000


class FakeLLM:
    """Deterministic, offline stand-in for --dry-run: tidy echoes the input with a
    capital and a full stop, translate echoes the draft, flag picks every 4th word."""
    model_id = "fake-dry-run"

    def complete(self, prompt: str, task: str) -> tuple[str, dict]:
        body = prompt.rsplit("\n\n", 1)[-1]
        if task == "tidy":
            hyp = body.split("\n", 1)[-1].strip()
            reply = {"tidy": (hyp[:1].upper() + hyp[1:] + ".") if hyp else ""}
        elif task == "translate":
            reply = {"translation": body.split("\n", 1)[-1].strip()}
        else:
            n = sum(1 for line in body.splitlines()[1:] if ":" in line)
            reply = {"flagged": list(range(1, n + 1, 4))}
        usage = {"prompt_tokens": len(prompt) // 4, "prompt_cache_hit_tokens": 0,
                 "prompt_cache_miss_tokens": len(prompt) // 4, "completion_tokens": 20}
        return json.dumps(reply), usage


class DeepSeekLLM:
    def __init__(self, model: str, base_url: str, extra_body: dict | None, timeout: float):
        from openai import OpenAI  # Apache-2.0; DeepSeek exposes an OpenAI-format API
        key = os.environ.get("DEEPSEEK_API_KEY")
        if not key:
            raise SystemExit("DEEPSEEK_API_KEY is not set")
        self.client = OpenAI(api_key=key, base_url=base_url, timeout=timeout, max_retries=2)
        self.model_id = model
        self.extra_body = extra_body or None

    def complete(self, prompt: str, task: str) -> tuple[str, dict]:
        resp = self.client.chat.completions.create(
            model=self.model_id, temperature=0,
            messages=[{"role": "system", "content": SYSTEM}, {"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
            extra_body=self.extra_body)
        self.model_id = resp.model or self.model_id   # record the exact served model
        u = resp.usage.model_dump() if resp.usage else {}
        details = u.get("completion_tokens_details") or {}
        u["reasoning_tokens"] = details.get("reasoning_tokens") or 0
        return resp.choices[0].message.content or "", u


# ---------------------------------------------------------------- the graph
class SpikeState(TypedDict, total=False):
    hyp: str
    draft_en: str
    tidy: dict
    translate: dict
    flag: dict


def build_graph(llm):
    from langgraph.graph import END, START, StateGraph  # MIT

    def call(task: str, prompt: str) -> dict:
        t0 = time.perf_counter()
        try:
            text, usage = llm.complete(prompt, task)
            err = ""
        except Exception as e:  # keep going; record the failure class, never the text
            text, usage, err = "", {}, type(e).__name__
        return {"reply": parse_json_reply(text), "usage": usage, "error": err,
                "latency_s": time.perf_counter() - t0}

    def tidy(state: SpikeState) -> dict:
        return {"tidy": call("tidy", TIDY.format(hyp=state["hyp"]))}

    def translate(state: SpikeState) -> dict:
        return {"translate": call("translate", TRANSLATE.format(hyp=state["hyp"],
                                                                draft=state["draft_en"]))}

    def flag(state: SpikeState) -> dict:
        words = normalise(state["hyp"]).split()
        numbered = "\n".join(f"{k}: {w}" for k, w in enumerate(words, start=1))
        return {"flag": call("flag", FLAG.format(numbered=numbered))}

    g = StateGraph(SpikeState)
    for name, fn in (("tidy", tidy), ("translate", translate), ("flag", flag)):
        g.add_node(name, fn)
        g.add_edge(START, name)   # three independent helpers run in parallel
        g.add_edge(name, END)
    return g.compile()


# ---------------------------------------------------------------- per-row scoring
ROW_FIELDS = [
    "file_id", "reference_ha", "hypothesis_ha", "reference_en", "opus_mt_en",
    "tidy_text", "tidy_word_changes", "hyp_words", "hyp_word_edits", "tidy_word_edits",
    "ref_words", "translation_en", "chrf_opus", "chrf_fixed",
    "flagged_words", "true_error_words", "flag_tp", "flag_fp", "flag_fn",
    "tidy_ok", "translate_ok", "flag_ok", "errors",
    "prompt_tokens", "cache_hit_tokens", "completion_tokens", "reasoning_tokens",
    "cost_usd", "latency_tidy_s", "latency_translate_s", "latency_flag_s", "latency_row_s",
    "model_id", "prompt_version", "asr_model_id", "opus_mt_model_id",
]


def score_row(src: dict, out: dict, prices: dict, model_id: str, row_s: float) -> dict:
    hyp, ref_ha = src["hypothesis_ha"], src["reference_ha"]
    hyp_w = normalise(hyp).split()
    ref_w = normalise(ref_ha).split()
    base = wer_cer(ref_ha, hyp)

    t = out["tidy"]
    tidy_text = (t["reply"] or {}).get("tidy") if isinstance(t["reply"], dict) else None
    tidy_ok = isinstance(tidy_text, str) and bool(tidy_text.strip())
    if tidy_ok:
        tidy_changes = wer_cer(hyp, tidy_text)["word_edits"]
        tidy_edits = wer_cer(ref_ha, tidy_text)["word_edits"]
    else:
        tidy_text, tidy_changes, tidy_edits = "", "", ""

    tr = out["translate"]
    fixed = (tr["reply"] or {}).get("translation") if isinstance(tr["reply"], dict) else None
    translate_ok = isinstance(fixed, str) and bool(fixed.strip())
    fixed = fixed if translate_ok else ""

    fl = out["flag"]
    raw = (fl["reply"] or {}).get("flagged") if isinstance(fl["reply"], dict) else None
    flag_ok = isinstance(raw, list)
    flagged = sorted({int(k) - 1 for k in (raw or [])
                      if isinstance(k, (int, float, str)) and str(k).strip().lstrip("-").isdigit()
                      and 1 <= int(k) <= len(hyp_w)})
    truth = align_hyp_errors(ref_w, hyp_w)
    true_idx = {k for k, wrong in enumerate(truth) if wrong}
    tp = len(true_idx & set(flagged)) if flag_ok else ""
    fp = len(set(flagged) - true_idx) if flag_ok else ""
    fn = len(true_idx - set(flagged)) if flag_ok else ""

    usages = [out[k]["usage"] for k in ("tidy", "translate", "flag")]
    cost = sum(row_cost(u, prices) for u in usages if u)
    errors = ";".join(f"{k}:{out[k]['error']}" for k in ("tidy", "translate", "flag") if out[k]["error"])
    return {
        "file_id": src["file_id"], "reference_ha": ref_ha, "hypothesis_ha": hyp,
        "reference_en": src["reference_en"], "opus_mt_en": src["opus_mt_en"],
        "tidy_text": tidy_text, "tidy_word_changes": tidy_changes, "hyp_words": len(hyp_w),
        "hyp_word_edits": base["word_edits"], "tidy_word_edits": tidy_edits,
        "ref_words": base["ref_words"], "translation_en": fixed,
        "chrf_opus": f"{chrf(src['opus_mt_en'], src['reference_en']):.2f}",
        "chrf_fixed": f"{chrf(fixed, src['reference_en']):.2f}" if translate_ok else "",
        "flagged_words": " ".join(str(k + 1) for k in flagged) if flag_ok else "",
        "true_error_words": " ".join(str(k + 1) for k in sorted(true_idx)),
        "flag_tp": tp, "flag_fp": fp, "flag_fn": fn,
        "tidy_ok": int(tidy_ok), "translate_ok": int(translate_ok), "flag_ok": int(flag_ok),
        "errors": errors,
        "prompt_tokens": sum(u.get("prompt_tokens") or 0 for u in usages),
        "cache_hit_tokens": sum(u.get("prompt_cache_hit_tokens") or 0 for u in usages),
        "completion_tokens": sum(u.get("completion_tokens") or 0 for u in usages),
        "reasoning_tokens": sum(u.get("reasoning_tokens") or 0 for u in usages),
        "cost_usd": f"{cost:.6f}",
        "latency_tidy_s": f"{out['tidy']['latency_s']:.2f}",
        "latency_translate_s": f"{out['translate']['latency_s']:.2f}",
        "latency_flag_s": f"{out['flag']['latency_s']:.2f}",
        "latency_row_s": f"{row_s:.2f}",
        "model_id": model_id, "prompt_version": PROMPT_VERSION,
        "asr_model_id": src.get("asr_model_id", ""), "opus_mt_model_id": src.get("opus_mt_model_id", ""),
    }


def summarise(rows: list[dict], meta: dict) -> dict:
    def ints(key, rs):
        return sum(int(r[key]) for r in rs if str(r[key]) != "")

    def median(xs):
        xs = sorted(xs)
        if not xs:
            return None
        k = len(xs) // 2
        return xs[k] if len(xs) % 2 else (xs[k - 1] + xs[k]) / 2

    tidy_rows = [r for r in rows if r["tidy_ok"] == "1" or r["tidy_ok"] == 1]
    tr_rows = [r for r in rows if r["translate_ok"] in ("1", 1)]
    fl_rows = [r for r in rows if r["flag_ok"] in ("1", 1)]
    hyp_words = ints("hyp_words", rows)
    cost = sum(float(r["cost_usd"]) for r in rows)

    tp, fp, fn = ints("flag_tp", fl_rows), ints("flag_fp", fl_rows), ints("flag_fn", fl_rows)
    true_wrong = ints("flag_tp", fl_rows) + ints("flag_fn", fl_rows)
    fl_hyp_words = ints("hyp_words", fl_rows)
    precision = tp / (tp + fp) if tp + fp else None
    recall = tp / (tp + fn) if tp + fn else None
    f1 = (2 * precision * recall / (precision + recall)) if precision and recall else None

    before = corpus_rates([{"word_edits": r["hyp_word_edits"], "ref_words": r["ref_words"],
                            "char_edits": 0, "ref_chars": 1} for r in tidy_rows]) if tidy_rows else None
    after = corpus_rates([{"word_edits": r["tidy_word_edits"], "ref_words": r["ref_words"],
                           "char_edits": 0, "ref_chars": 1} for r in tidy_rows]) if tidy_rows else None
    tidy_changes = ints("tidy_word_changes", tidy_rows)
    tidy_hyp_words = ints("hyp_words", tidy_rows)

    return {
        **meta,
        "rows": len(rows),
        "hypothesis_words": hyp_words,
        "tidy": {
            "rows_ok": len(tidy_rows),
            "word_changes": tidy_changes, "hypothesis_words": tidy_hyp_words,
            "word_change_rate": tidy_changes / tidy_hyp_words if tidy_hyp_words else None,
            "rows_with_any_word_change": sum(1 for r in tidy_rows if int(r["tidy_word_changes"]) > 0),
            "hausa_wer_before": before["wer"] if before else None,
            "hausa_wer_after": after["wer"] if after else None,
        },
        "translate": {
            "rows_ok": len(tr_rows),
            "corpus_chrf_opus_mt": corpus_chrf([(r["opus_mt_en"], r["reference_en"]) for r in tr_rows]),
            "corpus_chrf_deepseek_fix": corpus_chrf([(r["translation_en"], r["reference_en"]) for r in tr_rows]),
            "rows_fix_better": sum(1 for r in tr_rows if float(r["chrf_fixed"]) > float(r["chrf_opus"])),
            "rows_fix_worse": sum(1 for r in tr_rows if float(r["chrf_fixed"]) < float(r["chrf_opus"])),
            "reference": "human FLEURS en_us sentence with the same id (CC-BY-4.0)",
        },
        "flag_errors": {
            "rows_ok": len(fl_rows), "tp": tp, "fp": fp, "fn": fn,
            "precision": precision, "recall": recall, "f1": f1,
            "flag_everything_precision": true_wrong / fl_hyp_words if fl_hyp_words else None,
        },
        "speakers": "not measured - single-speaker read speech has no speaker ground truth",
        "cost_usd_total": cost,
        "cost_usd_per_1000_hypothesis_words": 1000 * cost / hyp_words if hyp_words else None,
        "tokens": {k: ints(k, rows) for k in ("prompt_tokens", "cache_hit_tokens",
                                               "completion_tokens", "reasoning_tokens")},
        "latency_s_median": {k: median([float(r[f"latency_{k}_s"]) for r in rows])
                             for k in ("tidy", "translate", "flag", "row")},
        "latency_s_max_row": max((float(r["latency_row_s"]) for r in rows), default=None),
        "rows_with_errors": sum(1 for r in rows if r["errors"]),
    }


# ---------------------------------------------------------------- main
def main(argv=None) -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--run-name")
    ap.add_argument("--dry-run", action="store_true", help="offline fake model, no network, no cost")
    ap.add_argument("--self-test", action="store_true")
    ap.add_argument("--max-usd", type=float, help="hard spend cap for a real run (required)")
    ap.add_argument("--limit", type=int, default=None, help="score at most this many rows")
    ap.add_argument("--model", default=DEFAULT_MODEL)
    ap.add_argument("--base-url", default=DEFAULT_BASE_URL)
    ap.add_argument("--extra-body", default=None, help="JSON passed to the API as extra request body")
    ap.add_argument("--price-input-hit", type=float, default=DEFAULT_PRICES["input_cache_hit"])
    ap.add_argument("--price-input-miss", type=float, default=DEFAULT_PRICES["input_cache_miss"])
    ap.add_argument("--price-output", type=float, default=DEFAULT_PRICES["output"])
    ap.add_argument("--timeout", type=float, default=120.0)
    args = ap.parse_args(argv)

    if args.self_test:
        self_test()
        return
    if not args.run_name:
        ap.error("--run-name is required")
    if not args.dry_run and args.max_usd is None:
        ap.error("a real run needs --max-usd (owner-approved spend cap)")

    prices = {"input_cache_hit": args.price_input_hit, "input_cache_miss": args.price_input_miss,
              "output": args.price_output}
    llm = FakeLLM() if args.dry_run else DeepSeekLLM(
        args.model, args.base_url, json.loads(args.extra_body) if args.extra_body else None, args.timeout)
    graph = build_graph(llm)

    with IN.open(encoding="utf-8", newline="") as f:
        src_rows = list(csv.DictReader(f))
    if args.limit:
        src_rows = src_rows[:args.limit]

    out_dir = HERE / "results"
    per_row = out_dir / f"{args.run_name}-per-row.csv"
    done: list[dict] = []
    if per_row.exists():  # resume: never pay twice for a finished row
        with per_row.open(encoding="utf-8", newline="") as f:
            done = list(csv.DictReader(f))
    done_ids = {r["file_id"] for r in done}
    spent = sum(float(r["cost_usd"]) for r in done)
    worst_row = max((float(r["cost_usd"]) for r in done), default=0.01)

    new_file = not per_row.exists()
    stopped_for_cap = False
    with per_row.open("a", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=ROW_FIELDS)
        if new_file:
            w.writeheader()
        for src in src_rows:
            if src["file_id"] in done_ids:
                continue
            if args.max_usd is not None and spent + worst_row > args.max_usd:
                stopped_for_cap = True
                break
            t0 = time.perf_counter()
            out = graph.invoke({"hyp": src["hypothesis_ha"], "draft_en": src["opus_mt_en"]})
            row = score_row(src, out, prices, llm.model_id, time.perf_counter() - t0)
            w.writerow(row)
            f.flush()
            done.append({k: str(v) for k, v in row.items()})
            c = float(row["cost_usd"])
            spent += c
            worst_row = max(worst_row, c)
            print(f"row {len(done)}/{len(src_rows)} ok={row['tidy_ok']}{row['translate_ok']}"
                  f"{row['flag_ok']} cost_usd={c:.5f} spent={spent:.4f}", flush=True)

    meta = {
        "run_name": args.run_name,
        "command": "python " + " ".join([Path(sys.argv[0]).as_posix()] + sys.argv[1:]),
        "finished_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "model_requested": "fake-dry-run" if args.dry_run else args.model,
        "model_served": llm.model_id, "base_url": None if args.dry_run else args.base_url,
        "extra_body": args.extra_body, "prompt_version": PROMPT_VERSION,
        "prices_usd_per_1m": prices,
        "prices_source": "api-docs.deepseek.com/quick_start/pricing, deepseek-flash PEAK, read 2026-12-21",
        "max_usd": args.max_usd, "stopped_for_cap": stopped_for_cap,
        "input": IN.relative_to(REPO).as_posix(),
        "limitations": [
            "FLEURS is read speech, not interviews; results do not show interview performance.",
            "Single speaker per clip: speaker-label helper not measured.",
            "chrF against one human reference understates valid paraphrases; spot-check by a Hausa-English reader is required.",
            "Flag ground truth is a minimum-edit alignment; some 'errors' are spelling variants the reference also allows.",
            "Small sample; no statistical significance is claimed.",
        ],
    }
    summary = summarise(done, meta)
    (out_dir / f"{args.run_name}-summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")

    spot = out_dir / f"{args.run_name}-spot-check.csv"
    with spot.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["file_id", "hausa_asr", "opus_mt_draft", "deepseek_fix", "human_english",
                    "fix_better_worse_same (fill in)", "meaning_added_or_lost (fill in)", "note"])
        for r in done[:10]:
            w.writerow([r["file_id"], r["hypothesis_ha"], r["opus_mt_en"], r["translation_en"],
                        r["reference_en"], "", "", ""])
    print(f"rows={summary['rows']} spent_usd={summary['cost_usd_total']:.4f} "
          f"stopped_for_cap={stopped_for_cap} -> {per_row.name}, {args.run_name}-summary.json")


if __name__ == "__main__":
    main()
