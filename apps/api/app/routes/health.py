from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Response, status
from pydantic import BaseModel

from app.deps import database_is_reachable

router = APIRouter()


class HealthResponse(BaseModel):
    status: Literal["ok", "database unavailable"]


@router.get(
    "/health",
    responses={
        status.HTTP_503_SERVICE_UNAVAILABLE: {
            "model": HealthResponse,
            "description": "The database does not answer",
        }
    },
)
async def health(
    response: Response, database_ok: Annotated[bool, Depends(database_is_reachable)]
) -> HealthResponse:
    if not database_ok:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return HealthResponse(status="database unavailable")
    return HealthResponse(status="ok")
