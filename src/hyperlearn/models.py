"""Expose les abonnements comme modèles Inspect : `--model claude-cli/sonnet`, etc.

Le nom `default` laisse la CLI choisir son modèle.
"""

from __future__ import annotations

from typing import Any

import anyio
from inspect_ai.model import (
    ChatMessage,
    GenerateConfig,
    ModelAPI,
    ModelOutput,
    ModelUsage,
    modelapi,
)
from inspect_ai.tool import ToolChoice, ToolInfo

from .providers import PROVIDERS, ask

ROLES = {"system": "Instructions", "user": "Élève", "assistant": "Professeur"}


def flatten(messages: list[ChatMessage]) -> str:
    """Les CLI prennent un seul texte : on y met toute la conversation."""
    for message in messages:
        if not isinstance(message.content, str) and any(
            part.type not in ("text", "reasoning") for part in message.content
        ):
            raise ValueError("Les CLI d'abonnement n'acceptent ici que du texte (pas d'image).")
    if len(messages) == 1:
        return messages[0].text
    return "\n\n".join(f"[{ROLES.get(m.role, m.role)}]\n{m.text}" for m in messages)


class CliModelAPI(ModelAPI):
    provider_name: str

    def __init__(
        self,
        model_name: str,
        base_url: str | None = None,
        api_key: str | None = None,
        config: GenerateConfig | None = None,
        timeout: float = 180,
        parallel: int = 2,
        **_: Any,
    ) -> None:
        super().__init__(model_name, base_url, api_key, [], config or GenerateConfig())
        self.timeout = float(timeout)
        # Inspect adapte seul le parallélisme (jusqu'à 20 et plus) : trop pour un abonnement.
        self.limiter = anyio.CapacityLimiter(int(parallel))

    async def generate(
        self,
        input: list[ChatMessage],
        tools: list[ToolInfo],
        tool_choice: ToolChoice,
        config: GenerateConfig,
    ) -> ModelOutput:
        if tools:
            raise ValueError("Les outils Inspect ne sont pas pris en charge par les CLI.")
        model = None if self.model_name == "default" else self.model_name
        provider = PROVIDERS[self.provider_name]
        async with self.limiter:
            reply = await ask(provider, flatten(input), model, self.timeout)
        output = ModelOutput.from_content(self.model_name, reply.text)
        if reply.input_tokens or reply.output_tokens:
            output.usage = ModelUsage(
                input_tokens=reply.input_tokens,
                output_tokens=reply.output_tokens,
                total_tokens=reply.input_tokens + reply.output_tokens,
            )
        return output

    def connection_key(self) -> str:
        return self.provider_name


def _api(name: str) -> type[ModelAPI]:
    return type(f"{name.title()}CliAPI", (CliModelAPI,), {"provider_name": name})


@modelapi(name="claude-cli")
def claude_cli() -> type[ModelAPI]:
    return _api("claude")


@modelapi(name="codex-cli")
def codex_cli() -> type[ModelAPI]:
    return _api("codex")


@modelapi(name="agy-cli")
def agy_cli() -> type[ModelAPI]:
    return _api("agy")


@modelapi(name="grok-cli")
def grok_cli() -> type[ModelAPI]:
    return _api("grok")


@modelapi(name="opencode-cli")
def opencode_cli() -> type[ModelAPI]:
    return _api("opencode")
