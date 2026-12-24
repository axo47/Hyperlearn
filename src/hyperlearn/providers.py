"""Appelle les CLI officielles avec l'abonnement déjà connecté sur la machine.

Hyperlearn ne lit, ne copie et ne stocke jamais de jeton : chaque CLI gère sa propre connexion.
Les textes de benchmark sont du contenu externe non fiable, donc chaque appel tourne dans un
dossier temporaire vide, avec les outils de l'agent coupés ou limités à la lecture.
"""

from __future__ import annotations

import json
import os
import shutil
import signal
import tempfile
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path

import anyio

# Retirées de l'environnement des CLI : une clé API oubliée dans le shell ferait payer à l'usage
# au lieu d'utiliser l'abonnement.
API_KEY_VARS = frozenset(
    {
        "ANTHROPIC_API_KEY",
        "ANTHROPIC_AUTH_TOKEN",
        "CLAUDE_CODE_USE_BEDROCK",
        "CLAUDE_CODE_USE_VERTEX",
        "CLAUDE_CODE_USE_FOUNDRY",
        "OPENAI_API_KEY",
        "CODEX_API_KEY",
        "GEMINI_API_KEY",
        "GOOGLE_API_KEY",
        "XAI_API_KEY",
    }
)


class ProviderError(RuntimeError):
    """La CLI est absente, non connectée, hors quota, trop lente, ou sa réponse est illisible."""


@dataclass(frozen=True)
class Reply:
    text: str
    input_tokens: int = 0
    output_tokens: int = 0


@dataclass(frozen=True)
class Provider:
    name: str
    label: str
    binary: str
    # (modèle ou None, prompt, dossier de travail) -> arguments
    args: Callable[[str | None, str, Path], list[str]]
    parse: Callable[[str], Reply]
    login: tuple[str, ...]
    install: str
    npm_package: str | None = None
    status: tuple[str, ...] | None = None
    stdin: bool = False
    extra_paths: tuple[str, ...] = ()
    extra_env: dict[str, str] = field(default_factory=dict)

    def find(self) -> str | None:
        if found := shutil.which(self.binary):
            return found
        for folder in self.extra_paths:
            candidate = Path(folder).expanduser() / self.binary
            if candidate.is_file() and os.access(candidate, os.X_OK):
                return str(candidate)
        return None


def _plain(stdout: str) -> Reply:
    return Reply(stdout.strip())


def _load_object(stdout: str) -> dict:
    try:
        data = json.loads(stdout)
    except json.JSONDecodeError as error:
        raise ProviderError(f"réponse JSON illisible : {stdout[:300]!r}") from error
    if not isinstance(data, dict):
        raise ProviderError(f"objet JSON attendu : {stdout[:300]!r}")
    return data


def _claude(stdout: str) -> Reply:
    data = _load_object(stdout)
    if data.get("is_error"):
        raise ProviderError(f"claude : {data.get('result') or data.get('subtype')}")
    usage = data.get("usage") or {}
    cached = usage.get("cache_creation_input_tokens", 0) + usage.get("cache_read_input_tokens", 0)
    return Reply(
        str(data.get("result") or "").strip(),
        usage.get("input_tokens", 0) + cached,
        usage.get("output_tokens", 0),
    )


def _agy(stdout: str) -> Reply:
    data = _load_object(stdout)
    if data.get("status") != "SUCCESS":
        raise ProviderError(f"agy : statut {data.get('status')} {data.get('error') or ''}".strip())
    usage = data.get("usage") or {}
    return Reply(
        str(data.get("response") or "").strip(),
        usage.get("input_tokens", 0),
        usage.get("output_tokens", 0),
    )


def _model(flag: str, model: str | None) -> list[str]:
    return [flag, model] if model else []


