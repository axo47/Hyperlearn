import anyio
import pytest
from inspect_ai.model import ChatMessageSystem, ChatMessageUser, ContentImage, get_model

from hyperlearn import models
from hyperlearn.providers import Reply


def test_conversation_is_flattened_and_calls_are_limited(monkeypatch):
    active = peak = 0
    prompts = []

    async def fake_ask(provider, prompt, model, timeout):
        nonlocal active, peak
        active += 1
        peak = max(peak, active)
        prompts.append((provider.name, prompt, model))
        await anyio.sleep(0.02)
        active -= 1
        return Reply("ok", 3, 1)

    monkeypatch.setattr(models, "ask", fake_ask)
    messages = [ChatMessageSystem(content="Sois bref."), ChatMessageUser(content="Salut")]

    async def run():
        model = get_model("claude-cli/sonnet", memoize=False)
        async with anyio.create_task_group() as group:
            for _ in range(8):
                group.start_soon(model.generate, messages)
        return await get_model("codex-cli/default", memoize=False).generate(messages)

    output = anyio.run(run)
    assert peak == 2
    assert prompts[0] == ("claude", "[Instructions]\nSois bref.\n\n[Élève]\nSalut", "sonnet")
    assert prompts[-1][0] == "codex" and prompts[-1][2] is None
    assert (output.completion, output.usage.total_tokens) == ("ok", 4)


def test_images_are_refused_instead_of_silently_dropped():
    message = ChatMessageUser(content=[ContentImage(image="data:image/png;base64,AA==")])
    with pytest.raises(ValueError, match="texte"):
        models.flatten([message])
