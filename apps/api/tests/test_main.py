from collections.abc import Callable

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient


def test_docs_are_served_in_development(
    load_app: Callable[[], FastAPI], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("FASTAPI_ENV", "development")
    assert TestClient(load_app()).get("/docs").status_code == 200


@pytest.mark.parametrize("path", ["/docs", "/openapi.json"])
def test_docs_are_not_served_by_default(path: str, load_app: Callable[[], FastAPI]) -> None:
    assert TestClient(load_app()).get(path).status_code == 404


def test_trailing_slash_does_not_redirect(load_app: Callable[[], FastAPI]) -> None:
    client = TestClient(load_app(), follow_redirects=False)
    assert client.get("/api/v1/health/").status_code == 404
