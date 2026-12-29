"""Local stand-in for the phone's speech engine, so the app's screens can be tried in a browser.

  .local/saurara-eval/venv/Scripts/python.exe app/dev-server/server.py
  then open http://localhost:8765/phone (the app inside a drawn phone) or http://localhost:8765

Serves app/www/ and two endpoints. POST /api/english is passed on to app/helper-server/server.py,
the program that holds the DeepSeek key; this one never sees the key. POST /api/transcribe: raw 16 kHz mono int16 little-endian
PCM in (at most MAX_SECONDS), {"text", "modelId"} out, from the same pinned Omnilingual CTC
export the APK uses. Development only. It listens on 127.0.0.1, calls nothing but the helper on this
computer, writes no audio or text to disk, and logs neither.
"""
from __future__ import annotations

import argparse
import json
import sys
import threading
import time
import urllib.error
import urllib.request
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
WWW = REPO / "app" / "www"
PREVIEW = Path(__file__).resolve().parent / "preview"   # the drawn phone: never part of the app
SAMPLES = REPO / ".local/samples"                       # made by make_samples.py
HELPER = "http://127.0.0.1:8770/english"
MODEL_DIR = REPO / ".local/saurara-eval/models/omnilingual-ctc-300m-int8-6abf1ece"
MODEL_ID = ("csukuangfj/sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12"
            "@6abf1ece20cd2308bdb7d13cd78ec1c44fa4c094")   # same id as evaluation/evaluate.py
RATE = 16000
MAX_SECONDS = 40
CSP = ("default-src 'self'; media-src 'self' blob:; img-src 'self' data:; "
       "object-src 'none'; base-uri 'none'; frame-ancestors 'self'")


class Engine:
    """Loads the model on first use; one decode at a time."""

    def __init__(self, model_dir: Path, threads: int):
        self.model_dir, self.threads = model_dir, threads
        self.lock, self.rec = threading.Lock(), None

    def transcribe(self, pcm: bytes) -> str:
        import numpy as np
        import sherpa_onnx
        with self.lock:
            if self.rec is None:
                self.rec = sherpa_onnx.OfflineRecognizer.from_omnilingual_asr_ctc(
                    model=str(self.model_dir / "model.int8.onnx"),
                    tokens=str(self.model_dir / "tokens.txt"),
                    num_threads=self.threads, debug=False)
            stream = self.rec.create_stream()
            stream.accept_waveform(RATE, np.frombuffer(pcm, dtype="<i2").astype("float32") / 32768)
            self.rec.decode_stream(stream)
            return stream.result.text.strip()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, engine: Engine, hosts: set[str], **kw):
        self.engine, self.hosts = engine, hosts
        super().__init__(*args, directory=str(WWW), **kw)

    def translate_path(self, path):
        clean = path.split("?")[0]
        if clean == "/phone":
            return str(PREVIEW / "phone.html")
        for prefix, folder in (("/preview/", PREVIEW), ("/samples/", SAMPLES)):
            if clean.startswith(prefix):
                return str(folder / Path(clean).name)
        return super().translate_path(path)

    def end_headers(self):
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):   # counts only, printed in do_POST
        pass

    def reply(self, status: int, body: dict):
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        # The custom header forces a CORS preflight, which this server never grants, so other
        # websites open in the same browser cannot use it. The Host check stops DNS rebinding.
        if self.headers.get("Host") not in self.hosts or self.headers.get("X-Saurara") != "1":
            self.close_connection = True
            return self.reply(403, {"error": "forbidden"})
        if self.path == "/api/english":
            return self.english()
        if self.path != "/api/transcribe":
            self.close_connection = True
            return self.reply(404, {"error": "not found"})
        try:
            size = int(self.headers.get("Content-Length", ""))
        except ValueError:
            size = 0
        if size <= 0 or size % 2 or size > RATE * 2 * MAX_SECONDS:
            self.close_connection = True
            return self.reply(400, {"error": "bad audio size"})
        pcm = self.rfile.read(size)
        t0 = time.perf_counter()
        try:
            text = self.engine.transcribe(pcm)
        except Exception as e:   # class name only: messages could carry content
            print(f"transcribe error={type(e).__name__}", flush=True)
            return self.reply(500, {"error": "speech engine failed"})
        print(f"transcribe audio_s={size / 2 / RATE:.1f} took_s={time.perf_counter() - t0:.1f} "
              f"chars={len(text)}", flush=True)
        self.reply(200, {"text": text, "modelId": MODEL_ID})

    def english(self):
        try:
            size = int(self.headers.get("Content-Length", ""))
        except ValueError:
            size = 0
        if not 0 < size <= 20000:
            self.close_connection = True
            return self.reply(400, {"error": "This part is too long."})
        ask = urllib.request.Request(HELPER, self.rfile.read(size), {"X-Saurara": "1"})
        try:
            with urllib.request.urlopen(ask, timeout=600) as r:
                status, body = 200, json.load(r)
        except urllib.error.HTTPError as e:
            status, body = e.code, json.load(e)
        except OSError:
            status, body = 503, {"error": "The English helper is not running."}
        self.reply(status, body)


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--port", type=int, default=8765)
    p.add_argument("--threads", type=int, default=4)
    p.add_argument("--model-dir", type=Path, default=MODEL_DIR)
    a = p.parse_args()
    if not (a.model_dir / "model.int8.onnx").is_file():
        sys.exit(f"speech model not found in {a.model_dir}")
    handler = partial(Handler, engine=Engine(a.model_dir, a.threads),
                      hosts={f"localhost:{a.port}", f"127.0.0.1:{a.port}"})
    print(f"Saurara browser version: http://localhost:{a.port}/phone  (Ctrl+C stops it)", flush=True)
    try:
        ThreadingHTTPServer(("127.0.0.1", a.port), handler).serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
