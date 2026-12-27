from fastapi import HTTPException, Request, status


async def refuse_other_websites(request: Request) -> None:
    """Stop another website from acting as the student, whose browser adds the session cookie."""
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return
    site = request.headers.get("sec-fetch-site")
    origin = request.headers.get("origin")
    if site is not None:
        # "none" is the student's own action, such as typing the address.
        accepted = site in ("same-origin", "none")
    elif origin is not None:
        # Older browsers only send this one, such as "https://example.com:8000", or "null".
        accepted = origin.partition("://")[2] == request.headers.get("host")
    else:
        # Not a browser, so nobody's cookie was added without them knowing.
        accepted = True
    if not accepted:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "other_website")
