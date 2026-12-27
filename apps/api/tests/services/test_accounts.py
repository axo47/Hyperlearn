import asyncio

from pydantic import SecretStr

from app.services.accounts import Accounts, User


class FakeUserStore:
    """Keep what it receives."""

    async def add(self, name: str, email: str, password_hash: str) -> User:
        self.email = email
        self.password_hash = password_hash
        return User(id="1", name=name, email=email)


def test_store_receives_a_hash_instead_of_the_password() -> None:
    users = FakeUserStore()
    asyncio.run(Accounts(users).register("Ada", "ada@example.com", SecretStr("fake-password")))
    assert users.password_hash.startswith("$argon2id$")


def test_email_is_stored_in_lowercase() -> None:
    users = FakeUserStore()
    asyncio.run(Accounts(users).register("Ada", "Ada@Example.com", SecretStr("fake-password")))
    assert users.email == "ada@example.com"
