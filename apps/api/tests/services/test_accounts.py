import asyncio
from unittest.mock import AsyncMock

import pytest
from pydantic import SecretStr

from app.services.accounts import (
    Accounts,
    Credentials,
    EmailTakenError,
    GoogleProfile,
    NoPasswordError,
    SignedIn,
    User,
    WrongCredentialsError,
    WrongPasswordError,
)
from app.services.sessions import Sessions
from tests.fakes import FakeSessionStore, FakeUserStore

PASSWORD = SecretStr("fake-password")
NEW_PASSWORD = SecretStr("new-fake-password")
WRONG_PASSWORD = SecretStr("wrong-password")
GRACE = GoogleProfile("fake-google-id", "Grace@Example.com", "Grace")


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
        ("grace@example.com", PASSWORD),
    ],
)
def test_refused_sign_in_does_not_say_why(
    email: str, password: SecretStr, accounts: Accounts, ada: SignedIn
) -> None:
    asyncio.run(accounts.sign_in_with_google(GRACE))
    with pytest.raises(WrongCredentialsError):
        asyncio.run(accounts.sign_in(email, password))


def test_new_password_signs_out_every_device(accounts: Accounts, ada: SignedIn) -> None:
    token = asyncio.run(accounts.change_password(ada.user.id, PASSWORD, NEW_PASSWORD))
    assert asyncio.run(accounts.signed_in_user(ada.token)) is None
    assert asyncio.run(accounts.signed_in_user(token)) == ada.user
    with pytest.raises(WrongCredentialsError):
        asyncio.run(accounts.sign_in(ada.user.email, PASSWORD))
    asyncio.run(accounts.sign_in(ada.user.email, NEW_PASSWORD))


def test_sign_in_overtaken_by_a_password_change_is_worth_nothing(
    users: FakeUserStore, accounts: Accounts, ada: SignedIn, monkeypatch: pytest.MonkeyPatch
) -> None:
    find = users.find_credentials

    async def find_then_change(email: str) -> Credentials | None:
        credentials = await find(email)
        await accounts.change_password(ada.user.id, PASSWORD, NEW_PASSWORD)
        return credentials

    monkeypatch.setattr(users, "find_credentials", find_then_change)
    late = asyncio.run(accounts.sign_in(ada.user.email, PASSWORD))
    assert asyncio.run(accounts.signed_in_user(late.token)) is None


def test_password_change_that_fails_halfway_still_signs_out_every_device(
    session_store: FakeSessionStore,
    accounts: Accounts,
    ada: SignedIn,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(session_store, "delete_all", AsyncMock(side_effect=ConnectionError))
    with pytest.raises(ConnectionError):
        asyncio.run(accounts.change_password(ada.user.id, PASSWORD, NEW_PASSWORD))
    assert asyncio.run(accounts.signed_in_user(ada.token)) is None


def test_password_change_overtaken_by_another_is_refused(
    users: FakeUserStore, accounts: Accounts, ada: SignedIn, monkeypatch: pytest.MonkeyPatch
) -> None:
    find = users.find_credentials_by_id

    async def find_then_change(user_id: str) -> Credentials | None:
        credentials = await find(user_id)
        monkeypatch.setattr(users, "find_credentials_by_id", find)
        await accounts.change_password(user_id, PASSWORD, NEW_PASSWORD)
        return credentials

    monkeypatch.setattr(users, "find_credentials_by_id", find_then_change)
    with pytest.raises(WrongPasswordError):
        asyncio.run(accounts.change_password(ada.user.id, PASSWORD, SecretStr("too-late-password")))
    asyncio.run(accounts.sign_in(ada.user.email, NEW_PASSWORD))


def test_wrong_current_password_changes_nothing(accounts: Accounts, ada: SignedIn) -> None:
    with pytest.raises(WrongPasswordError):
        asyncio.run(accounts.change_password(ada.user.id, WRONG_PASSWORD, NEW_PASSWORD))
    assert asyncio.run(accounts.signed_in_user(ada.token)) == ada.user
    asyncio.run(accounts.sign_in(ada.user.email, PASSWORD))


def test_deletion_only_removes_this_student(
    users: FakeUserStore, session_store: FakeSessionStore, accounts: Accounts, ada: SignedIn
) -> None:
    grace = asyncio.run(accounts.register("Grace", "grace@example.com", PASSWORD))
    asyncio.run(accounts.delete(ada.user.id, PASSWORD))
    assert list(users.credentials) == [grace.user.id]
    assert len(session_store.sessions) == 1
    assert asyncio.run(accounts.signed_in_user(grace.token)) == grace.user


@pytest.mark.parametrize("password", [WRONG_PASSWORD, None])
def test_deletion_needs_the_password(
    password: SecretStr | None, accounts: Accounts, ada: SignedIn
) -> None:
    with pytest.raises(WrongPasswordError):
        asyncio.run(accounts.delete(ada.user.id, password))
    assert asyncio.run(accounts.signed_in_user(ada.token)) == ada.user


def test_account_without_a_password(users: FakeUserStore, accounts: Accounts) -> None:
    user = asyncio.run(accounts.sign_in_with_google(GRACE)).user
    with pytest.raises(NoPasswordError):
        asyncio.run(accounts.change_password(user.id, PASSWORD, NEW_PASSWORD))
    asyncio.run(accounts.delete(user.id, None))
    assert users.credentials == {}


def test_google_account_is_found_again_after_its_email_changed(accounts: Accounts) -> None:
    first = asyncio.run(accounts.sign_in_with_google(GRACE))
    assert first.user == User(first.user.id, "Grace", "grace@example.com", has_password=False)

    changed = GoogleProfile(GRACE.id, "new@example.com", "Grace H.")
    second = asyncio.run(accounts.sign_in_with_google(changed))
    assert asyncio.run(accounts.signed_in_user(second.token)) == first.user


def test_google_never_opens_the_account_of_someone_else(
    session_store: FakeSessionStore, accounts: Accounts, ada: SignedIn
) -> None:
    before = dict(session_store.sessions)
    with pytest.raises(EmailTakenError):
        profile = GoogleProfile("fake-google-id", "ADA@example.com", "Ada")
        asyncio.run(accounts.sign_in_with_google(profile))
    assert session_store.sessions == before


def test_two_first_visits_at_once_give_one_account(
    users: FakeUserStore, accounts: Accounts, monkeypatch: pytest.MonkeyPatch
) -> None:
    find = users.find_by_google_id

    async def find_then_be_overtaken(google_id: str) -> User | None:
        user = await find(google_id)
        monkeypatch.setattr(users, "find_by_google_id", find)
        await accounts.sign_in_with_google(GRACE)
        return user

    monkeypatch.setattr(users, "find_by_google_id", find_then_be_overtaken)
    late = asyncio.run(accounts.sign_in_with_google(GRACE))
    assert list(users.credentials) == [late.user.id]
    assert asyncio.run(accounts.signed_in_user(late.token)) == late.user
