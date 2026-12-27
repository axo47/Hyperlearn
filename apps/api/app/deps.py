from fastapi import Request

from app.db.client import is_reachable


async def database_is_reachable(request: Request) -> bool:
    return await is_reachable(request.app.state.mongo_client)
