import re
from pathlib import Path
from typing import Self

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Absolute, so that the file is found whatever folder the app is started from.
ENV_FILE = Path(__file__).resolve().parents[1] / ".env"


class Settings(BaseSettings):
    """Settings of the API, read from the environment, then from `.env`."""

    model_config = SettingsConfigDict(
        env_file=ENV_FILE,
        env_file_encoding="utf-8",
        # `.env.example` and Docker Compose pass the settings that nobody filled in as empty text.
        env_ignore_empty=True,
        extra="ignore",
        hide_input_in_errors=True,
    )

    mongodb_uri: str
    mongodb_password: SecretStr = Field(min_length=1)
    # `fastapi dev` sets it to "development". Any other value counts as production.
    fastapi_env: str = "production"
    # Both, or neither: then nobody can sign in with Google, and everything else works.
    google_client_id: str | None = None
    google_client_secret: SecretStr | None = None
    # Where students open the web app. Google sends them back there.
    public_url: str = "http://localhost:5174"

    @field_validator("mongodb_uri")
    @classmethod
    def _check_mongodb_uri(cls, uri: str) -> str:
        # Refusing "@" keeps the password in its own setting, the only one hidden when printed.
        if not re.fullmatch(r"mongodb(\+srv)?://[^\s@]+", uri):
            # The value may hold a password, so the message must not repeat it.
            raise ValueError("expected mongodb://host or mongodb+srv://host, without a password")
        return uri

    @field_validator("public_url")
    @classmethod
    def _check_public_url(cls, url: str) -> str:
        # Google compares the whole address, so a "/" at the end would already be a mistake.
        if not re.fullmatch(r"https?://[A-Za-z0-9.-]+(:[0-9]+)?", url):
            raise ValueError("expected http://host or https://host, with nothing after the port")
        return url

    @model_validator(mode="after")
    def _check_google(self) -> Self:
        if (self.google_client_id is None) != (self.google_client_secret is None):
            raise ValueError("set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or neither")
        return self