PROVIDERS: dict[str, Provider] = {
    p.name: p
    for p in (
        Provider(
            name="claude",
            label="Claude Code",
            binary="claude",
            args=lambda model, prompt, cwd: [
                "-p",
                *("--tools", ""),
                "--strict-mcp-config",
                *("--setting-sources", ""),
                "--no-session-persistence",
                *("--system-prompt", "Suis exactement les instructions du message."),
                *("--output-format", "json"),
                *_model("--model", model),
            ],
            parse=_claude,
            stdin=True,
            status=("auth", "status"),
            login=("auth", "login"),
            install="https://code.claude.com/docs/en/setup",
            npm_package="@anthropic-ai/claude-code",
            extra_paths=("~/.local/bin",),
        ),
        Provider(
            name="codex",
            label="Codex (ChatGPT)",
            binary="codex",
            args=lambda model, prompt, cwd: [
                "exec",
                "--ephemeral",
                "--skip-git-repo-check",
                *("--sandbox", "read-only"),
                "--ignore-user-config",
                "--ignore-rules",
                *("--color", "never"),
                *_model("--model", model),
                "-",
            ],
            parse=_plain,
            stdin=True,
            status=("login", "status"),
            login=("login",),
            install="https://learn.chatgpt.com/docs",
            npm_package="@openai/codex",
        ),
        Provider(
            name="agy",
            label="Gemini (Antigravity CLI)",
            binary="agy",
            args=lambda model, prompt, cwd: [
                *("--mode", "plan"),
                "--sandbox",
                "--disable-slash-commands",
                *("--output-format", "json"),
                *_model("--model", model),
                f"--print={prompt}",
            ],
            parse=_agy,
            login=("login",),
            install="https://antigravity.google/docs/cli/",
            extra_paths=("~/.gemini/bin", "~/.local/bin"),
        ),
        Provider(
            name="grok",
            label="Grok Build",
            binary="grok",
            args=lambda model, prompt, cwd: [
                f"--single={prompt}",
                "--verbatim",
                *("--permission-mode", "plan"),
                *("--sandbox", "enabled"),
                "--disable-web-search",
                "--no-subagents",
                "--no-memory",
                *("--output-format", "plain"),
                *_model("--model", model),
            ],
            parse=_plain,
            login=("login",),
            install="https://docs.grok.com/build/overview",
            npm_package="@xai-official/grok",
            extra_paths=("~/.grok/bin", "~/.local/bin"),
        ),
        Provider(
            name="opencode",
            label="OpenCode",
            binary="opencode",
            args=lambda model, prompt, cwd: [
                "run",
                "--pure",
                *_model("--model", model),
                "--",
                prompt,
            ],
            parse=_plain,
            status=("auth", "list"),
            login=("auth", "login"),
            install="https://opencode.ai/docs/",
            npm_package="opencode-ai",
            extra_paths=("~/.opencode/bin",),
            extra_env={"OPENCODE_CONFIG_CONTENT": '{"permission":{"*":"deny"}}'},
        ),
    )
}


def child_env(provider: Provider) -> dict[str, str]:
    env = {k: v for k, v in os.environ.items() if k not in API_KEY_VARS}
    return env | {"NO_COLOR": "1"} | provider.extra_env


def _kill_group(pid: int) -> None:
    """Tue aussi les enfants : les lanceurs npm (opencode, codex) survivent sinon au délai."""
    try:
        os.killpg(pid, signal.SIGKILL)
    except ProcessLookupError:
        pass


async def ask(provider: Provider, prompt: str, model: str | None = None, timeout: float = 180):
    """Envoie un prompt et renvoie un `Reply`. Lève `ProviderError` en cas d'échec."""
    binary = provider.find()
    if not binary:
        raise ProviderError(f"{provider.binary} introuvable : lance `hyperlearn ai install`")

    with tempfile.TemporaryDirectory(prefix="hyperlearn-") as folder:
        cwd = Path(folder)
        out, err = bytearray(), bytearray()

        async def drain(stream, buffer: bytearray) -> None:
            async for chunk in stream:
                buffer.extend(chunk)

        async def feed(process) -> None:
            try:
                if provider.stdin:
                    await process.stdin.send(prompt.encode())
                await process.stdin.aclose()
            except (anyio.BrokenResourceError, anyio.ClosedResourceError):
                pass  # la CLI a quitté avant de tout lire : son code retour dira pourquoi

        process = await anyio.open_process(
            [binary, *provider.args(model, prompt, cwd)],
            cwd=cwd,
            env=child_env(provider),
            start_new_session=True,
        )
        try:
            with anyio.fail_after(timeout):
                async with anyio.create_task_group() as group:
                    group.start_soon(feed, process)
                    group.start_soon(drain, process.stdout, out)
                    group.start_soon(drain, process.stderr, err)
                code = await process.wait()
        except TimeoutError as error:
            raise ProviderError(f"{provider.binary} : aucune réponse en {timeout:.0f} s") from error
        finally:
            _kill_group(process.pid)
            with anyio.CancelScope(shield=True):
                await process.aclose()

    stdout, stderr = out.decode(errors="replace"), err.decode(errors="replace")
    if code != 0:
        detail = (stderr.strip() or stdout.strip())[-600:]
        raise ProviderError(f"{provider.binary} a échoué (code {code}) : {detail}")
    reply = provider.parse(stdout)
    if not reply.text:
        raise ProviderError(f"{provider.binary} : réponse vide. {stderr.strip()[-300:]}")
    return reply
