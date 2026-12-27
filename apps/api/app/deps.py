from typing import Annotated

from fastapi import Depends, HTTPException, Request, status

from app.db.client import DATABASE, is_reachable
from app.db.sessions import MongoSessionStore
from app.db.users import MongoUserStore
from app.google import Google
from app.routes.session_cookie import SessionToken
from app.services.accounts import Accounts, User
from app.services.sessions import Sessions


async def database_is_reachable(request: Request) -> bool:
    return await is_reachable(request.app.state.mongo_client)


async def get_accounts(request: Request) -> Accounts:
    database = request.app.state.mongo_client[DATABASE]
    return Accounts(MongoUserStore(database), Sessions(MongoSessionStore(database)))


async def get_google(request: Request) -> Google | None:
    """Return `None` when Google is not set up."""
    google: Google | None = request.app.state.google
    return google


def not_signed_in() -> HTTPException:
    return HTTPException(status.HTTP_401_UNAUTHORIZED, "not_signed_in")


async def get_current_user(
    token: SessionToken, accounts: Annotated[Accounts, Depends(get_accounts)]
) -> User:
    user = None if token is None else await accounts.signed_in_user(token)
    if user is None:
        raise not_signed_in()
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
