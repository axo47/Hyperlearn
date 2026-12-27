import re
from pathlib import Path

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Absolute, so that the file is found whatever folder the app is started from.
ENV_FILE = Path(__file__).resolve().parents[1] / ".env"


class Settings(BaseSettings):
    """Settings of the API, read from the environment, then from `.env`."""

    model_config = SettingsConfigDict(
        env_file=ENV_FILE,
        env_file_encoding="utf-8",
        extra="ignore",
        hide_input_in_errors=True,
    )

    mongodb_uri: str
    mongodb_password: SecretStr = Field(min_length=1)
    # `fastapi dev` sets it to "development". Any other value counts as production.
    fastapi_env: str = "production"

    @field_validator("mongodb_uri")
    @classmethod
    def _check_mongodb_uri(cls, uri: str) -> str:
        # Refusing "@" keeps the password in its own setting, the only one hidden when printed.
        if not re.fullmatch(r"mongodb(\+srv)?://[^\s@]+", uri):
            # The value may hold a password, so the message must not repeat it.
            raise ValueError("expected mongodb://host or mongodb+srv://host, without a password")
        return uri
