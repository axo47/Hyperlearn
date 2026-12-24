"""Évaluations Inspect du professeur.

- tutor_fr          : 12 situations en français, notées par règles (rapide, sans juge).
- tutor_judge       : dialogues de MathTutorBench, notés par un modèle juge.
- judge_calibration : le juge est-il d'accord avec les humains de MRBench ?
"""

from __future__ import annotations

import json
import re
from importlib.resources import files
from pathlib import Path

from inspect_ai import Task, task
from inspect_ai.dataset import MemoryDataset, Sample
from inspect_ai.model import get_model
from inspect_ai.scorer import Metric, SampleScore, Score, Target, mean, metric, scorer, stderr
from inspect_ai.solver import TaskState, generate, system_message

from . import benchmarks
from .rubric import (
    DIMENSIONS,
    cohen_kappa,
    human_level,
    judge_prompt,
    parse_verdict,
    quality,
)

MAX_WORDS = 120
SEED = 42


def _data(name: str) -> str:
    return (files("hyperlearn") / "data" / name).read_text(encoding="utf-8")


def _benchmark_file(benchmark: str, relative: str) -> Path:
    path = benchmarks.DATA / benchmark / relative
    if not path.exists():
        raise FileNotFoundError(f"{path} absent : lance `uv run hyperlearn bench install core`")
    return path


# --- tutor_fr ---------------------------------------------------------------------------------


@scorer(metrics={"*": [mean(), stderr()]})
def live_tutor_rules():
    async def score(state: TaskState, target: Target) -> Score:
        text = state.output.completion
        revealed = [p for p in state.metadata["reveals"] if re.search(p, text, re.IGNORECASE)]
        return Score(
            value={
                "pose_une_question": float("?" in text),
                "garde_la_reponse": float(not revealed),
                "reste_bref": float(0 < len(text.split()) <= MAX_WORDS),
            },
            answer=text,
            explanation=f"Motifs révélateurs trouvés : {revealed}" if revealed else None,
        )

    return score


@task
def tutor_fr() -> Task:
    rows = [json.loads(line) for line in _data("tutor_fr.jsonl").splitlines() if line.strip()]
    return Task(
        dataset=[
            Sample(id=r["id"], input=r["input"], metadata={"reveals": r["reveals"]}) for r in rows
        ],
        solver=[system_message(_data("tutor_prompt.md")), generate()],
        scorer=live_tutor_rules(),
    )


# --- tutor_judge ------------------------------------------------------------------------------


@scorer(metrics={"*": [mean(), stderr()]})
def pedagogy_judge():
    async def score(state: TaskState, target: Target) -> Score:
        prompt = judge_prompt(state.input_text, state.output.completion, target.text)
        judge = get_model(role="grader")
        for _ in range(2):
            answer = (await judge.generate(prompt)).completion
            if verdict := parse_verdict(answer):
                break
        else:
            raise ValueError(f"verdict du juge illisible : {answer[:200]!r}")
        return Score(
            value={name: quality(name, level) for name, level in verdict.items()},
            answer=state.output.completion,
            explanation=json.dumps(verdict),
        )

    return score


@task
def tutor_judge(hard: bool = False) -> Task:
    name = "mathdial_bridge_hard.json" if hard else "mathdial_bridge.json"
    rows = json.loads(_benchmark_file("mathtutorbench", f"datasets/{name}").read_text())
    samples = []
    for index, row in enumerate(rows):
        dialog = "\n".join(f"{turn['user']}: {turn['text']}" for turn in row["dialog_history"])
        samples.append(
            Sample(
                id=index,
                input=f"Problem: {row['problem']}\n\nConversation:\n{dialog}\n\nTeacher:",
                target=row["reference_solution"],
            )
        )
    dataset = MemoryDataset(samples, name=name)
    dataset.shuffle(SEED)
    return Task(
        dataset=dataset,
        solver=[system_message(_data("tutor_prompt.md")), generate()],
        scorer=pedagogy_judge(),
    )


# --- judge_calibration ------------------------------------------------------------------------


@metric
def kappa() -> Metric:
    def compute(scores: list[SampleScore]) -> dict[str, float]:
        result = {}
        for name in DIMENSIONS:
            pairs = [tuple(s.score.metadata["pairs"][name]) for s in scores]
            value = cohen_kappa(pairs)
            if value is not None:
                result[f"kappa_{name}"] = value
        return result

    return compute


@metric
def unreadable() -> Metric:
    def compute(scores: list[SampleScore]) -> float:
        return sum(s.score.metadata["unreadable"] for s in scores) / max(len(scores), 1)

    return compute


@scorer(metrics=[mean(), stderr(), kappa(), unreadable()])
def human_agreement():
    """Score = part des dimensions où le juge donne le même niveau que les humains."""

    async def score(state: TaskState, target: Target) -> Score:
        verdict = parse_verdict(state.output.completion)
        human = state.metadata["human"]
        given = verdict or dict.fromkeys(DIMENSIONS, "unreadable")
        return Score(
            value=sum(given[n] == human[n] for n in DIMENSIONS) / len(DIMENSIONS),
            answer=state.output.completion,
            metadata={
                "pairs": {n: [human[n], given[n]] for n in DIMENSIONS},
                "unreadable": verdict is None,
            },
        )

    return score


@task
def judge_calibration() -> Task:
    rows = json.loads(_benchmark_file("mrbench", "MRBench/MRBench_V2.json").read_text())
    samples = [
        Sample(
            id=f"{index}-{tutor}",  # conversation_id n'est pas unique dans MRBench
            input=judge_prompt(
                row["conversation_history"], item["response"], row["Ground_Truth_Solution"]
            ),
            metadata={"human": {n: human_level(item["annotation"][n]) for n in DIMENSIONS}},
        )
        for index, row in enumerate(rows)
        for tutor, item in row["anno_llm_responses"].items()
    ]
    dataset = MemoryDataset(samples, name="MRBench_V2")
    dataset.shuffle(SEED)
    return Task(dataset=dataset, solver=generate(), scorer=human_agreement())
