from fastapi import Request

from app.db.client import DATABASE, is_reachable
from app.db.users import MongoUserStore
from app.services.accounts import Accounts


async def database_is_reachable(request: Request) -> bool:
    return await is_reachable(request.app.state.mongo_client)


async def get_accounts(request: Request) -> Accounts:
    return Accounts(MongoUserStore(request.app.state.mongo_client[DATABASE]))
