"""Step 3 of the agent spike: run the DeepSeek helper team in its product order
(T60 plan) as a LangGraph graph on public FLEURS rows - Hausa and English - and score
every step. Feasibility and prompt-tuning evidence only: no app code, no personal data.

  # no network, fake model - checks the whole pipeline, the retry path and the scoring
  python evaluation/agent-spike/spike.py --dry-run --run-name dry
  # real run - needs DEEPSEEK_API_KEY in the environment and the owner-approved spend cap
  python evaluation/agent-spike/spike.py --run-name team-52 --max-usd 0.50
  # stdlib-only checks of the scoring helpers
  python evaluation/agent-spike/spike.py --self-test

Team order (the "team leader" is the graph's routing):
  1 clean-up  +  2 mistake finder   (run in parallel on the speech-model text)
  3 translator                      (Hausa only; gets the clean text, mistake notes and the
                                     phone's opus-mt draft as a hint; English skips it)
  4 polisher                        (makes the English read well without changing meaning)
  5 checker                         (final English vs the original transcript: added or lost
                                     meaning? If not ok: ONE retry through translator/polisher
                                     with the checker's notes; what remains is a warning)
  Speaker labels and training prep are product steps not exercised here: FLEURS is
  single-speaker read speech with no names, so there is nothing to measure them against.

Input:  results/selection-with-opus.csv (prepare.py, then opus_mt_baseline.py)
Output: results/<run>-per-row.csv   one row per sentence: texts + per-step scores
        results/<run>-summary.json  per-language metrics, cost, latency, command, prices
        results/<run>-spot-check.csv first 10 rows per language side by side, for a human

What is measured:
  clean-up        speech-model WER against the source-language reference before and after
                  (clean-up may fix obvious slips, so WER should drop or stay), words changed.
  mistake finder  word precision/recall of flagged speech-model words against the words the
                  speech model actually got wrong (alignment to the reference), and how often
                  a suggested word equals the reference word.
  English output  chrF (character n-gram F-score, beta 2) against the human FLEURS English
                  sentence at each stage: Hausa - opus-mt draft, translator, final;
                  English - speech-model text, clean-up, final.
  checker         rows flagged on the first check, rows retried, rows still flagged or not
                  re-checkable after the retry, rows the user would see warnings on, and chrF
                  of the final before vs after the retry (on rows where both exist).
Cost uses the prices passed in (default: DeepSeek peak list price for deepseek-flash,
checked 21 Dec 2026) and the usage the API returns, including reasoning tokens.

The API key is read from DEEPSEEK_API_KEY only; it is never written anywhere.
Console output is counts only - no sentence text. The spend cap is soft: it is checked
before each row, so one row can overshoot it. Rows where every call failed are not recorded
(a rerun retries them); three such rows in a row stop the run.
"""
from __future__ import annotations

import argparse
import csv
import json
import operator
import os
import sys
import time
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Annotated, TypedDict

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
PROMPT_VERSION = "spike-2026-12-21b"
DEFAULT_MODEL = "deepseek-flash"
DEFAULT_BASE_URL = "https://api.deepseek.com"
# USD per 1M tokens, deepseek-flash PEAK list price (api-docs.deepseek.com/quick_start/pricing,
# read 21 Dec 2026). Off-peak is half. Peak is used so estimates err high.
DEFAULT_PRICES = {"input_cache_hit": 0.006, "input_cache_miss": 0.30, "output": 1.20}
LANG_NAME = {"ha": "Hausa", "en": "English"}
STEPS = ("cleanup", "mistakes", "translate", "polish", "check")

# ---------------------------------------------------------------- prompts
SYSTEM = ("You are one member of a team that turns machine transcripts of Hausa or English "
          "speech into a faithful, readable English text for an NGO. You never invent "
          "content. Reply with a single JSON object and nothing else.")

CLEANUP = ("Below is a raw {lang} speech-recognition transcript.\n"
           "Add sentence case and punctuation, and fix only obvious recognition slips: a word "
           "wrongly split or joined, or a clear misspelling of a common {lang} word. Do not "
           "paraphrase, translate, reorder, add or remove content. Keep it in {lang}.\n"
           'Reply as {{"clean": "<text>"}}.\n\nTranscript:\n{hyp}')

MISTAKES = ("Below is a {lang} speech-recognition transcript with each word numbered.\n"
            "List the words that are probably mis-recognised (wrong word, wrong spelling, a "
            "word wrongly split or joined), each with the word the speaker most likely said. "
            "Do not list words you think are right.\n"
            'Reply as {{"flagged": [{{"n": <word number>, "suggest": "<word>"}}]}}.\n\n'
            "Words:\n{numbered}")

