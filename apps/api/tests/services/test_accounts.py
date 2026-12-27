import asyncio

import pytest
from pydantic import SecretStr

from app.services.accounts import (
    Accounts,
    SignedIn,
    WrongCredentialsError,
)
from app.services.sessions import Sessions
from tests.fakes import FakeSessionStore, FakeUserStore

PASSWORD = SecretStr("fake-password")
NEW_PASSWORD = SecretStr("new-fake-password")
WRONG_PASSWORD = SecretStr("wrong-password")


@pytest.fixture
def users() -> FakeUserStore:
    return FakeUserStore()


@pytest.fixture
def accounts(users: FakeUserStore, session_store: FakeSessionStore) -> Accounts:
    return Accounts(users, Sessions(session_store))


@pytest.fixture
def ada(accounts: Accounts) -> SignedIn:
    return asyncio.run(accounts.register("Ada", "Ada@Example.com", PASSWORD))


def test_store_receives_a_hash_instead_of_the_password(users: FakeUserStore, ada: SignedIn) -> None:
    password_hash = users.credentials[ada.user.id].password_hash
    assert password_hash is not None
    assert password_hash.startswith("$argon2id$")


def test_email_is_stored_in_lowercase(ada: SignedIn) -> None:
    assert ada.user.email == "ada@example.com"


def test_right_password_signs_in(accounts: Accounts, ada: SignedIn) -> None:
    signed_in = asyncio.run(accounts.sign_in("ADA@example.com", PASSWORD))
    assert asyncio.run(accounts.signed_in_user(signed_in.token)) == ada.user


@pytest.mark.parametrize(
    ("email", "password"),
    [
        ("ada@example.com", WRONG_PASSWORD),
        ("unknown@example.com", PASSWORD),
        ("no-password@example.com", PASSWORD),
    ],
)
def test_refused_sign_in_does_not_say_why(
    email: str, password: SecretStr, users: FakeUserStore, accounts: Accounts, ada: SignedIn
) -> None:
    users.add_without_password("Grace", "no-password@example.com")
    with pytest.raises(WrongCredentialsError):
        asyncio.run(accounts.sign_in(email, password))
