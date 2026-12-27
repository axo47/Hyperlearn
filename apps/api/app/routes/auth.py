from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import AfterValidator, BaseModel, EmailStr, Field, SecretStr, StringConstraints

from app.deps import get_accounts
from app.services.accounts import Accounts, EmailTakenError
from app.services.passwords import normalize_password

router = APIRouter(prefix="/auth")


class RegisterRequest(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    email: EmailStr
    # Normalized first, so that the length counts the characters that are hashed.
    password: Annotated[
        SecretStr, AfterValidator(normalize_password), Field(min_length=12, max_length=128)
    ]


class RegisterResponse(BaseModel):
    name: str
    email: str


@router.post(
    "/register",
    status_code=status.HTTP_201_CREATED,
    responses={
        status.HTTP_409_CONFLICT: {"description": "The email is already used"},
        status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "The database does not answer"},
    },
)
async def register(
    form: RegisterRequest, accounts: Annotated[Accounts, Depends(get_accounts)]
) -> RegisterResponse:
    try:
        user = await accounts.register(form.name, form.email, form.password)
    except EmailTakenError:
        raise HTTPException(status.HTTP_409_CONFLICT, "email_taken") from None
    return RegisterResponse(name=user.name, email=user.email)
