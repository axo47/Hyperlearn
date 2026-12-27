"""Stand-ins that keep everything in memory and follow the same rules as the real ones."""

from dataclasses import replace
from datetime import UTC, datetime
from itertools import count
from typing import Any
from urllib.parse import parse_qs

import httpx2

from app.services.accounts import Credentials, EmailTakenError, User
from app.services.sessions import Session


class FakeUserStore:
    def __init__(self) -> None:
        self.credentials: dict[str, Credentials] = {}
        self._google_ids: dict[str, str] = {}
        self._ids = count(1)

    async def add(self, name: str, email: str, password_hash: str) -> User:
        return self._add(name, email, password_hash)

    async def add_google(self, name: str, email: str, google_id: str) -> User:
        if google_id in self._google_ids:
            raise EmailTakenError
        user = self._add(name, email, None)
        self._google_ids[google_id] = user.id
        return user

    async def find_by_google_id(self, google_id: str) -> User | None:
        credentials = self.credentials.get(self._google_ids.get(google_id, ""))
        return None if credentials is None else credentials.user

    async def find_credentials(self, email: str) -> Credentials | None:
        return next((c for c in self.credentials.values() if c.user.email == email), None)

    async def find_credentials_by_id(self, user_id: str) -> Credentials | None:
        return self.credentials.get(user_id)

    async def replace_password_hash(self, user_id: str, old: str, new: str) -> bool:
        credentials = self.credentials.get(user_id)
        if credentials is None or credentials.password_hash != old:
            return False
        self.credentials[user_id] = replace(credentials, password_hash=new)
        return True

    async def delete(self, user_id: str) -> None:
        self.credentials.pop(user_id, None)
        self._google_ids = {key: id_ for key, id_ in self._google_ids.items() if id_ != user_id}

    def _add(self, name: str, email: str, password_hash: str | None) -> User:
        if any(c.user.email == email for c in self.credentials.values()):
            raise EmailTakenError
        user = User(str(next(self._ids)), name, email, has_password=password_hash is not None)
        self.credentials[user.id] = Credentials(user, password_hash)
        return user


class FakeSessionStore:
    def __init__(self) -> None:
        self.sessions: dict[str, tuple[Session, datetime]] = {}

    async def add(self, token_hash: str, session: Session, expires_at: datetime) -> None:
        self.sessions[token_hash] = (session, expires_at)

    async def find(self, token_hash: str) -> Session | None:
        found = self.sessions.get(token_hash)
        return found[0] if found is not None and found[1] > datetime.now(UTC) else None

    async def delete(self, token_hash: str) -> None:
        self.sessions.pop(token_hash, None)

    async def delete_all(self, user_id: str) -> None:
        self.sessions = {key: s for key, s in self.sessions.items() if s[0].user_id != user_id}


class FakeGoogleServer:
    """Answers like Google's own addresses, for `httpx2.MockTransport`."""

    def __init__(self) -> None:
        self.profile: dict[str, Any] = {
            "sub": "fake-google-id",
            "email": "Ada@example.com",
            "email_verified": True,
            "name": "Ada",
        }
        # The last form sent in exchange for a token.
        self.form: dict[str, list[str]] = {}

    def __call__(self, request: httpx2.Request) -> httpx2.Response:
        if request.method == "POST":
            self.form = parse_qs(request.content.decode())
            return httpx2.Response(200, json={"access_token": "fake-token"})
        if request.headers.get("Authorization") != "Bearer fake-token":
            return httpx2.Response(401)
        return httpx2.Response(200, json=self.profile)
