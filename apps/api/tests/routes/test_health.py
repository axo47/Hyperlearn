from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


def test_health_answers_ok(settings: Settings) -> None:
    response = TestClient(create_app(settings)).get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
