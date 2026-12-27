import logging

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pymongo.errors import PyMongoError

logger = logging.getLogger(__name__)


def add_error_handlers(app: FastAPI) -> None:
    """Answer errors without revealing what was sent or how the API works inside."""

    @app.exception_handler(RequestValidationError)
    async def refuse_invalid_request(
        request: Request, error: RequestValidationError
    ) -> JSONResponse:
        # FastAPI's own answer also repeats the refused value, which can be a password.
        details = [
            {key: detail[key] for key in ("type", "loc", "msg")} for detail in error.errors()
        ]
        return JSONResponse({"detail": details}, status.HTTP_422_UNPROCESSABLE_CONTENT)

    @app.exception_handler(PyMongoError)
    async def report_unavailable_database(request: Request, error: PyMongoError) -> JSONResponse:
        # The kind of error tells an outage from a mistake in our code, which is answered the same.
        logger.warning("The database failed with %s: %s", type(error).__name__, error)
        return JSONResponse({"detail": "database_unavailable"}, status.HTTP_503_SERVICE_UNAVAILABLE)
