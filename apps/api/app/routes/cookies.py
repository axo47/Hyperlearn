"""Cookies whose name starts with `__Host-`.

With this prefix, browsers refuse a cookie unless it is `Secure`, for the whole site and set by
this very host, so that a neighbouring subdomain cannot replace it.
"""

from fastapi import Request, Response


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


def set_cookie(response: Response, name: str, value: str, max_age: int) -> None:
    response.set_cookie(name, value, max_age, secure=True, httponly=True, samesite="lax")


def clear_cookie(response: Response, name: str) -> None:
    # The browser also checks the prefix here, so `Secure` is needed again.
    response.delete_cookie(name, secure=True, httponly=True, samesite="lax")
