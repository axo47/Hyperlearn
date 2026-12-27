import asyncio
import base64
import hashlib
import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated, Literal
from urllib.parse import urlencode

import httpx2
from pydantic import BaseModel, EmailStr, SecretStr, StringConstraints, ValidationError

from app.config import Settings
from app.services.accounts import GoogleProfile

logger = logging.getLogger(__name__)

# From https://accounts.google.com/.well-known/openid-configuration
AUTHORIZATION_ADDRESS = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_ADDRESS = "https://oauth2.googleapis.com/token"  # noqa: S105
PROFILE_ADDRESS = "https://openidconnect.googleapis.com/v1/userinfo"

TIMEOUT_SECONDS = 10


class GoogleError(Exception):
    """Google did not give a profile that we can use. The reason is logged."""


class _TokenAnswer(BaseModel):
    # Only what an HTTP header can hold, since it is sent back in one.
    access_token: Annotated[str, StringConstraints(pattern=r"^[\x21-\x7e]+$")]


class _ProfileAnswer(BaseModel):
    sub: Annotated[str, StringConstraints(min_length=1, max_length=255)]
    email: EmailStr
    # Otherwise anyone could open an account with someone else's address.
    email_verified: Literal[True]
    name: str | None = None


class Google:
    """Signing in with Google, with its "authorization code" flow and PKCE."""

    def __init__(
        self,
        client_id: str,
        client_secret: SecretStr,
        redirect_uri: str,
        http: httpx2.AsyncClient,
    ) -> None:
        self._client_id = client_id
        self._client_secret = client_secret
        self._redirect_uri = redirect_uri
        self._http = http

    def authorization_url(self, state: str, verifier: str) -> str:
        """Where to send the student. Google sends `state` back, and will ask for `verifier`."""
        digest = hashlib.sha256(verifier.encode()).digest()
        query = {
            "client_id": self._client_id,
            "redirect_uri": self._redirect_uri,
            "response_type": "code",
            "scope": "openid email profile",
            "state": state,
            "code_challenge": base64.urlsafe_b64encode(digest).rstrip(b"=").decode(),
            "code_challenge_method": "S256",
            # Students share computers: never pick the last account without asking.
            "prompt": "select_account",
        }
        return f"{AUTHORIZATION_ADDRESS}?{urlencode(query)}"

    async def fetch_profile(self, code: str, verifier: str) -> GoogleProfile:
        try:
            # For both requests together. The client's own timeout starts again at each byte.
            async with asyncio.timeout(TIMEOUT_SECONDS):
                token = await self._fetch_token(code, verifier)
                answer = await self._http.get(
                    PROFILE_ADDRESS,
                    headers={"Authorization": f"Bearer {token}"},
                    timeout=TIMEOUT_SECONDS,
                )
                profile = _check(answer, _ProfileAnswer)
        except httpx2.HTTPStatusError as error:
            reason = f"{error.request.url.host} answered {error.response.status_code}"
        except (httpx2.RequestError, TimeoutError, ValidationError) as error:
            # Not its message, which can repeat what Google sent.
            reason = type(error).__name__
        else:
            return GoogleProfile(id=profile.sub, email=profile.email, name=profile.name or "")
        logger.warning("Signing in with Google failed: %s", reason)
        raise GoogleError

    async def _fetch_token(self, code: str, verifier: str) -> str:
        form = {
            "client_id": self._client_id,
            "client_secret": self._client_secret.get_secret_value(),
            "code": code,
            "code_verifier": verifier,
            "grant_type": "authorization_code",
            "redirect_uri": self._redirect_uri,
        }
        answer = await self._http.post(TOKEN_ADDRESS, data=form, timeout=TIMEOUT_SECONDS)
        return _check(answer, _TokenAnswer).access_token


@asynccontextmanager
async def open_google(settings: Settings, redirect_uri: str) -> AsyncIterator[Google | None]:
    """Give `None` when Google is not set up."""
    if settings.google_client_id is None or settings.google_client_secret is None:
        # Without opening the client: it reads the proxy and certificate settings of the computer,
        # and a wrong one would stop the API of someone who does not use Google.
        yield None
        return
    async with httpx2.AsyncClient() as http:
        yield Google(settings.google_client_id, settings.google_client_secret, redirect_uri, http)


def _check[Answer: BaseModel](response: httpx2.Response, model: type[Answer]) -> Answer:
    # Also refuses a redirect, which the client does not follow.
    response.raise_for_status()
    return model.model_validate_json(response.content)
