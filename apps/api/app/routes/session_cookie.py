from typing import Annotated

from fastapi import Depends, Request, Response

from app.routes.cookies import clear_cookie, read_cookie, set_cookie
from app.services.sessions import SESSION_DAYS

_NAME = "__Host-session"


async def _read_session(request: Request) -> str | None:
    return read_cookie(request, _NAME)


# `None` when the request has no such cookie.
SessionToken = Annotated[str | None, Depends(_read_session)]


def set_session(response: Response, token: str) -> None:
    set_cookie(response, _NAME, token, max_age=SESSION_DAYS * 24 * 60 * 60)


def clear_session(response: Response) -> None:
    clear_cookie(response, _NAME)
