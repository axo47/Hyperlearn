from fastapi import FastAPI

from app.config import Settings
from app.routes import health

API_PREFIX = "/api/v1"


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build the API; without `settings`, read them from the environment."""
    app = FastAPI(
        title="EasyLearn API",
        # Not served: visitors do not need the API's description, and the two pages would run
        # unpinned third-party JavaScript on this origin. Types are generated from
        # `create_app(settings).openapi()` instead, where placeholder settings are enough.
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
        # The redirect would go to whatever host the visitor's `Host` header names.
        redirect_slashes=False,
    )
    app.state.settings = settings or Settings()
    app.include_router(health.router, prefix=API_PREFIX)
    return app
