import logging
from typing import Any

import pymongo
from pymongo import AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import PyMongoError

from app.config import Settings

logger = logging.getLogger(__name__)

TIMEOUT_SECONDS = 3
# Created by docker/create-app-user.js, in the "admin" database.
USERNAME = "easylearn"
# The only database that this user can read and change.
DATABASE = "easylearn"

type MongoClient = AsyncMongoClient[dict[str, Any]]
type MongoDatabase = AsyncDatabase[dict[str, Any]]


def create_client(settings: Settings) -> MongoClient:
    return AsyncMongoClient(
        settings.mongodb_uri,
        username=USERNAME,
        password=settings.mongodb_password.get_secret_value(),
        # Otherwise a database named in the address would be searched for the user instead.
        authSource="admin",
        serverSelectionTimeoutMS=TIMEOUT_SECONDS * 1000,
    )


async def is_reachable(client: MongoClient) -> bool:
    """Say whether MongoDB answers and accepts our password. The reason for a failure is logged."""
    try:
        # The client's own timeout only covers finding the server, not one that stops answering.
        with pymongo.timeout(TIMEOUT_SECONDS):
            await client.admin.command("ping")
    except PyMongoError as error:
        logger.warning("The database is unavailable: %s", error)
        return False
    return True
