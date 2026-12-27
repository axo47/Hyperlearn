from dataclasses import dataclass
from typing import Protocol

from pydantic import SecretStr

from app.services.passwords import hash_password


@dataclass(frozen=True)
class User:
    id: str
    name: str
    email: str


class EmailTakenError(Exception):
    """Another account already uses this email."""


class UserStore(Protocol):
    async def add(self, name: str, email: str, password_hash: str) -> User:
        """Raise `EmailTakenError` if the email is already used."""
        ...


class Accounts:
    """The rules of an account."""

    def __init__(self, users: UserStore) -> None:
        self._users = users

    async def register(self, name: str, email: str, password: SecretStr) -> User:
        password_hash = await hash_password(password)
        # Lowercase, so that the same address in capitals is not a second account.
        return await self._users.add(name, email.lower(), password_hash)
