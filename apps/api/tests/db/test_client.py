import asyncio
from unittest.mock import AsyncMock

from pymongo.errors import ServerSelectionTimeoutError

from app.db.client import is_reachable


def test_database_that_does_not_answer_is_not_reachable() -> None:
    client = AsyncMock()
    client.admin.command.side_effect = ServerSelectionTimeoutError("no server")
    assert asyncio.run(is_reachable(client)) is False
