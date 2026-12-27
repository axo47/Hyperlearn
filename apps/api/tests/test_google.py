import asyncio
from collections.abc import Callable
from pathlib import Path

import httpx2
import pytest
from pydantic import SecretStr

from app.config import Settings
from app.google import Google, GoogleError, open_google
from app.services.accounts import GoogleProfile
from tests.fakes import FakeGoogleServer


def test_profile_is_fetched_with_the_code(google: Google, google_server: FakeGoogleServer) -> None:
    profile = asyncio.run(google.fetch_profile("fake-code", "fake-verifier"))
    assert profile == GoogleProfile("fake-google-id", "Ada@example.com", "Ada")
    assert google_server.form == {
        "client_id": ["fake-client-id"],
        "client_secret": ["fake-client-secret"],
        "code": ["fake-code"],
        "code_verifier": ["fake-verifier"],
        "grant_type": ["authorization_code"],
        "redirect_uri": ["https://testserver/back"],
    }


def _answer_with_unverified_email(request: httpx2.Request) -> httpx2.Response:
    server = FakeGoogleServer()
    server.profile["email_verified"] = False
    return server(request)


def _refuse_the_code(request: httpx2.Request) -> httpx2.Response:
    return httpx2.Response(400, json={"error": "invalid_grant"})


def _answer_with_a_page(request: httpx2.Request) -> httpx2.Response:
    return httpx2.Response(200, text="<html>ada@example.com fake-token</html>")


def _never_answer(request: httpx2.Request) -> httpx2.Response:
    raise httpx2.ReadTimeout("no answer to fake-code")


@pytest.mark.parametrize(
    "server",
    [_answer_with_unverified_email, _refuse_the_code, _answer_with_a_page, _never_answer],
)
def test_unusable_answer_is_an_error_that_logs_nothing_private(
    server: Callable[[httpx2.Request], httpx2.Response], caplog: pytest.LogCaptureFixture
) -> None:
    http = httpx2.AsyncClient(transport=httpx2.MockTransport(server))
    google = Google("fake-client-id", SecretStr("fake-client-secret"), "https://testserver", http)
    with pytest.raises(GoogleError):
        asyncio.run(google.fetch_profile("fake-code", "fake-verifier"))
    assert "Signing in with Google failed" in caplog.text
    for private in (
        "fake-code",
        "fake-verifier",
        "fake-token",
        "fake-client-secret",
        "example.com",
    ):
        assert private not in caplog.text


def test_nothing_is_opened_when_google_is_not_set_up(
    valid_settings: None, monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    # Opening an HTTP client fails with this setting of the computer, which has nothing to do
    # with someone who does not use Google.
    monkeypatch.setenv("SSL_CERT_FILE", str(tmp_path / "missing.pem"))

    async def open_and_close() -> Google | None:
        async with open_google(Settings(), "https://testserver/back") as google:
            return google

    assert asyncio.run(open_and_close()) is None
