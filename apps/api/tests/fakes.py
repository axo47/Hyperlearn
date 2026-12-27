"""Stores that keep everything in memory and follow the same rules as the real ones."""

from datetime import UTC, datetime

from app.services.sessions import Session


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
