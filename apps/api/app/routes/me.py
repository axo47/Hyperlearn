from fastapi import APIRouter, status

from app.deps import CurrentUser
from app.routes.account_schemas import AccountResponse

router = APIRouter(
    prefix="/me",
    responses={
        status.HTTP_401_UNAUTHORIZED: {"description": "Nobody is signed in"},
        status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "The database does not answer"},
    },
)


@router.get("")
async def read_account(user: CurrentUser) -> AccountResponse:
    return AccountResponse.from_user(user)
