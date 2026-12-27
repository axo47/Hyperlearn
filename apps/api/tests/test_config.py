from pathlib import Path

import pytest
from dotenv import dotenv_values
from pydantic import ValidationError

from app.config import Settings

API_FOLDER = Path(__file__).resolve().parents[1]


def test_missing_uri_is_refused() -> None:
    with pytest.raises(ValidationError) as caught:
        Settings()
    assert [error["loc"] for error in caught.value.errors()] == [("mongodb_uri",)]


@pytest.mark.parametrize(
    "uri",
    [
        "",
        "   ",
        "localhost:27017",
        "https://example.com",
        "mongodb://",
        "mongodb+srv://  ",
        "mongodb://localhost\n",
        "mongodb://localhost\r",
        "mongodb://host with spaces",
        " mongodb://localhost",
    ],
)
def test_unusable_uri_is_refused(uri: str, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("MONGODB_URI", uri)
    with pytest.raises(ValidationError) as caught:
        Settings()
    assert [error["loc"] for error in caught.value.errors()] == [("mongodb_uri",)]


@pytest.mark.parametrize("uri", ["mongodb://localhost:27017", "mongodb+srv://cluster.example.com"])
def test_uri_is_accepted(uri: str, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("MONGODB_URI", uri)
    assert Settings().mongodb_uri.get_secret_value() == uri


def test_secret_is_never_printed(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("MONGODB_URI", "mongodb://user:fake-password@localhost")
    settings = Settings()
    for text in (repr(settings), str(settings), settings.model_dump_json()):
        assert "fake-password" not in text


def test_error_does_not_show_the_value(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("MONGODB_URI", "postgres://user:fake-password@host")
    with pytest.raises(ValidationError) as caught:
        Settings()
    assert "mongodb_uri" in str(caught.value)
    assert "fake-password" not in str(caught.value)


def test_env_file_is_read_and_environment_wins(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    env_file = tmp_path / ".env"
    env_file.write_text("UNRELATED=1\nMONGODB_URI=mongodb://from-file\n", encoding="utf-8")
    monkeypatch.setitem(Settings.model_config, "env_file", env_file)
    assert Settings().mongodb_uri.get_secret_value() == "mongodb://from-file"

    monkeypatch.setenv("MONGODB_URI", "mongodb://from-environment")
    assert Settings().mongodb_uri.get_secret_value() == "mongodb://from-environment"


def test_env_file_does_not_depend_on_the_working_directory(configured_env_file: object) -> None:
    assert API_FOLDER.is_absolute()
    assert configured_env_file == API_FOLDER / ".env"


def test_env_example_lists_every_required_setting_without_values() -> None:
    listed = dotenv_values(API_FOLDER / ".env.example")
    required = [name for name, field in Settings.model_fields.items() if field.is_required()]
    assert {name.lower(): value for name, value in listed.items()} == dict.fromkeys(required, "")
