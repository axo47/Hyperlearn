from datetime import UTC, datetime

import pymongo
from pymongo.errors import DuplicateKeyError

from app.db.client import TIMEOUT_SECONDS, MongoDatabase
from app.services.accounts import EmailTakenError, User


class MongoUserStore:
    """The `users` collection."""

    def __init__(self, database: MongoDatabase) -> None:
        self._users = database["users"]

    async def add(self, name: str, email: str, password_hash: str) -> User:
        document = {
            "name": name,
            "email": email,
            "password_hash": password_hash,
            "created_at": datetime.now(UTC),
        }
        with pymongo.timeout(TIMEOUT_SECONDS):
            # Here rather than at startup, because the API may start before MongoDB. It changes
            # nothing when the index exists. Without it, two sign-ups at once could share an email.
            await self._users.create_index("email", unique=True)
            try:
                result = await self._users.insert_one(document)
            except DuplicateKeyError as error:
                raise EmailTakenError from error
        return User(id=str(result.inserted_id), name=name, email=email)