TRANSLATE = ("Below is a Hausa speech-recognition transcript (cleaned, but it may still contain "
             "recognition errors), notes on words that are probably mis-recognised, and a draft "
             "English machine translation.\n"
             "Write the best faithful English translation of what the speaker most likely said. "
             "Use the draft where it is right; fix it where it is wrong or incomplete. Do not add "
             "facts that are not in the Hausa.{feedback}\n"
             'Reply as {{"translation": "<english>"}}.\n\nHausa:\n{clean}\n\n'
             "Probably mis-recognised:\n{notes}\n\nDraft English:\n{draft}")

POLISH = ("Below is an English text made from a speech transcript{source_note}.\n"
          "Make it read as clear, correct English: grammar, punctuation, word choice. Keep "
          "every fact, name and number; do not add, drop or soften meaning; do not summarise."
          "{notes_block}{feedback}\n"
          'Reply as {{"final": "<english>"}}.\n\nText:\n{text}')

CHECK = ("Below is the original {lang} speech-recognition transcript and the final English "
         "text made from it.\n"
         "Check the final English against the original: is any meaning added that is not in "
         "the original, or lost from it, or changed (names, numbers, negation, who did what)? "
         "Ignore style, and ignore fixes of obvious recognition errors.\n"
         'Reply as {{"ok": true|false, "issues": ["<short description>", ...]}}.\n\n'
         "Original ({lang}):\n{hyp}\n\nFinal English:\n{final}")

FEEDBACK = ("\nA checker found these problems in the previous attempt; fix them:\n{issues}")


# ---------------------------------------------------------------- scoring helpers (stdlib)
def align_hyp_detail(ref_words: list[str], hyp_words: list[str]) -> list[tuple[bool, str | None]]:
    """For each hypothesis word: (wrong, reference word it stands for). wrong is True for a
    substitution or insertion in a minimum-edit alignment (ties prefer match/sub); the
    reference word is None for an insertion."""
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
    out: list[tuple[bool, str | None]] = [(False, None)] * m
    i, j = n, m
    while i > 0 or j > 0:
        if i > 0 and j > 0 and d[i][j] == d[i - 1][j - 1] + (ref_words[i - 1] != hyp_words[j - 1]):
            out[j - 1] = (ref_words[i - 1] != hyp_words[j - 1], ref_words[i - 1])
            i, j = i - 1, j - 1
        elif j > 0 and d[i][j] == d[i][j - 1] + 1:
            out[j - 1] = (True, None)   # insertion
            j -= 1
        else:
            i -= 1                      # deletion: no hypothesis word to blame
    return out


def align_hyp_errors(ref_words: list[str], hyp_words: list[str]) -> list[bool]:
    return [wrong for wrong, _ in align_hyp_detail(ref_words, hyp_words)]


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


def corpus_chrf(pairs: list[tuple[str, str]]) -> float | None:
    tot = None
    for h, r in pairs:
        s = chrf_stats(h, r)
        tot = s if tot is None else [tuple(a + b for a, b in zip(x, y)) for x, y in zip(tot, s)]
    return chrf_from_stats(tot) if tot else None


def parse_json_reply(text: str):
    t = (text or "").strip()
    if t.startswith("```"):
        t = t.strip("`")
        t = t[t.find("{"):] if "{" in t else t
    a, b = t.find("{"), t.rfind("}")
    if a < 0 or b < a:
        return None
    try:
        v = json.loads(t[a:b + 1])
    except json.JSONDecodeError:
        return None
    return v if isinstance(v, dict) else None


def parse_flags(raw, n_words: int) -> tuple[bool, dict[int, str]]:
    """Mistake-finder reply -> (well formed, {0-based word index: suggestion}). Accepts
    [{"n": 3, "suggest": "x"}] and, leniently, a bare list of word numbers."""
    if not isinstance(raw, list):
        return False, {}
    out: dict[int, str] = {}
    for item in raw:
        num, sug = (item.get("n"), item.get("suggest")) if isinstance(item, dict) else (item, None)
        try:
            k = int(str(num).strip())
        except (TypeError, ValueError):
            continue
        if 1 <= k <= n_words:
            out[k - 1] = sug if isinstance(sug, str) else ""
    return True, out


def text_of(reply, key: str) -> str | None:
    v = reply.get(key) if isinstance(reply, dict) else None
    return v if isinstance(v, str) and v.strip() else None


def row_cost(usage: dict, prices: dict) -> float:
    hit = usage.get("prompt_cache_hit_tokens") or 0
    miss = usage.get("prompt_cache_miss_tokens")
    if miss is None:  # provider did not split cache hits: bill all prompt tokens as misses
        miss = (usage.get("prompt_tokens") or 0) - hit
    out = usage.get("completion_tokens") or 0
    return (hit * prices["input_cache_hit"] + miss * prices["input_cache_miss"]
            + out * prices["output"]) / 1_000_000


