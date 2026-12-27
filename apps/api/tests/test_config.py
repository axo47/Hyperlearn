from pathlib import Path

import pytest
from pydantic import ValidationError

from app.config import Settings


def test_missing_setting_is_refused() -> None:
    with pytest.raises(ValidationError) as caught:
        Settings()
    assert [error["loc"] for error in caught.value.errors()] == [("mongodb_uri",)]


@pytest.mark.parametrize("uri", ["", "localhost:27017"])
def test_unusable_uri_is_refused(uri: str, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("MONGODB_URI", uri)
    with pytest.raises(ValidationError, match="mongodb_uri"):
        Settings()


def test_secret_is_never_printed(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("MONGODB_URI", "mongodb://user:fake-password@localhost")
    settings = Settings()
    for text in (repr(settings), str(settings), settings.model_dump_json()):
        assert "fake-password" not in text


def test_error_does_not_show_the_value(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("MONGODB_URI", "postgres://user:fake-password@host")
    with pytest.raises(ValidationError) as caught:
        Settings()
    assert "fake-password" not in str(caught.value)


def test_env_file_is_read_and_environment_wins(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    env_file = tmp_path / ".env"
    env_file.write_text("MONGODB_URI=mongodb://from-file\n", encoding="utf-8")
    monkeypatch.setitem(Settings.model_config, "env_file", env_file)
    assert Settings().mongodb_uri.get_secret_value() == "mongodb://from-file"

    monkeypatch.setenv("MONGODB_URI", "mongodb://from-environment")
    assert Settings().mongodb_uri.get_secret_value() == "mongodb://from-environment"
