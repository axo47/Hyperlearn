from collections.abc import Callable

from fastapi import FastAPI
from fastapi.testclient import TestClient


def test_health_answers_ok(load_app: Callable[[], FastAPI]) -> None:
    response = TestClient(load_app()).get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