def self_test() -> None:
    assert align_hyp_errors("a b c".split(), "a x c".split()) == [False, True, False]
    assert align_hyp_errors("a b c".split(), "a b y c".split()) == [False, False, True, False]
    assert align_hyp_errors("a b c".split(), "a c".split()) == [False, False]
    assert align_hyp_errors([], ["z"]) == [True]
    assert align_hyp_detail("a b c".split(), "a x c".split())[1] == (True, "b")
    assert align_hyp_detail("a b c".split(), "a b y c".split())[2] == (True, None)
    assert abs(chrf("the cat sat", "the cat sat") - 100.0) < 1e-9
    assert chrf("zzzz", "the cat sat") == 0.0
    assert 0 < chrf("the cat sit", "the cat sat") < 100
    assert abs(corpus_chrf([("ab", "ab")]) - 100.0) < 1e-9
    assert corpus_chrf([]) is None
    assert parse_json_reply('```json\n{"clean": "A."}\n```') == {"clean": "A."}
    assert parse_json_reply("not json") is None
    assert parse_json_reply("[1, 2]") is None
    assert parse_flags([{"n": 2, "suggest": "b"}, {"n": 9}, "1"], 3) == (True, {1: "b", 0: ""})
    assert parse_flags("x", 3) == (False, {})
    assert text_of({"final": "  "}, "final") is None and text_of({"final": "A"}, "final") == "A"
    assert row_cost({"prompt_cache_hit_tokens": 0, "prompt_cache_miss_tokens": 1_000_000,
                     "completion_tokens": 0}, DEFAULT_PRICES) == DEFAULT_PRICES["input_cache_miss"]
    print("self-test: ok")


# ---------------------------------------------------------------- model clients
class FakeLLM:
    """Deterministic, offline stand-in for --dry-run. It reads the structured fields, not
    the prompt: clean-up capitalises and adds a full stop; the mistake finder flags every
    4th word and suggests it unchanged; the translator echoes the draft; the polisher echoes
    its input; the checker fails the first check on rows with an odd word count (so the
    retry path runs) and passes the retry."""
    model_id = "fake-dry-run"

    def complete(self, task: str, prompt: str, fields: dict) -> tuple[str, dict]:
        if task == "cleanup":
            h = fields["hyp"].strip()
            reply = {"clean": (h[:1].upper() + h[1:] + ".") if h else ""}
        elif task == "mistakes":
            words = fields["words"]
            reply = {"flagged": [{"n": k, "suggest": words[k - 1]} for k in range(1, len(words) + 1, 4)]}
        elif task == "translate":
            reply = {"translation": fields["draft"]}
        elif task == "polish":
            reply = {"final": fields["text"]}
        else:
            fail = fields["attempt"] == 0 and len(fields["hyp"].split()) % 2 == 1
            reply = {"ok": not fail, "issues": ["fake issue"] if fail else []}
        usage = {"prompt_tokens": len(prompt) // 4, "prompt_cache_hit_tokens": 0,
                 "prompt_cache_miss_tokens": len(prompt) // 4, "completion_tokens": 20,
                 "reasoning_tokens": 0}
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

    def complete(self, task: str, prompt: str, fields: dict) -> tuple[str, dict]:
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
class TeamState(TypedDict, total=False):
    language: str        # "ha" | "en"
    hyp: str             # speech-model output (the locked original)
    draft_en: str        # phone opus-mt draft (Hausa only)
    clean: str           # clean-up output (falls back to hyp if the step failed)
    flags: dict          # {0-based word index: suggestion}
    flags_ok: bool
    translation: str     # latest translator output (Hausa)
    translation_first: str
    final: str           # latest polisher output
    final_first: str
    check_first: dict    # {"ok": bool, "issues": [...]} or {} if the step failed
    check_last: dict
    attempt: int         # 0 first pass, 1 after the one retry
    feedback: str
    calls: Annotated[list, operator.add]   # one record per model call (step, attempt, usage, ...)


