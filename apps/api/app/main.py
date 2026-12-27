from fastapi import FastAPI

from app.config import Settings
from app.routes import health

API_PREFIX = "/api/v1"

settings = Settings()

app = FastAPI(
    title="EasyLearn API",
    # Development only: visitors do not need the API's description, and `/docs` and `/redoc` run
    # unpinned third-party JavaScript on this origin. Without this URL, neither page is served.
    openapi_url="/openapi.json" if settings.fastapi_env == "development" else None,
    # The redirect would go to whatever host the visitor's `Host` header names.
    redirect_slashes=False,
)
app.include_router(health.router, prefix=API_PREFIX)
