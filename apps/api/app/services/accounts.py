from dataclasses import dataclass
from typing import Protocol

from pydantic import SecretStr

from app.services.passwords import hash_password, verify_password
from app.services.sessions import Sessions, stamp_password


@dataclass(frozen=True)
class User:
    id: str
    name: str
    email: str
    has_password: bool


@dataclass(frozen=True)
class Credentials:
    user: User
    # `None` for an account without a password.
    password_hash: str | None


@dataclass(frozen=True)
class SignedIn:
    user: User
    token: str


class EmailTakenError(Exception):
    """Another account already uses this email."""


class WrongCredentialsError(Exception):
    """No account has this email and this password. Nothing says which one is wrong."""


class WrongPasswordError(Exception):
    """This is not the password of the signed-in student."""


class NoPasswordError(Exception):
    """The account has no password to change."""


class AccountDeletedError(Exception):
    """The account was deleted while this request was on its way."""


class UserStore(Protocol):
    async def add(self, name: str, email: str, password_hash: str) -> User:
        """Raise `EmailTakenError` if the email is already used."""
        ...

    async def find_credentials(self, email: str) -> Credentials | None: ...

    async def find_credentials_by_id(self, user_id: str) -> Credentials | None: ...

    async def replace_password_hash(self, user_id: str, old: str, new: str) -> bool:
        """Change nothing and return `False` if the hash is no longer `old`."""
        ...

    async def delete(self, user_id: str) -> None: ...


class Accounts:
    """The rules of an account."""

    def __init__(self, users: UserStore, sessions: Sessions) -> None:
        self._users = users
        self._sessions = sessions

    async def register(self, name: str, email: str, password: SecretStr) -> SignedIn:
        password_hash = await hash_password(password)
        user = await self._users.add(name, _normalize_email(email), password_hash)
        return await self._start_session(Credentials(user, password_hash))

    async def sign_in(self, email: str, password: SecretStr) -> SignedIn:
        credentials = await self._users.find_credentials(_normalize_email(email))
        # Also done without an account, or the faster answer would tell which emails have one.
        password_hash = None if credentials is None else credentials.password_hash
        is_right = await verify_password(password, password_hash)
        if credentials is None or not is_right:
            raise WrongCredentialsError
        return await self._start_session(credentials)

    async def signed_in_user(self, token: str) -> User | None:
        session = await self._sessions.find(token)
        if session is None:
            return None
        credentials = await self._users.find_credentials_by_id(session.user_id)
        if credentials is None:
            return None
        # Otherwise the password changed since the session was opened. Deleting the sessions is not
        # enough: it can fail, or a sign-in under way can add one just after.
        is_current = session.password_stamp == stamp_password(credentials.password_hash)
        return credentials.user if is_current else None

    async def sign_out(self, token: str) -> None:
        await self._sessions.end(token)

    async def change_password(self, user_id: str, current: SecretStr, new: SecretStr) -> str:
        """Sign out every device, then return a new token for the current one."""
        credentials = await self._find_credentials(user_id)
        if credentials.password_hash is None:
            raise NoPasswordError
        if not await verify_password(current, credentials.password_hash):
            raise WrongPasswordError
        new_hash = await hash_password(new)
        # Fails if another change came first: `current` is then no longer the password.
        if not await self._users.replace_password_hash(
            user_id, credentials.password_hash, new_hash
        ):
            raise WrongPasswordError
        # Only cleanup: these sessions stopped working with the old password.
        await self._sessions.end_all(user_id)
        return await self._sessions.start(user_id, new_hash)

    async def delete(self, user_id: str, password: SecretStr | None) -> None:
        """Delete the student's data. An account without a password needs none."""
        password_hash = (await self._find_credentials(user_id)).password_hash
        if password_hash is not None and (
            password is None or not await verify_password(password, password_hash)
        ):
            raise WrongPasswordError
        # The user comes last: after a failure halfway, the student can sign in and try again.
        # Every new collection that holds student data must be emptied here too.
        await self._sessions.end_all(user_id)
        await self._users.delete(user_id)

    async def _find_credentials(self, user_id: str) -> Credentials:
        credentials = await self._users.find_credentials_by_id(user_id)
        if credentials is None:
            raise AccountDeletedError
        return credentials

    async def _start_session(self, checked: Credentials) -> SignedIn:
        token = await self._sessions.start(checked.user.id, checked.password_hash)
        return SignedIn(checked.user, token)


def _normalize_email(email: str) -> str:
    # Lowercase, so that the same address in capitals is the same account.
    return email.lower()
