import asyncio
import unicodedata

from pydantic import SecretStr

from app.services.passwords import hash_password, verify_password


def test_only_the_right_password_is_accepted() -> None:
    password_hash = asyncio.run(hash_password(SecretStr("fake-password")))
    # OWASP's minimum. The library's own default needs three times as much memory.
    assert password_hash.startswith("$argon2id$v=19$m=19456,t=2,p=1$")
    assert asyncio.run(verify_password(SecretStr("fake-password"), password_hash)) is True
    assert asyncio.run(verify_password(SecretStr("wrong-password"), password_hash)) is False


def test_accents_can_be_encoded_in_either_way() -> None:
    accented = "mot de passe oublié"
    composed = SecretStr(unicodedata.normalize("NFC", accented))
    decomposed = SecretStr(unicodedata.normalize("NFD", accented))
    password_hash = asyncio.run(hash_password(composed))
    assert asyncio.run(verify_password(decomposed, password_hash)) is True
