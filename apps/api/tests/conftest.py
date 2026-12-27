import importlib
import os
import sys
from collections.abc import Callable

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.config import Settings
from app.deps import get_accounts
from app.services.accounts import Accounts
from app.services.sessions import Sessions
from tests.fakes import FakeSessionStore, FakeUserStore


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


@pytest.fixture
def session_store() -> FakeSessionStore:
    return FakeSessionStore()


@pytest.fixture
def app(load_app: Callable[[], FastAPI], session_store: FakeSessionStore) -> FastAPI:
    """The API, with accounts and sessions kept in memory."""
    app = load_app()
    accounts = Accounts(FakeUserStore(), Sessions(session_store))
    app.dependency_overrides[get_accounts] = lambda: accounts
    return app


@pytest.fixture
def client(app: FastAPI) -> TestClient:
    # HTTPS, or the session cookie would not be sent back.
    return TestClient(app, base_url="https://testserver")
