import importlib
import os
import sys
from collections.abc import Callable

import pytest
from fastapi import FastAPI

from app.config import Settings


@pytest.fixture(autouse=True)
def isolated_settings(monkeypatch: pytest.MonkeyPatch) -> None:
    """Keep a developer's own secrets out of the tests, and the tests independent of them."""
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    # Settings ignores case, so on Linux `mongodb_uri` would be read as well as `MONGODB_URI`.
    for name in list(os.environ):
        if name.lower() in Settings.model_fields:
            monkeypatch.delenv(name)


@pytest.fixture
def valid_settings(isolated_settings: None, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("MONGODB_URI", "mongodb://localhost")
    monkeypatch.setenv("MONGODB_PASSWORD", "fake-password")


@pytest.fixture
def load_app(valid_settings: None) -> Callable[[], FastAPI]:
    """Import `app.main` afresh at each call, because it reads the settings when imported."""

    def load() -> FastAPI:
        sys.modules.pop("app.main", None)
        app: FastAPI = importlib.import_module("app.main").app
        return app

    return load
