import asyncio

from app.services.sessions import Sessions
from tests.fakes import FakeSessionStore


def test_token_works_until_the_end_of_the_session_and_is_never_stored() -> None:
    store = FakeSessionStore()
    sessions = Sessions(store)

    token = asyncio.run(sessions.start("1", "a password hash"))
    assert token not in str(store.sessions)
    assert "a password hash" not in str(store.sessions)
    session = asyncio.run(sessions.find(token))
    assert session is not None
    assert session.user_id == "1"

    asyncio.run(sessions.end(token))
    assert asyncio.run(sessions.find(token)) is None
