from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI

from app.browser_origin import refuse_other_websites
from app.config import Settings
from app.db.client import create_client, is_reachable
from app.errors import add_error_handlers
from app.routes import auth, health, me

API_PREFIX = "/api/v1"

settings = Settings()


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    async with create_client(settings) as client:
        app.state.mongo_client = client
        # Connects now rather than at the first request, so that a wrong password shows in the log
        # at once. The API starts even if this fails: MongoDB may only need more time.
        await is_reachable(client)
        yield


app = FastAPI(
    title="EasyLearn API",
    lifespan=lifespan,
    dependencies=[Depends(refuse_other_websites)],
    # Development only: visitors do not need the API's description, and `/docs` and `/redoc` run
    # unpinned third-party JavaScript on this origin. Without this URL, neither page is served.
    openapi_url="/openapi.json" if settings.fastapi_env == "development" else None,
    # The redirect would go to whatever host the visitor's `Host` header names.
    redirect_slashes=False,
    # In bytes. A request is read into memory before it is checked, so a huge one could stop the
    # API. A route that receives files can set its own `max_body_size`, which replaces this one.
    max_body_size=16 * 1024,
)
add_error_handlers(app)
app.include_router(health.router, prefix=API_PREFIX)
app.include_router(auth.router, prefix=API_PREFIX)
app.include_router(me.router, prefix=API_PREFIX)
