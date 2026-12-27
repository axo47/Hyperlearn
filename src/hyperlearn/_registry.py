"""Point d'entrée lu par Inspect AI (voir [project.entry-points.inspect_ai])."""

from .models import agy_cli, claude_cli, codex_cli, grok_cli, opencode_cli
from .tasks import judge_calibration, tutor_fr, tutor_judge

__all__ = [
    "agy_cli",
    "claude_cli",
    "codex_cli",
    "grok_cli",
    "judge_calibration",
    "opencode_cli",
    "tutor_fr",
    "tutor_judge",
]
