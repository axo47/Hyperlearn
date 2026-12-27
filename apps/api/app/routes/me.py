from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel

from app.deps import CurrentUser, get_accounts, not_signed_in
from app.routes.account_schemas import AccountResponse, NewPassword, Password
from app.routes.session_cookie import clear_session, set_session
from app.services.accounts import (
    AccountDeletedError,
    Accounts,
    NoPasswordError,
    WrongPasswordError,
)

router = APIRouter(
    prefix="/me",
    responses={
        status.HTTP_401_UNAUTHORIZED: {"description": "Nobody is signed in"},
        status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "The database does not answer"},
    },
)


class ChangePasswordRequest(BaseModel):
    current_password: Password
    new_password: NewPassword


class DeleteAccountRequest(BaseModel):
    # Required even when it is `null`, so that forgetting it is not taken for having none.
    password: Password | None


@router.get("")
async def read_account(user: CurrentUser) -> AccountResponse:
    return AccountResponse.from_user(user)


@router.put(
    "/password",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={
        status.HTTP_403_FORBIDDEN: {
            "description": "The current password is wrong, or another website sent the request"
        },
        status.HTTP_409_CONFLICT: {"description": "The account has no password"},
    },
)
async def change_password(
    form: ChangePasswordRequest,
    user: CurrentUser,
    response: Response,
    accounts: Annotated[Accounts, Depends(get_accounts)],
) -> None:
    try:
        token = await accounts.change_password(user.id, form.current_password, form.new_password)
    except AccountDeletedError:
        raise not_signed_in() from None
    except NoPasswordError:
        raise HTTPException(status.HTTP_409_CONFLICT, "no_password") from None
    except WrongPasswordError:
        # Not a 401, which tells the web app to show the sign-in screen.
        raise HTTPException(status.HTTP_403_FORBIDDEN, "wrong_password") from None
    set_session(response, token)


# Not a `DELETE`, because some proxies drop its body.
@router.post(
    "/delete",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={
        status.HTTP_403_FORBIDDEN: {
            "description": "The password is wrong, or another website sent the request"
        }
    },
)
async def delete_account(
    form: DeleteAccountRequest,
    user: CurrentUser,
    response: Response,
    accounts: Annotated[Accounts, Depends(get_accounts)],
) -> None:
    try:
        await accounts.delete(user.id, form.password)
    except AccountDeletedError:
        raise not_signed_in() from None
    except WrongPasswordError:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "wrong_password") from None
    clear_session(response)
