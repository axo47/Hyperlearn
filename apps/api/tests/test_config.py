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
