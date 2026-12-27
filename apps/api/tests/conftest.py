import importlib
import os
import sys
from collections.abc import Callable

import httpx2
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.config import Settings
from app.deps import get_accounts, get_google
from app.google import Google
from app.services.accounts import Accounts
from app.services.sessions import Sessions
from tests.fakes import FakeGoogleServer, FakeSessionStore, FakeUserStore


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
def google_server() -> FakeGoogleServer:
    return FakeGoogleServer()


@pytest.fixture
def google(google_server: FakeGoogleServer) -> Google:
    http = httpx2.AsyncClient(transport=httpx2.MockTransport(google_server))
    return Google(
        "fake-client-id", SecretStr("fake-client-secret"), "https://testserver/back", http
    )


@pytest.fixture
def app(
    load_app: Callable[[], FastAPI], session_store: FakeSessionStore, google: Google
) -> FastAPI:
    """The API, with accounts and sessions kept in memory, and a false Google."""
    app = load_app()
    accounts = Accounts(FakeUserStore(), Sessions(session_store))
    app.dependency_overrides[get_accounts] = lambda: accounts
    app.dependency_overrides[get_google] = lambda: google
    return app


@pytest.fixture
def client(app: FastAPI) -> TestClient:
    # HTTPS, or the session cookie would not be sent back.
    return TestClient(app, base_url="https://testserver")
