"""What the routes of an account receive and answer in the same way."""

from typing import Annotated, Self

from pydantic import AfterValidator, BaseModel, Field, SecretStr

from app.services.accounts import User
from app.services.passwords import normalize_password

# A password to check: a short one is wrong, not invalid. Normalized first, so that the length
# counts the characters that are hashed.
Password = Annotated[SecretStr, AfterValidator(normalize_password), Field(max_length=128)]
NewPassword = Annotated[Password, Field(min_length=12)]


class AccountResponse(BaseModel):
    name: str
    email: str
    has_password: bool

    @classmethod
    def from_user(cls, user: User) -> Self:
        return cls(name=user.name, email=user.email, has_password=user.has_password)
