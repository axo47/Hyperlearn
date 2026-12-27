import base64
import hashlib
from urllib.parse import parse_qs, urlsplit

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.deps import get_google
from tests.fakes import FakeGoogleServer

START = "/api/v1/auth/google"
CALLBACK = f"{START}/callback"
ME = "/api/v1/me"


def _go_to_google(client: TestClient) -> dict[str, str]:
    """Return what Google receives in the address."""
    response = client.get(START, follow_redirects=False)
    assert response.status_code == 303
    address = urlsplit(response.headers["location"])
    assert address.netloc == "accounts.google.com"
    return {name: values[0] for name, values in parse_qs(address.query).items()}


def _come_back(client: TestClient, query: str) -> str:
    """Return where the student ends."""
    response = client.get(f"{CALLBACK}?{query}", follow_redirects=False)
    assert response.status_code == 303
    return response.headers["location"]


def test_student_signs_in_with_google(client: TestClient, google_server: FakeGoogleServer) -> None:
    sent = _go_to_google(client)
    assert sent["prompt"] == "select_account"

    query = f"state={sent['state']}&code=fake-code"
    assert _come_back(client, query) == "/"
    assert client.get(ME).json() == {
        "name": "Ada",
        "email": "ada@example.com",
        "has_password": False,
    }
    # Google makes this same comparison, so a stolen code is useless without our cookie.
    digest = hashlib.sha256(google_server.form["code_verifier"][0].encode()).digest()
    assert sent["code_challenge"] == base64.urlsafe_b64encode(digest).decode().rstrip("=")

    # The back button sends the same address again.
    assert _come_back(client, query) == "/login?error=google_failed"


@pytest.mark.parametrize(
    ("query", "error"),
    [
        ("code=fake-code", "google_failed"),
        ("state=wrong&code=fake-code", "google_failed"),
        ("state=%C3%A9&code=fake-code", "google_failed"),
        ("state={state}", "google_failed"),
        ("state={state}&error=access_denied", "google_cancelled"),
        # Another website can send the student here, so this is not a real refusal.
        ("state=wrong&error=access_denied", "google_failed"),
    ],
)
def test_unusable_return_signs_nobody_in(query: str, error: str, client: TestClient) -> None:
    state = _go_to_google(client)["state"]
    assert _come_back(client, query.format(state=state)) == f"/login?error={error}"
    assert client.get(ME).status_code == 401


def test_return_in_another_tab_does_not_stop_this_one(client: TestClient) -> None:
    first = _go_to_google(client)["state"]
    second = _go_to_google(client)["state"]
    assert _come_back(client, f"state={first}&code=fake-code") == "/login?error=google_failed"
    assert _come_back(client, f"state={second}&code=fake-code") == "/"


def test_unusable_profile_signs_nobody_in(
    client: TestClient, google_server: FakeGoogleServer
) -> None:
    google_server.profile["email_verified"] = False
    query = f"state={_go_to_google(client)['state']}&code=fake-code"
    assert _come_back(client, query) == "/login?error=google_failed"
    # Used once, even when it did not work.
    assert "__Host-google" not in client.cookies


def test_email_of_a_password_account_is_refused(client: TestClient) -> None:
    form = {"name": "Ada", "email": "ada@example.com", "password": "fake-password"}
    client.post("/api/v1/auth/register", json=form)
    query = f"state={_go_to_google(client)['state']}&code=fake-code"
    assert _come_back(client, query) == "/login?error=email_taken"


# The visitor can write anything in the address, even a false line of log.
@pytest.mark.parametrize(
    ("error", "logged"),
    [("server_error", "server_error"), ("a%0Afalse+line", "an unreadable error")],
)
def test_error_from_google_is_logged(
    error: str, logged: str, client: TestClient, caplog: pytest.LogCaptureFixture
) -> None:
    query = f"state={_go_to_google(client)['state']}&error={error}"
    assert _come_back(client, query) == "/login?error=google_failed"
    assert caplog.messages == [f"Google refused a sign-in with: {logged}"]


def test_link_made_by_someone_else_signs_nobody_in(client: TestClient) -> None:
    # Otherwise the student would work in the account of whoever made the link.
    assert _come_back(client, "code=fake-code") == "/login?error=google_failed"
    assert client.get(ME).status_code == 401


def test_google_account_has_no_password_to_change(client: TestClient) -> None:
    _come_back(client, f"state={_go_to_google(client)['state']}&code=fake-code")
    form = {"current_password": "fake-password", "new_password": "new-fake-password"}
    response = client.put(f"{ME}/password", json=form)
    assert response.status_code == 409
    assert response.json() == {"detail": "no_password"}


def test_google_can_be_missing(app: FastAPI, client: TestClient) -> None:
    assert client.get("/api/v1/auth/options").json() == {"google": True}
    app.dependency_overrides[get_google] = lambda: None
    assert client.get("/api/v1/auth/options").json() == {"google": False}
    assert client.get(START).status_code == 404
