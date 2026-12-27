import hashlib
import secrets
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Protocol

# Counted from the sign-in: using the app does not make a session last longer.
SESSION_DAYS = 14


@dataclass(frozen=True)
class Session:
    user_id: str
    # Says which password opened the session. `None` for an account without a password.
    password_stamp: str | None


class SessionStore(Protocol):
    async def add(self, token_hash: str, session: Session, expires_at: datetime) -> None: ...

    async def find(self, token_hash: str) -> Session | None:
        """Never find an expired session."""
        ...

    async def delete(self, token_hash: str) -> None: ...

    async def delete_all(self, user_id: str) -> None: ...


class Sessions:
    """The rules of a session, which keeps a student signed in on one device."""

    def __init__(self, store: SessionStore) -> None:
        self._store = store

    async def start(self, user_id: str, password_hash: str | None) -> str:
        """Return the token that proves who the student is. It is not kept here.

        `password_hash` is the one that was checked, even if the password changed since.
        """
        token = secrets.token_urlsafe(32)
        expires_at = datetime.now(UTC) + timedelta(days=SESSION_DAYS)
        session = Session(user_id, stamp_password(password_hash))
        await self._store.add(_hash_token(token), session, expires_at)
        return token

    async def find(self, token: str) -> Session | None:
        return await self._store.find(_hash_token(token))

    async def end(self, token: str) -> None:
        await self._store.delete(_hash_token(token))

    async def end_all(self, user_id: str) -> None:
        await self._store.delete_all(user_id)


def stamp_password(password_hash: str | None) -> str | None:
    # Hashed again, so that password hashes are only kept in one place.
    return None if password_hash is None else hashlib.sha256(password_hash.encode()).hexdigest()


def _hash_token(token: str) -> str:
    # So that a stolen database gives no session. Unlike a password, a token is too random to be
    # guessed, so a fast hash is enough.
    return hashlib.sha256(token.encode()).hexdigest()
