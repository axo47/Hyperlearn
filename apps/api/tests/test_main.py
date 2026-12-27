import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.config import Settings
from app.main import create_app


def test_app_refuses_to_start_without_its_secret() -> None:
    with pytest.raises(ValidationError, match="mongodb_uri"):
        create_app()


def test_app_keeps_the_settings_it_is_given(settings: Settings) -> None:
    assert create_app(settings).state.settings is settings


@pytest.mark.parametrize("path", ["/docs", "/redoc", "/openapi.json"])
def test_api_description_is_not_served(path: str, settings: Settings) -> None:
    assert TestClient(create_app(settings)).get(path).status_code == 404


def test_api_description_can_still_be_generated(settings: Settings) -> None:
    assert "/api/v1/health" in create_app(settings).openapi()["paths"]


def test_trailing_slash_does_not_redirect(settings: Settings) -> None:
    client = TestClient(create_app(settings), follow_redirects=False)
    assert client.get("/api/v1/health/").status_code == 404
