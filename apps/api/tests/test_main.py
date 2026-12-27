import importlib
import tomllib
from collections.abc import Callable
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import ValidationError

PYPROJECT = Path(__file__).resolve().parents[1] / "pyproject.toml"

DESCRIPTION_PATHS = ["/docs", "/redoc", "/openapi.json"]


def test_app_refuses_to_start_without_its_secret(
    load_app: Callable[[], FastAPI], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.delenv("MONGODB_URI")
    with pytest.raises(ValidationError, match="mongodb_uri"):
        load_app()


@pytest.mark.parametrize("path", DESCRIPTION_PATHS)
def test_api_description_is_served_in_development(
    path: str, load_app: Callable[[], FastAPI], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("FASTAPI_ENV", "development")
    assert TestClient(load_app()).get(path).status_code == 200


@pytest.mark.parametrize("path", DESCRIPTION_PATHS)
def test_api_description_is_not_served_by_default(
    path: str, load_app: Callable[[], FastAPI]
) -> None:
    assert TestClient(load_app()).get(path).status_code == 404


@pytest.mark.parametrize("environment", ["", "production", "staging", "Development"])
@pytest.mark.parametrize("path", DESCRIPTION_PATHS)
def test_api_description_is_not_served_in_other_environments(
    path: str,
    environment: str,
    load_app: Callable[[], FastAPI],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("FASTAPI_ENV", environment)
    assert TestClient(load_app()).get(path).status_code == 404


@pytest.mark.parametrize("environment", ["development", "production"])
def test_api_description_can_always_be_generated(
    environment: str, load_app: Callable[[], FastAPI], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("FASTAPI_ENV", environment)
    assert "/api/v1/health" in load_app().openapi()["paths"]


def test_trailing_slash_does_not_redirect(load_app: Callable[[], FastAPI]) -> None:
    client = TestClient(load_app(), follow_redirects=False)
    assert client.get("/api/v1/health/").status_code == 404


def test_configured_entrypoint_is_the_app(load_app: Callable[[], FastAPI]) -> None:
    app = load_app()
    config = tomllib.loads(PYPROJECT.read_text(encoding="utf-8"))
    module, _, name = config["tool"]["fastapi"]["entrypoint"].partition(":")
    assert getattr(importlib.import_module(module), name) is app
