from typing import Annotated

from fastapi import Depends, Request, Response

from app.services.sessions import SESSION_DAYS

# With this prefix, browsers refuse the cookie unless it is `Secure`, for the whole site and set
# by this very host, so that a neighbouring subdomain cannot replace it.
_NAME = "__Host-session"


def read_cookie(request: Request, name: str) -> str | None:
    """Find a cookie by its exact name.

    `request.cookies` also removes unusual spaces, such as the byte 0xA0, around a name. With one
    in front, the browser sees no `__Host-` prefix to protect, so a neighbouring subdomain could
    set a cookie that is then read as ours.
    """
    for header in request.headers.getlist("cookie"):
        for pair in header.split(";"):
            found, _, value = pair.strip(" \t").partition("=")
            if found == name:
                return value
    return None


async def _read_session(request: Request) -> str | None:
    return read_cookie(request, _NAME)


# `None` when the request has no such cookie.
SessionToken = Annotated[str | None, Depends(_read_session)]


def set_session(response: Response, token: str) -> None:
    response.set_cookie(
        _NAME,
        token,
        max_age=SESSION_DAYS * 24 * 60 * 60,
        secure=True,
        httponly=True,
        samesite="lax",
    )


def clear_session(response: Response) -> None:
    # The browser also checks the prefix here, so `Secure` is needed again.
    response.delete_cookie(_NAME, secure=True, httponly=True, samesite="lax")
