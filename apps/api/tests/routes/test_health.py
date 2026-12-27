from collections.abc import Callable

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.deps import database_is_reachable


@pytest.mark.parametrize(
    ("reachable", "code", "status"), [(True, 200, "ok"), (False, 503, "database unavailable")]
)
def test_health_reports_the_database(
    reachable: bool, code: int, status: str, load_app: Callable[[], FastAPI]
) -> None:
    app = load_app()
    app.dependency_overrides[database_is_reachable] = lambda: reachable
    response = TestClient(app).get("/api/v1/health")
    assert response.status_code == code
    assert response.json() == {"status": status}
