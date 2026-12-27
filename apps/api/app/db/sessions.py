from datetime import UTC, datetime

import pymongo
from bson import ObjectId

from app.db.client import TIMEOUT_SECONDS, MongoDatabase
from app.services.sessions import Session


class MongoSessionStore:
    """The `sessions` collection. The `_id` of a session is the hash of its token."""

    def __init__(self, database: MongoDatabase) -> None:
        self._sessions = database["sessions"]

    async def add(self, token_hash: str, session: Session, expires_at: datetime) -> None:
        document = {
            "_id": token_hash,
            "user_id": ObjectId(session.user_id),
            "password_stamp": session.password_stamp,
            "created_at": datetime.now(UTC),
            "expires_at": expires_at,
        }
        with pymongo.timeout(TIMEOUT_SECONDS):
            # Here for the same reason as in `MongoUserStore.add`. With the first one, MongoDB
            # deletes expired sessions by itself.
            await self._sessions.create_index("expires_at", expireAfterSeconds=0)
            await self._sessions.create_index("user_id")
            await self._sessions.insert_one(document)

    async def find(self, token_hash: str) -> Session | None:
        # MongoDB can delete an expired session a minute late.
        not_expired = {"$gt": datetime.now(UTC)}
        with pymongo.timeout(TIMEOUT_SECONDS):
            document = await self._sessions.find_one({"_id": token_hash, "expires_at": not_expired})
        if document is None:
            return None
        return Session(str(document["user_id"]), document["password_stamp"])

    async def delete(self, token_hash: str) -> None:
        with pymongo.timeout(TIMEOUT_SECONDS):
            await self._sessions.delete_one({"_id": token_hash})

    async def delete_all(self, user_id: str) -> None:
        with pymongo.timeout(TIMEOUT_SECONDS):
            await self._sessions.delete_many({"user_id": ObjectId(user_id)})
