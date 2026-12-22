"""Run spike.py of commit 06a4489 on another input, for old-vs-new prompt comparisons.

  git worktree add --detach .local/old-prompts 06a4489
  python evaluation/agent-spike/run_old_prompts.py <input csv inside that worktree> <spike.py args>
Outputs land in the worktree's results/ folder."""
import sys
from pathlib import Path
wt = Path(__file__).resolve().parents[2] / ".local" / "old-prompts" / "evaluation" / "agent-spike"
sys.path.insert(0, str(wt))
import spike
spike.IN = Path(sys.argv.pop(1)).resolve()
assert spike.PROMPT_VERSION == "spike-2026-12-22a" and Path(spike.__file__).parent == wt
spike.main()
