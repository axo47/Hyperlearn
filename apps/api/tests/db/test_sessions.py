import asyncio
from datetime import UTC, datetime
from unittest.mock import AsyncMock, MagicMock

from app.db.sessions import MongoSessionStore


def test_expired_session_is_not_searched_for() -> None:
    sessions = AsyncMock()
    sessions.find_one.return_value = None
    database = MagicMock()
    database.__getitem__.return_value = sessions

    before = datetime.now(UTC)
    assert asyncio.run(MongoSessionStore(database).find("a hash")) is None
    # MongoDB deletes expired sessions late, so the query has to leave them out.
    query = sessions.find_one.await_args.args[0]
    assert before <= query["expires_at"]["$gt"] <= datetime.now(UTC)
