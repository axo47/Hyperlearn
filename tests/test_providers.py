import json
import os
import sys
import time
from dataclasses import replace

import anyio
import pytest

from hyperlearn.providers import API_KEY_VARS, PROVIDERS, ProviderError, ask


@pytest.fixture
def fake_cli(tmp_path, monkeypatch):
    """Remplace une CLI par un script Python placé en tête du PATH."""

    def install(binary: str, body: str) -> None:
        script = tmp_path / binary
        script.write_text(f"#!{sys.executable}\nimport json, os, sys\n{body}\n")
        script.chmod(0o755)

    monkeypatch.setenv("PATH", f"{tmp_path}{os.pathsep}{os.environ['PATH']}")
    return install


def call(name, prompt="bonjour", model=None, timeout=20):
    return anyio.run(ask, PROVIDERS[name], prompt, model, timeout)


ECHO = """
report = {"argv": sys.argv[1:], "stdin": sys.stdin.read(), "cwd": os.listdir("."),
          "keys": sorted(os.environ)}
"""


def test_claude_reads_prompt_on_stdin_without_tools_or_api_keys(fake_cli, monkeypatch):
    for key in API_KEY_VARS:
        monkeypatch.setenv(key, "secret")
    fake_cli(
        "claude",
        ECHO
        + 'print(json.dumps({"result": json.dumps(report), "is_error": False,'
        + ' "usage": {"input_tokens": 2, "cache_read_input_tokens": 5, "output_tokens": 3}}))',
    )
    reply = call("claude", "--dangereux; rm -rf", "sonnet")
    seen = json.loads(reply.text)
    assert seen["stdin"] == "--dangereux; rm -rf"
    assert seen["argv"][seen["argv"].index("--tools") + 1] == ""
    assert seen["argv"][-2:] == ["--model", "sonnet"]
    assert seen["cwd"] == []
    assert not API_KEY_VARS & set(seen["keys"])
    assert (reply.input_tokens, reply.output_tokens) == (7, 3)


@pytest.mark.parametrize("name", ["grok", "opencode"])
def test_prompt_starting_with_dash_is_never_an_option(fake_cli, name):
    fake_cli(name, ECHO + 'print(json.dumps(report["argv"]))')
    argv = json.loads(call(name, "--always-approve").text)
    if name == "grok":
        assert "--single=--always-approve" in argv
    else:
        assert argv[-2:] == ["--", "--always-approve"]


def test_codex_is_read_only(fake_cli):
    fake_cli("codex", ECHO + "print(json.dumps(report))")
    seen = json.loads(call("codex", "salut").text)
    assert seen["stdin"] == "salut"
    assert seen["argv"][seen["argv"].index("--sandbox") + 1] == "read-only"


def test_agy_failure_status_is_an_error(fake_cli):
    fake_cli("agy", 'print(json.dumps({"status": "ERROR", "error": "quota"}))')
    with pytest.raises(ProviderError, match="quota"):
        call("agy")


@pytest.mark.parametrize(
    ("body", "message"),
    [
        ('sys.stderr.write("non connecté"); sys.exit(3)', "code 3.*non connecté"),
        ('print("pas du json")', "illisible"),
        ('print(json.dumps({"is_error": True, "result": "quota atteint"}))', "quota atteint"),
        ('print(json.dumps({"result": ""}))', "vide"),
    ],
)
def test_claude_errors_are_reported(fake_cli, body, message):
    fake_cli("claude", body)
    with pytest.raises(ProviderError, match=message):
        call("claude")


def test_timeout_also_kills_child_processes(fake_cli, tmp_path):
    pid_file = tmp_path / "pid"
    fake_cli(
        "claude",
        "import subprocess\n"
        'child = subprocess.Popen(["sleep", "60"])\n'
        f'open({str(pid_file)!r}, "w").write(str(child.pid))\n'
        "child.wait()",
    )
    started = time.monotonic()
    with pytest.raises(ProviderError, match="aucune réponse"):
        call("claude", timeout=2)
    assert time.monotonic() - started < 15
    pid = int(pid_file.read_text())
    for _ in range(50):
        try:
            os.kill(pid, 0)
        except ProcessLookupError:
            return
        time.sleep(0.1)
    pytest.fail("le processus enfant a survécu au délai")


def test_missing_cli_gives_a_clear_error():
    missing = replace(PROVIDERS["claude"], binary="cli-qui-n-existe-pas", extra_paths=())
    with pytest.raises(ProviderError, match="introuvable"):
        anyio.run(ask, missing, "bonjour")
