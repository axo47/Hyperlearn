from typing import Annotated

from fastapi import Body, FastAPI
from fastapi.testclient import TestClient
from pydantic import SecretStr
from pymongo.errors import ExecutionTimeout

from app.errors import add_error_handlers


def test_refused_value_is_not_repeated() -> None:
    app = FastAPI()
    add_error_handlers(app)

    @app.post("/")
    async def route(password: Annotated[SecretStr, Body(embed=True, min_length=12)]) -> None: ...

    response = TestClient(app).post("/", json={"password": "too-short"})
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", "password"]
    assert "too-short" not in response.text


def test_database_that_is_too_slow_is_unavailable() -> None:
    app = FastAPI()
    add_error_handlers(app)

    @app.get("/")
    async def route() -> None:
        raise ExecutionTimeout("operation exceeded time limit")

    response = TestClient(app).get("/")
    assert response.status_code == 503
    assert response.json() == {"detail": "database_unavailable"}
