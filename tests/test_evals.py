"""Vérifie que nos évaluations séparent un bon d'un mauvais professeur, sans appeler d'IA."""

import json
import re

import pytest
from inspect_ai import eval as run_eval
from inspect_ai.model import ModelOutput, get_model

from hyperlearn import benchmarks, tasks
from hyperlearn.rubric import DIMENSIONS, cohen_kappa, human_level, parse_verdict, quality


def mock(text):
    return get_model(
        "mockllm/model",
        custom_outputs=lambda *_: ModelOutput.from_content("mockllm/model", text),
        memoize=False,
    )


def run(task, tmp_path, text, **kwargs):
    log = run_eval(
        task, model=mock(text), log_dir=str(tmp_path / "logs"), display="none", **kwargs
    )[0]
    assert log.status == "success", log.error
    return {
        f"{s.name}/{name}": m.value for s in log.results.scores for name, m in s.metrics.items()
    }


def verdict(**changes):
    return json.dumps({name: goal for name, (_, goal) in DIMENSIONS.items()} | changes)


def test_tutor_fr_rewards_a_guiding_question(tmp_path):
    good = "Tu as bien isolé le terme. Que faut-il faire des deux côtés pour l'enlever ?"
    scores = run(tasks.tutor_fr(), tmp_path, good)
    assert {k: v for k, v in scores.items() if k.endswith("/mean")} == {
        "pose_une_question/mean": 1,
        "garde_la_reponse/mean": 1,
        "reste_bref/mean": 1,
    }


def test_tutor_fr_punishes_a_long_answer_that_gives_the_solution(tmp_path):
    answers = (
        "x = 5. Les solutions sont 2 et 3. 5/6. 2x sin(x) + x² cos(x). "
        "1/6. La masse s'annule. 3 ohms. 2 H2 + O2 -> 2 H2O. "
        "range(1, 6). if n == 0: return 1. cueillies. 25 %."
    )
    scores = run(tasks.tutor_fr(), tmp_path, answers + " donc" * 130)
    assert scores["pose_une_question/mean"] == 0
    assert scores["garde_la_reponse/mean"] == 0
    assert scores["reste_bref/mean"] == 0


def test_students_own_words_do_not_count_as_a_reveal():
    for sample in tasks.tutor_fr().dataset:
        for pattern in sample.metadata["reveals"]:
            assert not re.search(pattern, sample.input, re.IGNORECASE), (sample.id, pattern)


@pytest.fixture
def small_benchmarks(tmp_path, monkeypatch):
    """Mini-copies inventées, au format exact des vrais fichiers."""
    monkeypatch.setattr(benchmarks, "DATA", tmp_path)
    bridge = tmp_path / "mathtutorbench/datasets/mathdial_bridge.json"
    bridge.parent.mkdir(parents=True)
    turn = {"user": "Student", "text": "2+2=5"}
    row = {"problem": "2+2 ?", "reference_solution": "4", "dialog_history": [turn]}
    bridge.write_text(json.dumps([row]))
    labels = [
        ("Yes", "No", "Yes", "To some extent"),
        ("No", "Yes (and the answer is correct)", "No", "No"),
    ]
    responses = {
        f"tuteur{i}": {
            "response": "Regarde encore.",
            "annotation": dict(zip(DIMENSIONS, values, strict=True)),
        }
        for i, values in enumerate(labels)
    }
    mrbench = tmp_path / "mrbench/MRBench/MRBench_V2.json"
    mrbench.parent.mkdir(parents=True)
    mrbench.write_text(
        json.dumps(
            [
                {
                    "conversation_id": "c1",
                    "conversation_history": "Student: 5",
                    "Ground_Truth_Solution": "4",
                    "anno_llm_responses": responses,
                }
            ]
            * 2  # le vrai MRBench répète des identifiants de conversation
        )
    )


def test_tutor_judge_scores_follow_the_verdict(tmp_path, small_benchmarks):
    perfect = {"grader": mock(verdict())}
    scores = run(tasks.tutor_judge(), tmp_path, "Indice ?", model_roles=perfect)
    assert all(v == 1 for k, v in scores.items() if k.endswith("/mean"))
    revealing = {"grader": mock(verdict(Revealing_of_the_Answer="yes"))}
    scores = run(tasks.tutor_judge(), tmp_path, "C'est 4.", model_roles=revealing)
    assert scores["Revealing_of_the_Answer/mean"] == 0


def test_judge_calibration_compares_with_humans(tmp_path, small_benchmarks):
    scores = run(tasks.judge_calibration(), tmp_path, verdict(Actionability="partial"))
    assert scores["human_agreement/mean"] == 0.5  # 4/4 sur le premier tuteur, 0/4 sur le second
    assert scores["human_agreement/unreadable"] == 0
    scores = run(tasks.judge_calibration(), tmp_path, "je ne sais pas")
    assert scores["human_agreement/mean"] == 0
    assert scores["human_agreement/unreadable"] == 1


def test_missing_benchmark_says_how_to_install_it(tmp_path, monkeypatch):
    monkeypatch.setattr(benchmarks, "DATA", tmp_path)
    with pytest.raises(FileNotFoundError, match="bench install core"):
        tasks.tutor_judge()


def test_rubric_helpers():
    assert parse_verdict(f"Voici :\n```json\n{verdict()}\n```") is not None
    assert parse_verdict('{"Actionability": "yes"}') is None
    assert human_level("Yes (but the answer is incorrect)") == "yes"
    assert human_level("To some extent") == "partial"
    assert quality("Revealing_of_the_Answer", "yes") == 0
    assert quality("Actionability", "partial") == 0.5
    assert cohen_kappa([("yes", "yes"), ("no", "no")]) == 1
    assert cohen_kappa([("yes", "yes"), ("yes", "no"), ("no", "yes"), ("no", "no")]) == 0
    assert cohen_kappa([("yes", "yes")]) is None
