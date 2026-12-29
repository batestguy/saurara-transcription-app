"""Writes prompts.json, the online helper's instructions, from the measured team in evaluation/agent-spike/spike.py.

  .local\\saurara-agent-spike\\venv\\Scripts\\python.exe app/helper-online/write-prompts.py
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "evaluation/agent-spike"))
import spike  # noqa: E402

steps = {"ha": ("cleanup", "mistakes", "translate", "check"), "en": ("cleanup", "mistakes", "polish", "check")}
(HERE / "prompts.json").write_text(json.dumps({
    "version": spike.PROMPT_VERSION, "model": spike.DEFAULT_MODEL, "prices": spike.DEFAULT_PRICES,
    "system": {lang: {s: spike.system_for(s, lang) for s in names} for lang, names in steps.items()},
}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
print("prompts.json written,", spike.PROMPT_VERSION)
