import os

import pytest
from pydantic import SecretStr

from app.config import Settings


@pytest.fixture
def configured_env_file() -> object:
    """The `.env` path the application really uses, read before the tests are isolated from it."""
    return Settings.model_config.get("env_file")


@pytest.fixture(autouse=True)
def isolated_settings(configured_env_file: object, monkeypatch: pytest.MonkeyPatch) -> None:
    """Keep a developer's own secrets out of the tests, and the tests independent of them."""
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    # Settings ignores case, so on Linux `mongodb_uri` would be read as well as `MONGODB_URI`.
    for name in list(os.environ):
        if name.lower() in Settings.model_fields:
            monkeypatch.delenv(name)


@pytest.fixture
def settings() -> Settings:
    return Settings(mongodb_uri=SecretStr("mongodb://localhost"))
