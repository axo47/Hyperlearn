import json

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from starlette.types import Receive, Scope, Send

REGISTER = "/api/v1/auth/register"
LOGIN = "/api/v1/auth/login"
LOGOUT = "/api/v1/auth/logout"
ME = "/api/v1/me"
ADA = {"name": "Ada", "email": "ada@example.com", "password": "fake-password"}


def test_sign_up_returns_only_the_account(client: TestClient) -> None:
    response = client.post(REGISTER, json=ADA)
    assert response.status_code == 201
    assert response.json() == {"name": "Ada", "email": "ada@example.com", "has_password": True}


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


def test_student_signs_up_out_and_in_again(client: TestClient) -> None:
    account = client.post(REGISTER, json=ADA).json()
    assert client.get(ME).json() == account
    old_cookie = f"__Host-session={client.cookies['__Host-session']}"

    assert client.post(LOGOUT).status_code == 204
    assert client.get(ME).status_code == 401
    # Someone who copied the cookie is signed out too.
    assert client.get(ME, headers={"Cookie": old_cookie}).status_code == 401

    response = client.post(LOGIN, json={"email": ADA["email"], "password": ADA["password"]})
    assert response.status_code == 200
    assert response.json() == account
    assert client.get(ME).json() == account


def test_session_cookie_is_protected(client: TestClient) -> None:
    cookie = client.post(REGISTER, json=ADA).headers["set-cookie"]
    assert cookie.startswith("__Host-session=")
    attributes = {"HttpOnly", "Secure", "SameSite=lax", "Path=/", "Max-Age=1209600"}
    assert attributes <= set(cookie.split("; "))


# A neighbouring subdomain can set the last one, because its name does not start with `__Host-`.
@pytest.mark.parametrize(("prefix", "code"), [(b"", 200), (b"other=1; ", 200), (b"\xa0", 401)])
def test_only_the_exact_cookie_name_is_accepted(
    prefix: bytes, code: int, app: FastAPI, client: TestClient
) -> None:
    client.post(REGISTER, json=ADA)
    cookie = prefix + b"__Host-session=" + client.cookies["__Host-session"].encode()

    async def send_raw_cookie(scope: Scope, receive: Receive, send: Send) -> None:
        # The test client would encode this byte in another way.
        await app({**scope, "headers": [(b"cookie", cookie)]}, receive, send)

    assert TestClient(send_raw_cookie).get(ME).status_code == code


def test_short_wrong_password_is_wrong_rather_than_invalid(client: TestClient) -> None:
    client.post(REGISTER, json=ADA)
    response = client.post(LOGIN, json={"email": ADA["email"], "password": "short"})
    assert response.status_code == 401
    assert response.json() == {"detail": "wrong_credentials"}
