import json
from collections.abc import Callable

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.deps import get_accounts
from app.services.accounts import Accounts, EmailTakenError, User

REGISTER = "/api/v1/auth/register"
ADA = {"name": "Ada", "email": "ada@example.com", "password": "fake-password"}


class FakeUserStore:
    """Refuse an email it already has, like the real one."""

    def __init__(self) -> None:
        self.emails: set[str] = set()

    async def add(self, name: str, email: str, password_hash: str) -> User:
        if email in self.emails:
            raise EmailTakenError
        self.emails.add(email)
        return User(id="1", name=name, email=email)


@pytest.fixture
def client(load_app: Callable[[], FastAPI]) -> TestClient:
    app = load_app()
    accounts = Accounts(FakeUserStore())
    app.dependency_overrides[get_accounts] = lambda: accounts
    return TestClient(app)


def test_sign_up_returns_only_the_name_and_email(client: TestClient) -> None:
    response = client.post(REGISTER, json=ADA)
    assert response.status_code == 201
    assert response.json() == {"name": "Ada", "email": "ada@example.com"}


def test_email_can_only_be_used_once(client: TestClient) -> None:
    client.post(REGISTER, json=ADA)
    response = client.post(REGISTER, json=ADA | {"email": "ADA@example.com"})
    assert response.status_code == 409
    assert response.json() == {"detail": "email_taken"}


# The second one is six accented letters, each sent as a letter followed by its accent.
@pytest.mark.parametrize("password", ["eleven-char", "e\u0301" * 6])
def test_short_password_is_refused(password: str, client: TestClient) -> None:
    response = client.post(REGISTER, json=ADA | {"password": password})
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", "password"]


def test_huge_request_is_refused(client: TestClient) -> None:
    response = client.post(REGISTER, json=ADA | {"name": "x" * 20_000})
    assert response.status_code == 413


@pytest.mark.parametrize("field", ["name", "password"])
def test_half_a_character_is_refused(field: str, client: TestClient) -> None:
    # JSON can hold half of an emoji, which cannot be encoded to be hashed, stored or sent back.
    body = json.dumps(ADA | {field: "fake-password\ud800"})
    response = client.post(REGISTER, content=body, headers={"Content-Type": "application/json"})
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", field]
