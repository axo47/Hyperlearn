from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient
from pymongo.errors import ServerSelectionTimeoutError

from tests.fakes import FakeSessionStore

REGISTER = "/api/v1/auth/register"
ME = "/api/v1/me"
ADA = {"name": "Ada", "email": "ada@example.com", "password": "fake-password"}


# Every private route must be listed here.
@pytest.mark.parametrize(("method", "path"), [("GET", ME)])
def test_private_route_needs_a_session(method: str, path: str, client: TestClient) -> None:
    response = client.request(method, path, headers={"Cookie": "__Host-session=unknown"})
    assert response.status_code == 401
    assert response.json() == {"detail": "not_signed_in"}


def test_database_outage_does_not_sign_out(
    session_store: FakeSessionStore, client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    client.post(REGISTER, json=ADA)
    with monkeypatch.context() as outage:
        for method in ("find", "delete"):
            failure = AsyncMock(side_effect=ServerSelectionTimeoutError("no server"))
            outage.setattr(session_store, method, failure)
        for response in (client.get(ME), client.post("/api/v1/auth/logout")):
            assert response.status_code == 503
            assert response.json() == {"detail": "database_unavailable"}
            assert "set-cookie" not in response.headers
    assert client.get(ME).status_code == 200
