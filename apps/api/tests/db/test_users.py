import asyncio
from unittest.mock import AsyncMock, MagicMock

import pytest
from pymongo.errors import DuplicateKeyError

from app.db.users import MongoUserStore
from app.services.accounts import EmailTakenError


def test_email_already_in_the_database_is_refused() -> None:
    users = AsyncMock()
    users.insert_one.side_effect = DuplicateKeyError("duplicate key")
    database = MagicMock()
    database.__getitem__.return_value = users
    with pytest.raises(EmailTakenError):
        asyncio.run(MongoUserStore(database).add("Ada", "ada@example.com", "a hash"))
    # Without this index, MongoDB would accept the same email twice.
    users.create_index.assert_awaited_once_with("email", unique=True)


def test_google_account_can_only_be_used_once() -> None:
    users = AsyncMock()
    database = MagicMock()
    database.__getitem__.return_value = users
    asyncio.run(MongoUserStore(database).add_google("Ada", "ada@example.com", "fake-google-id"))
    assert users.insert_one.await_args.args[0]["google_id"] == "fake-google-id"
    # `sparse`, or MongoDB would accept a single account without Google.
    users.create_index.assert_any_await("google_id", unique=True, sparse=True)