def build_graph(llm):
    from langgraph.graph import END, START, StateGraph  # MIT

    def call(step: str, attempt: int, prompt: str, fields: dict) -> tuple[dict | None, dict]:
        t0 = time.perf_counter()
        try:
            text, usage = llm.complete(step, prompt, fields)
            err = ""
        except Exception as e:  # keep going; record the failure class, never the text
            text, usage, err = "", {}, type(e).__name__
        reply = parse_json_reply(text)
        if not err and reply is None:
            err = "BadJSON"
        rec = {"step": step, "attempt": attempt, "usage": usage, "error": err,
               "latency_s": time.perf_counter() - t0}
        return reply, rec

    def lang(state) -> str:
        return LANG_NAME[state["language"]]

    def words_of(state) -> list[str]:
        return normalise(state["hyp"]).split()

    def notes_of(state) -> str:
        words, flags = words_of(state), state.get("flags") or {}
        lines = [f"- {words[k]}" + (f" (maybe: {s})" if s else "") for k, s in sorted(flags.items())]
        return "\n".join(lines) or "(none)"

    def cleanup(state: TeamState) -> dict:
        reply, rec = call("cleanup", 0, CLEANUP.format(lang=lang(state), hyp=state["hyp"]),
                          {"hyp": state["hyp"]})
        clean = text_of(reply, "clean")
        return {"clean": clean or state["hyp"], "calls": [rec | {"ok": clean is not None}]}

    def mistakes(state: TeamState) -> dict:
        words = words_of(state)
        numbered = "\n".join(f"{k}: {w}" for k, w in enumerate(words, start=1))
        reply, rec = call("mistakes", 0, MISTAKES.format(lang=lang(state), numbered=numbered),
                          {"words": words})
        ok, flags = parse_flags((reply or {}).get("flagged"), len(words))
        return {"flags": flags, "flags_ok": ok, "calls": [rec | {"ok": ok}]}

    def leader(state: TeamState) -> dict:   # join point after the two parallel helpers
        return {"attempt": 0, "feedback": ""}

    def route_after_leader(state: TeamState) -> str:
        return "translate" if state["language"] == "ha" else "polish"

    def translate(state: TeamState) -> dict:
        a = state.get("attempt", 0)
        reply, rec = call("translate", a, TRANSLATE.format(
            clean=state["clean"], notes=notes_of(state), draft=state.get("draft_en") or "(none)",
            feedback=state.get("feedback", "")), {"draft": state.get("draft_en") or ""})
        tr = text_of(reply, "translation")
        out = {"translation": tr or state.get("translation") or state.get("draft_en") or "",
               "calls": [rec | {"ok": tr is not None}]}
        if a == 0:
            out["translation_first"] = tr or ""
        return out

    def polish(state: TeamState) -> dict:
        a = state.get("attempt", 0)
        if state["language"] == "ha":
            text, source_note, notes_block = state["translation"], " (translated from Hausa)", ""
        else:
            text, source_note = state["clean"], " (English speech; may contain recognition errors)"
            notes_block = ("\nWords that are probably mis-recognised - correct them only if the "
                           "context makes the right word clear:\n" + notes_of(state))
        reply, rec = call("polish", a, POLISH.format(
            text=text, source_note=source_note, notes_block=notes_block,
            feedback=state.get("feedback", "")), {"text": text})
        fin = text_of(reply, "final")
        out = {"final": fin or text, "calls": [rec | {"ok": fin is not None}]}
        if a == 0:
            out["final_first"] = fin or text
        return out

    def check(state: TeamState) -> dict:
        a = state.get("attempt", 0)
        reply, rec = call("check", a, CHECK.format(lang=lang(state), hyp=state["hyp"],
                                                   final=state["final"]),
                          {"hyp": state["hyp"], "attempt": a})
        ok = reply.get("ok") if isinstance(reply, dict) else None
        issues = reply.get("issues") if isinstance(reply, dict) else None
        result = ({"ok": ok, "issues": [str(i) for i in (issues or []) if str(i).strip()]}
                  if isinstance(ok, bool) else {})
        out = {"check_last": result, "calls": [rec | {"ok": bool(result)}]}
        if a == 0:
            out["check_first"] = result
            if result and not result["ok"]:   # one retry, with the checker's notes
                out["attempt"] = 1
                out["feedback"] = FEEDBACK.format(
                    issues="\n".join(f"- {i}" for i in result["issues"]) or "- (unspecified)")
        return out

    g = StateGraph(TeamState)
    for name, fn in (("cleanup", cleanup), ("mistakes", mistakes), ("leader", leader),
                     ("translate", translate), ("polish", polish), ("check", check)):
        g.add_node(name, fn)
    g.add_edge(START, "cleanup")
    g.add_edge(START, "mistakes")
    g.add_edge(["cleanup", "mistakes"], "leader")
    g.add_conditional_edges("leader", route_after_leader, ["translate", "polish"])
    g.add_edge("translate", "polish")
    g.add_edge("polish", "check")
    # After a retry the checker runs with attempt == 1; a failed first check sets attempt to 1
    # in the same update, so tell the two apart by how many check calls were made.
    g.add_conditional_edges(
        "check",
        lambda s: (("translate" if s["language"] == "ha" else "polish")
                   if s.get("attempt") == 1 and sum(c["step"] == "check" for c in s["calls"]) == 1
                   else END),
        ["translate", "polish", END])
    return g.compile()


