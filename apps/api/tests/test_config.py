from pathlib import Path

import pytest
from pydantic import ValidationError

from app.config import Settings


def test_missing_settings_are_refused() -> None:
    with pytest.raises(ValidationError) as caught:
        Settings()
    missing = [error["loc"] for error in caught.value.errors()]
    assert missing == [("mongodb_uri",), ("mongodb_password",)]


def test_empty_password_is_refused(valid_settings: None, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("MONGODB_PASSWORD", "")
    with pytest.raises(ValidationError, match="mongodb_password"):
        Settings()


@pytest.mark.parametrize("uri", ["localhost:27017", "mongodb://user:fake-password@localhost"])
def test_unusable_uri_is_refused_without_showing_it(
    uri: str, valid_settings: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("MONGODB_URI", uri)
    with pytest.raises(ValidationError, match="mongodb_uri") as caught:
        Settings()
    assert uri not in str(caught.value)
    assert "fake-password" not in str(caught.value)


def test_password_is_never_printed(valid_settings: None) -> None:
    settings = Settings()
    for text in (repr(settings), str(settings), settings.model_dump_json()):
        assert "fake-password" not in text


def test_env_file_is_read_and_environment_wins(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    env_file = tmp_path / ".env"
    env_file.write_text(
        "MONGODB_URI=mongodb://from-file\nMONGODB_PASSWORD=fake-password\n", encoding="utf-8"
    )
    monkeypatch.setitem(Settings.model_config, "env_file", env_file)
    assert Settings().mongodb_uri == "mongodb://from-file"

    monkeypatch.setenv("MONGODB_URI", "mongodb://from-environment")
    assert Settings().mongodb_uri == "mongodb://from-environment"


@pytest.mark.parametrize(
    ("name", "value", "message"),
    [
        ("GOOGLE_CLIENT_ID", "fake-client-id", "GOOGLE_CLIENT_SECRET"),
        ("GOOGLE_CLIENT_SECRET", "fake-client-secret", "GOOGLE_CLIENT_ID"),
        ("PUBLIC_URL", "https://example.com/", "public_url"),
    ],
)
def test_unusable_google_settings_are_refused_without_showing_them(
    name: str, value: str, message: str, valid_settings: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv(name, value)
    with pytest.raises(ValidationError, match=message) as caught:
        Settings()
    assert value not in str(caught.value)


def test_empty_google_settings_are_not_set(
    valid_settings: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    for name in ("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "PUBLIC_URL"):
        monkeypatch.setenv(name, "")
    settings = Settings()
    assert settings.google_client_id is None
    assert settings.google_client_secret is None
    assert settings.public_url == "http://localhost:5174"
