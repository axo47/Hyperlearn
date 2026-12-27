from collections.abc import Mapping
from datetime import UTC, datetime
from typing import Any

import pymongo
from bson import ObjectId
from pymongo.errors import DuplicateKeyError

from app.db.client import TIMEOUT_SECONDS, MongoDatabase
from app.services.accounts import Credentials, EmailTakenError, User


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
        return User(id=str(result.inserted_id), name=name, email=email, has_password=True)

    async def find_credentials(self, email: str) -> Credentials | None:
        return await self._find_one({"email": email})

    async def find_credentials_by_id(self, user_id: str) -> Credentials | None:
        return await self._find_one({"_id": ObjectId(user_id)})

    async def replace_password_hash(self, user_id: str, old: str, new: str) -> bool:
        with pymongo.timeout(TIMEOUT_SECONDS):
            result = await self._users.update_one(
                {"_id": ObjectId(user_id), "password_hash": old}, {"$set": {"password_hash": new}}
            )
        return result.matched_count == 1

    async def delete(self, user_id: str) -> None:
        with pymongo.timeout(TIMEOUT_SECONDS):
            await self._users.delete_one({"_id": ObjectId(user_id)})

    async def _find_one(self, query: Mapping[str, Any]) -> Credentials | None:
        with pymongo.timeout(TIMEOUT_SECONDS):
            document = await self._users.find_one(query)
        if document is None:
            return None
        password_hash = document.get("password_hash")
        user = User(
            id=str(document["_id"]),
            name=document["name"],
            email=document["email"],
            has_password=password_hash is not None,
        )
        return Credentials(user, password_hash)