# ---------------------------------------------------------------- per-row scoring
ROW_FIELDS = [
    "row_key", "language", "file_id", "reference_src", "hypothesis_src", "reference_en", "opus_mt_en",
    "clean_text", "clean_ok", "clean_word_changes", "hyp_words", "ref_words",
    "hyp_word_edits", "clean_word_edits",
    "mistakes_ok", "flagged_words", "true_error_words", "flag_tp", "flag_fp", "flag_fn",
    "suggest_tp_with_word", "suggest_correct",
    "translation_first", "final_first", "final_en", "final_first_ok", "final_ok",
    "chrf_asr", "chrf_clean", "chrf_opus", "chrf_translation", "chrf_final_first", "chrf_final",
    "check_first_ok", "retried", "check_last_ok", "check_unchecked_after_retry",
    "warnings", "warning_count",
    "errors", "calls", "prompt_tokens", "cache_hit_tokens", "completion_tokens", "reasoning_tokens",
    "cost_usd", *[f"latency_{s}_s" for s in STEPS], "latency_row_s",
    "model_id", "prompt_version", "asr_model_id", "opus_mt_model_id",
]


def fmt(x) -> str:
    return "" if x is None else f"{x:.2f}"


def score_row(src: dict, out: dict, prices: dict, model_id: str, row_s: float) -> dict:
    lang = src["language"]
    hyp, ref_src, ref_en = src["hypothesis_src"], src["reference_src"], src["reference_en"]
    hyp_w, ref_w = normalise(hyp).split(), normalise(ref_src).split()
    base = wer_cer(ref_src, hyp)
    calls = out.get("calls", [])
    by_step = {s: [c for c in calls if c["step"] == s] for s in STEPS}

    clean_ok = bool(by_step["cleanup"]) and by_step["cleanup"][0]["ok"]
    clean = out.get("clean", hyp) if clean_ok else ""
    clean_changes = wer_cer(hyp, clean)["word_edits"] if clean_ok else ""
    clean_edits = wer_cer(ref_src, clean)["word_edits"] if clean_ok else ""

    flags_ok = bool(out.get("flags_ok"))
    flags = out.get("flags") or {}
    detail = align_hyp_detail(ref_w, hyp_w)
    true_idx = {k for k, (wrong, _) in enumerate(detail) if wrong}
    tp_idx = true_idx & set(flags)
    sug_with_word = [k for k in tp_idx if detail[k][1] is not None]   # insertions have no right word
    sug_correct = sum(1 for k in sug_with_word if flags[k] and normalise(flags[k]) == detail[k][1])

    polish_calls = by_step["polish"]
    final_first_ok = bool(polish_calls) and polish_calls[0]["ok"]
    final_ok = bool(polish_calls) and polish_calls[-1]["ok"]   # the text the user would get
    final = out.get("final", "") if final_ok else ""
    final_first = out.get("final_first", "") if final_first_ok else ""
    tr_first = out.get("translation_first", "")
    chk1 = out.get("check_first") or {}
    retried = int(len(by_step["check"]) > 1)
    # result of the last check that ran; {} if that call failed or could not be parsed
    chk2 = (out.get("check_last") or {}) if by_step["check"] and by_step["check"][-1]["ok"] else {}
    if not chk1 and not retried:
        warnings = ["final English could not be checked"]
    elif retried and not chk2:
        warnings = ["checker flagged the first version; the revised version could not be re-checked"]
    elif chk2 and not chk2["ok"]:
        warnings = chk2.get("issues") or ["checker flagged a problem but gave no detail"]
    else:
        warnings = []

    usages = [c["usage"] for c in calls if c["usage"]]
    cost = sum(row_cost(u, prices) for u in usages)
    errors = ";".join(f"{c['step']}{c['attempt']}:{c['error']}" for c in calls if c["error"])
    return {
        "row_key": src["row_key"], "language": lang, "file_id": src["file_id"],
        "reference_src": ref_src, "hypothesis_src": hyp, "reference_en": ref_en,
        "opus_mt_en": src.get("opus_mt_en", ""),
        "clean_text": clean, "clean_ok": int(clean_ok), "clean_word_changes": clean_changes,
        "hyp_words": len(hyp_w), "ref_words": base["ref_words"],
        "hyp_word_edits": base["word_edits"], "clean_word_edits": clean_edits,
        "mistakes_ok": int(flags_ok),
        "flagged_words": " ".join(str(k + 1) for k in sorted(flags)) if flags_ok else "",
        "true_error_words": " ".join(str(k + 1) for k in sorted(true_idx)),
        "flag_tp": len(tp_idx) if flags_ok else "",
        "flag_fp": len(set(flags) - true_idx) if flags_ok else "",
        "flag_fn": len(true_idx - set(flags)) if flags_ok else "",
        "suggest_tp_with_word": len(sug_with_word) if flags_ok else "",
        "suggest_correct": sug_correct if flags_ok else "",
        "translation_first": tr_first, "final_first": final_first, "final_en": final,
        "final_first_ok": int(final_first_ok), "final_ok": int(final_ok),
        "chrf_asr": fmt(chrf(hyp, ref_en)) if lang == "en" else "",
        "chrf_clean": fmt(chrf(clean, ref_en)) if lang == "en" and clean_ok else "",
        "chrf_opus": fmt(chrf(src["opus_mt_en"], ref_en)) if lang == "ha" else "",
        "chrf_translation": fmt(chrf(tr_first, ref_en)) if lang == "ha" and tr_first else "",
        "chrf_final_first": fmt(chrf(final_first, ref_en)) if final_first_ok else "",
        "chrf_final": fmt(chrf(final, ref_en)) if final_ok else "",
        "check_first_ok": "" if not chk1 else int(chk1["ok"]),
        "retried": retried,
        "check_last_ok": "" if not chk2 else int(chk2["ok"]),
        "check_unchecked_after_retry": int(bool(retried and not chk2)),
        "warnings": " | ".join(warnings), "warning_count": len(warnings),
        "errors": errors, "calls": len(calls),
        "prompt_tokens": sum(u.get("prompt_tokens") or 0 for u in usages),
        "cache_hit_tokens": sum(u.get("prompt_cache_hit_tokens") or 0 for u in usages),
        "completion_tokens": sum(u.get("completion_tokens") or 0 for u in usages),
        "reasoning_tokens": sum(u.get("reasoning_tokens") or 0 for u in usages),
        "cost_usd": f"{cost:.6f}",
        **{f"latency_{s}_s": f"{sum(c['latency_s'] for c in by_step[s]):.2f}" for s in STEPS},
        "latency_row_s": f"{row_s:.2f}",
        "model_id": model_id, "prompt_version": PROMPT_VERSION,
        "asr_model_id": src.get("asr_model_id", ""), "opus_mt_model_id": src.get("opus_mt_model_id", ""),
    }


