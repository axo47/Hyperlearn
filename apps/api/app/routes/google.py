import logging
import re
import secrets
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from starlette.datastructures import QueryParams

from app.deps import get_accounts, get_google
from app.google import Google, GoogleError
from app.routes.cookies import clear_cookie, read_cookie, set_cookie
from app.routes.session_cookie import set_session
from app.services.accounts import Accounts, EmailTakenError

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth")

# Keeps `state` and the PKCE verifier while the student is at Google.
_COOKIE = "__Host-google"
_COOKIE_SECONDS = 10 * 60


class AuthOptions(BaseModel):
    google: bool


@router.get("/options")
async def read_options(google: Annotated[Google | None, Depends(get_google)]) -> AuthOptions:
    return AuthOptions(google=google is not None)


@router.get(
    "/google",
    status_code=status.HTTP_303_SEE_OTHER,
    response_class=RedirectResponse,
    responses={
        status.HTTP_303_SEE_OTHER: {"description": "Sends the browser to Google"},
        status.HTTP_404_NOT_FOUND: {"description": "Google is not set up"},
    },
)
async def start_google(google: Annotated[Google | None, Depends(get_google)]) -> RedirectResponse:
    if google is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "google_not_set_up")
    state = secrets.token_urlsafe(32)
    verifier = secrets.token_urlsafe(32)
    response = _redirect(google.authorization_url(state, verifier))
    # Neither of the two can contain a dot.
    set_cookie(response, _COOKIE, f"{state}.{verifier}", max_age=_COOKIE_SECONDS)
    return response


@router.get(
    "/google/callback",
    status_code=status.HTTP_303_SEE_OTHER,
    response_class=RedirectResponse,
    responses={
        status.HTTP_303_SEE_OTHER: {
            "description": "Goes to `/`, signed in, or to `/login?error=` with "
            "`google_cancelled`, `google_failed` or `email_taken`"
        },
        status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "The database does not answer"},
    },
)
async def finish_google(
    request: Request,
    google: Annotated[Google | None, Depends(get_google)],
    accounts: Annotated[Accounts, Depends(get_accounts)],
) -> RedirectResponse:
    # The parameters are read by hand, because a browser comes here: a wrong one must lead to the
    # sign-in screen, not to a `422` in JSON.
    verifier = _read_verifier(request)
    if google is None or verifier is None:
        # The cookie stays: another tab may still need it, and any website can link to this route.
        return _back_to_login("google_failed")
    response = await _sign_in(request.query_params, google, verifier, accounts)
    # It is used once, even when it did not work.
    clear_cookie(response, _COOKIE)
    return response


def _read_verifier(request: Request) -> str | None:
    """Return `None` unless this same browser was sent to Google by us a moment ago.

    Otherwise, someone could make a student open a link that signs them in to another account.
    """
    expected, _, verifier = (read_cookie(request, _COOKIE) or "").partition(".")
    if not expected or not verifier:
        return None
    state = request.query_params.get("state", "")
    # As bytes, because it refuses text with accents.
    return verifier if secrets.compare_digest(state.encode(), expected.encode()) else None


async def _sign_in(
    parameters: QueryParams, google: Google, verifier: str, accounts: Accounts
) -> RedirectResponse:
    error = parameters.get("error")
    if error == "access_denied":
        return _back_to_login("google_cancelled")
    if error is not None:
        # The visitor can change it in the address, so it could hold a false line of log.
        readable = re.fullmatch(r"[a-z_]{1,50}", error) is not None
        logger.warning(
            "Google refused a sign-in with: %s", error if readable else "an unreadable error"
        )
        return _back_to_login("google_failed")
    code = parameters.get("code")
    if not code:
        return _back_to_login("google_failed")
    try:
        profile = await google.fetch_profile(code, verifier)
        signed_in = await accounts.sign_in_with_google(profile)
    except GoogleError:
        return _back_to_login("google_failed")
    except EmailTakenError:
        return _back_to_login("email_taken")
    response = _redirect("/")
    set_session(response, signed_in.token)
    return response


def _back_to_login(
    error: Literal["google_cancelled", "google_failed", "email_taken"],
) -> RedirectResponse:
    return _redirect(f"/login?error={error}")


def _redirect(address: str) -> RedirectResponse:
    return RedirectResponse(address, status.HTTP_303_SEE_OTHER)
