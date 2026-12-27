from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel, EmailStr, StringConstraints

from app.deps import get_accounts
from app.routes.account_schemas import AccountResponse, NewPassword, Password
from app.routes.session_cookie import SessionToken, clear_session, set_session
from app.services.accounts import (
    NAME_MAX_LENGTH,
    Accounts,
    EmailTakenError,
    WrongCredentialsError,
)

router = APIRouter(
    prefix="/auth",
    responses={
        status.HTTP_403_FORBIDDEN: {"description": "Another website sent the request"},
        status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "The database does not answer"},
    },
)


class RegisterRequest(BaseModel):
    name: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=NAME_MAX_LENGTH)
    ]
    email: EmailStr
    password: NewPassword


class LoginRequest(BaseModel):
    email: EmailStr
    password: Password


@router.post(
    "/register",
    status_code=status.HTTP_201_CREATED,
    responses={status.HTTP_409_CONFLICT: {"description": "The email is already used"}},
)
async def register(
    form: RegisterRequest, response: Response, accounts: Annotated[Accounts, Depends(get_accounts)]
) -> AccountResponse:
    try:
        signed_in = await accounts.register(form.name, form.email, form.password)
    except EmailTakenError:
        raise HTTPException(status.HTTP_409_CONFLICT, "email_taken") from None
    set_session(response, signed_in.token)
    return AccountResponse.from_user(signed_in.user)


@router.post(
    "/login",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "The email or password is wrong"}},
)
async def login(
    form: LoginRequest, response: Response, accounts: Annotated[Accounts, Depends(get_accounts)]
) -> AccountResponse:
    try:
        signed_in = await accounts.sign_in(form.email, form.password)
    except WrongCredentialsError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "wrong_credentials") from None
    set_session(response, signed_in.token)
    return AccountResponse.from_user(signed_in.user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    token: SessionToken, response: Response, accounts: Annotated[Accounts, Depends(get_accounts)]
) -> None:
    if token is not None:
        await accounts.sign_out(token)
    clear_session(response)
