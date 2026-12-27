import secrets
import unicodedata

from anyio import CapacityLimiter, to_thread
from pwdlib import PasswordHash
from pwdlib.hashers.argon2 import Argon2Hasher
from pydantic import SecretStr

# Argon2id with OWASP's minimum: 19 MiB per hash. The library's default takes 64 MiB, too much for
# the memory limit in docker-compose.yml.
_hasher = PasswordHash((Argon2Hasher(time_cost=2, memory_cost=19456, parallelism=1),))
# Many sign-ups at once wait their turn instead of using up the memory.
_limiter = CapacityLimiter(4)
# Nobody's password: it only gives `verify_password` something to work on.
_unused_hash = _hasher.hash(secrets.token_urlsafe())


def normalize_password(password: SecretStr) -> SecretStr:
    """Give a password the same form on every system, which may encode an accent in other ways."""
    text = unicodedata.normalize("NFKC", password.get_secret_value())
    try:
        text.encode()
    except UnicodeEncodeError:
        # JSON can hold half of an emoji. Pydantic refuses it in a `str`, but not in a `SecretStr`.
        raise ValueError("the password contains an incomplete character") from None
    return SecretStr(text)


async def hash_password(password: SecretStr) -> str:
    text = normalize_password(password).get_secret_value()
    # In a thread, so that the server keeps answering meanwhile.
    return await to_thread.run_sync(_hasher.hash, text, limiter=_limiter)


async def verify_password(password: SecretStr, password_hash: str | None) -> bool:
    """Without a hash, say no after the same work, so that the time taken reveals nothing."""
    text = normalize_password(password).get_secret_value()
    checked_hash = _unused_hash if password_hash is None else password_hash
    is_right = await to_thread.run_sync(_hasher.verify, text, checked_hash, limiter=_limiter)
    return is_right and password_hash is not None
