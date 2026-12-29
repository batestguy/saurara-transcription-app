"""The English helper: the only program that may hold the DeepSeek key (DECISIONS.md §15).

  $py = ".local/saurara-agent-spike/venv/Scripts/python.exe"
  & $py app/helper-server/server.py                    # sample answers only: no key, no network, no cost
  & $py app/helper-server/server.py --live --max-usd 0.50   # real DeepSeek calls, needs DEEPSEEK_API_KEY
  & $py app/helper-server/server.py --self-test

POST /english  {"language": "ha"|"en", "text": one part of a transcript}
  -> {"text", "issues": [...], "model", "prompts"}   or {"error": plain words shown to the user}

The team, its order and its instructions are those measured in evaluation/agent-spike/spike.py.
Development version: it listens on 127.0.0.1 only and has no user accounts. Before it is put on the
internet it needs sign-in for each NGO, a rate limit and a host (STATE.md). It writes no text to
disk and logs counts only. Money spent is added up in .local/helper-spend.json, so restarting it
does not reset the limit; the limit is checked before each part, so parts already under way can
pass it slightly.
"""
from __future__ import annotations

import argparse
import csv
import json
import os
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "evaluation/agent-spike"))
import spike  # noqa: E402  (also forces LangSmith tracing off)

RESULTS = REPO / "evaluation/agent-spike/results"
SPEND = REPO / ".local/helper-spend.json"
MAX_CHARS = 3000   # a part is at most 30 s of speech


class Refused(Exception):
    """Carries the HTTP status and words fit for the user."""


class Samples:
    """Answers DeepSeek gave to public FLEURS sentences on 22 Dec 2026, looked up, never made up."""

    def __init__(self):
        self.known = {}
        for run in ("team2-ha", "team2-en", "fresh-new", "correct-ha"):
            with open(RESULTS / f"{run}-per-row.csv", encoding="utf-8", newline="") as f:
                for r in csv.DictReader(f):
                    self.known[r["language"], spike.normalise(r["hypothesis_src"])] = r

    def english(self, language: str, text: str) -> dict:
        r = self.known.get((language, spike.normalise(text)))
        if not r:
            raise Refused(409, "Practice mode: English works only on the unchanged sample recordings.")
        time.sleep(1)   # long enough to see the progress screen
        return {"text": r["final_en"], "issues": [w for w in r["warnings"].split(" | ") if w],
                "model": r["model_id"], "prompts": r["prompt_version"]}


class Live:
    def __init__(self, max_usd: float, llm=None, spend: Path = SPEND):
        self.llm = llm or spike.DeepSeekLLM(spike.DEFAULT_MODEL, spike.DEFAULT_BASE_URL, None, 120)
        self.graph, self.max_usd, self.file, self.lock = spike.build_graph(self.llm), max_usd, spend, threading.Lock()

    def spent(self) -> float:
        return json.loads(self.file.read_text())["usd"] if self.file.exists() else 0.0

    def english(self, language: str, text: str) -> dict:
        with self.lock:
            if self.spent() >= self.max_usd:
                raise Refused(402, "The spending limit for English is used up.")
        out = self.graph.invoke({"language": language, "hyp": text, "draft_en": "", "calls": []})
        with self.lock:
            cost = sum(spike.row_cost(c["usage"], spike.DEFAULT_PRICES) for c in out["calls"])
            self.file.write_text(json.dumps({"usd": self.spent() + cost}))
        ok = {c["step"]: c["ok"] for c in out["calls"]}
        if not ok.get("translate" if language == "ha" else "polish"):   # never pass a fallback off as English
            raise Refused(502, "The English helper did not answer. Try again.")
        issues = out["check"].get("issues", []) if ok.get("check") else ["This part was not double-checked."]
        return {"text": out["final"], "issues": issues, "model": self.llm.model_id, "prompts": spike.PROMPT_VERSION}