def summarise_lang(rows: list[dict]) -> dict:
    def ints(key, rs):
        return sum(int(r[key]) for r in rs if str(r[key]) != "")

    def median(xs):
        xs = sorted(xs)
        if not xs:
            return None
        k = len(xs) // 2
        return xs[k] if len(xs) % 2 else (xs[k - 1] + xs[k]) / 2

    def ok(r, key):
        return str(r[key]) == "1"

    clean_rows = [r for r in rows if ok(r, "clean_ok")]
    fl_rows = [r for r in rows if ok(r, "mistakes_ok")]
    fin_rows = [r for r in rows if ok(r, "final_ok")]
    hyp_words = ints("hyp_words", rows)
    cost = sum(float(r["cost_usd"]) for r in rows)

    def wer_of(key, rs):
        if not rs:
            return None
        return corpus_rates([{"word_edits": r[key], "ref_words": r["ref_words"],
                              "char_edits": 0, "ref_chars": 1} for r in rs])["wer"]

    tp, fp, fn = ints("flag_tp", fl_rows), ints("flag_fp", fl_rows), ints("flag_fn", fl_rows)
    fl_hyp_words = ints("hyp_words", fl_rows)
    precision = tp / (tp + fp) if tp + fp else None
    recall = tp / (tp + fn) if tp + fn else None
    f1 = ((2 * precision * recall / (precision + recall)) if precision + recall else 0.0) \
        if precision is not None and recall is not None else None
    sug_n, sug_ok = ints("suggest_tp_with_word", fl_rows), ints("suggest_correct", fl_rows)

    def cc(key, rs):
        return corpus_chrf([(r[key], r["reference_en"]) for r in rs])

    is_ha = bool(rows) and rows[0]["language"] == "ha"
    # every stage on the same rows: those where every stage produced text
    common = [r for r in rows if ok(r, "final_ok") and ok(r, "final_first_ok")
              and (r["translation_first"] if is_ha else ok(r, "clean_ok"))]
    chrf_stages = ({"opus_mt_draft": cc("opus_mt_en", common),
                    "translator": cc("translation_first", common),
                    "final_first_attempt": cc("final_first", common), "final": cc("final_en", common)}
                   if is_ha else
                   {"speech_model": cc("hypothesis_src", common), "clean_up": cc("clean_text", common),
                    "final_first_attempt": cc("final_first", common), "final": cc("final_en", common)})
    retried = [r for r in common if ok(r, "retried")]
    return {
        "rows": len(rows), "hypothesis_words": hyp_words,
        "clean_up": {
            "rows_ok": len(clean_rows),
            "word_changes": ints("clean_word_changes", clean_rows),
            "word_change_rate": (ints("clean_word_changes", clean_rows) / ints("hyp_words", clean_rows)
                                 if ints("hyp_words", clean_rows) else None),
            "source_wer_before": wer_of("hyp_word_edits", clean_rows),
            "source_wer_after": wer_of("clean_word_edits", clean_rows),
        },
        "mistake_finder": {
            "rows_ok": len(fl_rows), "tp": tp, "fp": fp, "fn": fn,
            "precision": precision, "recall": recall, "f1": f1,
            "flag_everything_precision": (tp + fn) / fl_hyp_words if fl_hyp_words else None,
            "suggestions_checked": sug_n,   # true flags with a reference word; no suggestion = wrong "suggestions_correct": sug_ok,
            "suggestion_accuracy": sug_ok / sug_n if sug_n else None,
        },
        "english_chrf": {"rows_final_ok": len(fin_rows), "rows_compared": len(common),
                         "rows_dropped_from_comparison": len(rows) - len(common), **chrf_stages,
                         "reference": "human FLEURS en_us raw_transcription, same id (CC-BY-4.0)"},
        "checker": {
            "rows_checked_first": sum(1 for r in rows if str(r["check_first_ok"]) != ""),
            "rows_flagged_first": sum(1 for r in rows if str(r["check_first_ok"]) == "0"),
            "rows_retried": sum(1 for r in rows if ok(r, "retried")),
            "rows_still_flagged_after_retry": sum(1 for r in rows if str(r["check_last_ok"]) == "0"),
            "rows_unchecked_after_retry": sum(1 for r in rows if ok(r, "check_unchecked_after_retry")),
            "rows_with_warnings_shown": sum(1 for r in rows if int(r["warning_count"]) > 0),
            "retry_chrf_up": sum(1 for r in retried if float(r["chrf_final"]) > float(r["chrf_final_first"])),
            "retry_chrf_down": sum(1 for r in retried if float(r["chrf_final"]) < float(r["chrf_final_first"])),
        },
        "cost_usd": cost,
        "cost_usd_per_1000_hypothesis_words": 1000 * cost / hyp_words if hyp_words else None,
        "calls": ints("calls", rows),
        "tokens": {k: ints(k, rows) for k in ("prompt_tokens", "cache_hit_tokens",
                                               "completion_tokens", "reasoning_tokens")},
        "latency_s_median": {s: median([float(r[f"latency_{s}_s"]) for r in rows]) for s in (*STEPS, "row")},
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
    ap.add_argument("--language", choices=["ha", "en", "both"], default="both")
    ap.add_argument("--limit", type=int, default=None, help="score at most this many rows per language")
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
        all_rows = list(csv.DictReader(f))
    src_rows = []
    for lang in ("ha", "en"):
        if args.language in (lang, "both"):
            rs = [r for r in all_rows if r["language"] == lang]
            src_rows += rs[:args.limit] if args.limit else rs

    out_dir = HERE / "results"
    per_row = out_dir / f"{args.run_name}-per-row.csv"
    done: list[dict] = []
    if per_row.exists():  # resume: never pay twice for a finished row
        try:
            with per_row.open(encoding="utf-8", newline="") as f:
                rd = csv.DictReader(f)
                done = list(rd)
                header = rd.fieldnames
            [float(r["cost_usd"]) for r in done]
        except (ValueError, KeyError, csv.Error, TypeError) as e:
            raise SystemExit(f"cannot resume {per_row.name}: unreadable ({type(e).__name__}); "
                             "use a new --run-name")
        if header != ROW_FIELDS:
            raise SystemExit(f"cannot resume {per_row.name}: written by another script version")
        for r in done:
            if r["prompt_version"] != PROMPT_VERSION or (r["model_id"] == "fake-dry-run") != args.dry_run:
                raise SystemExit(f"cannot resume {per_row.name}: other prompt version or dry/real mix")
    done_keys = {r["row_key"] for r in done}
    src_keys = {r["row_key"] for r in src_rows}
    spent = sum(float(r["cost_usd"]) for r in done)
    # reserve for the next row: never below 0.02 USD (a retried row with thinking can cost far
    # more than a cheap finished one). Soft cap: one row can still overshoot by its excess.
    worst_row = max([0.02] + [float(r["cost_usd"]) for r in done])
    dead_streak, aborted_dead, dead_rows = 0, False, 0

    new_file = not per_row.exists()
    stopped_for_cap = False
    with per_row.open("a", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=ROW_FIELDS)
        if new_file:
            w.writeheader()
        for src in src_rows:
            if src["row_key"] in done_keys:
                continue
            if args.max_usd is not None and spent + worst_row > args.max_usd:
                stopped_for_cap = True
                break
            t0 = time.perf_counter()
            out = graph.invoke({"language": src["language"], "hyp": src["hypothesis_src"],
                                "draft_en": src.get("opus_mt_en", ""), "calls": []})
            calls = out.get("calls", [])
            if calls and all(c["error"] for c in calls):   # nothing came back: not a result
                dead_rows += 1
                dead_streak += 1
                print(f"row {src['language']} failed on every call "
                      f"({';'.join(sorted({c['error'] for c in calls}))}); not recorded", flush=True)
                if dead_streak >= 3:
                    aborted_dead = True
                    break
                continue
            dead_streak = 0
            row = score_row(src, out, prices, llm.model_id, time.perf_counter() - t0)
            w.writerow(row)
            f.flush()
            done.append({k: str(v) for k, v in row.items()})
            c = float(row["cost_usd"])
            spent += c
            worst_row = max(worst_row, c)
            print(f"row {sum(1 for r in done if r['row_key'] in src_keys)}/{len(src_rows)} {src['language']} calls={row['calls']} "
                  f"retried={row['retried']} errors={'y' if row['errors'] else 'n'} "
                  f"cost_usd={c:.5f} spent={spent:.4f}", flush=True)

    n_by_lang = {l: sum(1 for r in done if r["language"] == l) for l in ("ha", "en")}
    meta = {
        "run_name": args.run_name,
        "command": "python " + " ".join([Path(sys.argv[0]).as_posix()] + sys.argv[1:]),
        "finished_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "model_requested": "fake-dry-run" if args.dry_run else args.model,
        "model_served": llm.model_id, "base_url": None if args.dry_run else args.base_url,
        "extra_body": args.extra_body, "prompt_version": PROMPT_VERSION,
        "team_order": "clean-up + mistake finder (parallel) -> translator (Hausa only) -> polisher "
                      "-> checker (one retry through translator/polisher, then warnings)",
        "prices_usd_per_1m": prices,
        "prices_source": "api-docs.deepseek.com/quick_start/pricing, deepseek-flash PEAK, read 2026-12-21",
        "max_usd": args.max_usd, "stopped_for_cap": stopped_for_cap,
        "cap_note": "soft cap: checked before each row with a reserve of max(0.02, dearest row); "
                    "client-side API retries and timed-out calls are not in the cost",
        "rows_failed_not_recorded": dead_rows, "aborted_after_3_failed_rows": aborted_dead,
        "input": IN.relative_to(REPO).as_posix(),
        "limitations": [
            "FLEURS is read speech, not interviews; results do not show interview performance.",
            "English speech-model text is Whisper base (desktop run), not the phone's packaged model; "
            "English speech-to-text on the phone is unmeasured.",
            "Single speaker per clip and no names: speaker-label and training-prep helpers not exercised.",
            "chrF against one human reference understates valid paraphrases; a Hausa-English reader "
            "must rate the spot-check sheet.",
            "Mistake-finder ground truth is a minimum-edit alignment; some 'errors' are spelling "
            "variants the reference also allows.",
            "Hausa rows are all the unique sentences the phone's speech model has been scored on "
            "(first in FLEURS file order, not random); English rows are a seeded random sample.",
            "Small sample (" + ", ".join(f"{n_by_lang[l]} {LANG_NAME[l]}" for l in ("ha", "en"))
            + " rows); no statistical significance is claimed.",
        ],
    }
    total_cost = sum(float(r["cost_usd"]) for r in done)
    summary = {**meta, "rows": len(done), "cost_usd_total": total_cost,
               "by_language": {lang: summarise_lang([r for r in done if r["language"] == lang])
                               for lang in ("ha", "en") if any(r["language"] == lang for r in done)}}
    (out_dir / f"{args.run_name}-summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")

    spot = out_dir / f"{args.run_name}-spot-check.csv"
    with spot.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["row_key", "language", "speech_model_text", "opus_mt_draft", "final_english",
                    "human_english", "checker_warnings",
                    "final_better_worse_same_vs_draft_or_asr (fill in)",
                    "meaning_added_or_lost (fill in)", "note"])
        for lang in ("ha", "en"):
            for r in [r for r in done if r["language"] == lang][:10]:
                w.writerow([r["row_key"], lang, r["hypothesis_src"], r["opus_mt_en"], r["final_en"],
                            r["reference_en"], r["warnings"], "", "", ""])
    print(f"rows={summary['rows']} spent_usd={total_cost:.4f} stopped_for_cap={stopped_for_cap} "
          f"-> {per_row.name}, {args.run_name}-summary.json, {spot.name}")


if __name__ == "__main__":
    main()