class Handler(BaseHTTPRequestHandler):
    helper = None

    def log_message(self, *args):   # counts only, printed in do_POST
        pass

    def do_POST(self):
        t0, status = time.perf_counter(), 200
        try:
            # No browser page can send this header here without a permission this server never gives.
            if self.path != "/english" or self.headers.get("X-Saurara") != "1":
                raise Refused(403, "Not allowed.")
            size = int(self.headers.get("Content-Length") or 0)
            if not 0 < size <= MAX_CHARS * 6 + 200:
                raise Refused(400, "This part is too long.")
            ask = json.loads(self.rfile.read(size))
            language, text = ask["language"], ask["text"]
            if language not in spike.LANG_NAME or not isinstance(text, str) or not 0 < len(text.strip()) <= MAX_CHARS:
                raise Refused(400, "This part is empty or too long.")
            body = self.helper.english(language, text)
        except Refused as e:
            status, body = e.args[0], {"error": e.args[1]}
            self.close_connection = True
        except (ValueError, KeyError, TypeError):
            status, body = 400, {"error": "This part could not be read."}
            self.close_connection = True
        except Exception as e:   # class name only: messages could carry content
            print(f"english error={type(e).__name__}", flush=True)
            status, body = 500, {"error": "The English helper failed. Try again."}
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
        print(f"english status={status} took_s={time.perf_counter() - t0:.1f}", flush=True)


def self_test() -> None:
    import tempfile

    def refused(f, *a):
        try:
            f(*a)
        except Refused as e:
            return e.args[0]

    class Says:   # stands in for DeepSeek; each call "costs" 1.20 USD
        model_id, broken = "stand-in", ""

        def complete(self, task, system, fields):
            assert "secret words" not in system   # transcript text never sits among the instructions
            if task == self.broken:
                raise TimeoutError
            reply = {"cleanup": {"clean": "Secret words."}, "mistakes": {"flagged": []}, "translate": {"translation": "Hello."},
                     "polish": {"final": "Clean."}, "check": {"ok": False, "issues": ["Look here."]}}[task]
            return json.dumps(reply), {"completion_tokens": 1_000_000}

    with tempfile.TemporaryDirectory(dir=REPO / ".local") as d:
        llm = Says()
        live = Live(9.0, llm, Path(d) / "spend.json")
        got = live.english("ha", "secret words")
        assert (got["text"], got["issues"]) == ("Hello.", ["Look here."]) and abs(live.spent() - 4.8) < 1e-9
        assert Live(4.0, llm, Path(d) / "spend.json").graph and refused(Live(4.0, llm, Path(d) / "spend.json").english, "ha", "x") == 402
        assert live.english("en", "secret words")["text"] == "Clean."
        assert refused(live.english, "ha", "x") == 402
        live = Live(999, llm, Path(d) / "spend.json")
        llm.broken = "translate"
        assert refused(live.english, "ha", "x") == 502 and live.english("en", "x")["text"] == "Clean."
        llm.broken = "check"
        assert "not double-checked" in live.english("ha", "x")["issues"][0]
    samples = Samples()
    assert len(samples.known) > 100 and refused(samples.english, "ha", "unknown words") == 409
    print("self-test passed")


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--port", type=int, default=8770)
    p.add_argument("--live", action="store_true", help="call DeepSeek; costs money")
    p.add_argument("--max-usd", type=float, help="total spending limit, kept across restarts")
    p.add_argument("--self-test", action="store_true")
    a = p.parse_args()
    if a.self_test:
        return self_test()
    if a.live and a.max_usd is None:
        sys.exit("--live needs --max-usd")
    Handler.helper = Live(a.max_usd) if a.live else Samples()
    print(f"English helper on 127.0.0.1:{a.port}, {'LIVE, limit %.2f USD' % a.max_usd if a.live else 'sample answers only'}", flush=True)
    try:
        ThreadingHTTPServer(("127.0.0.1", a.port), Handler).serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
