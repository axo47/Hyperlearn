FROM ghcr.io/astral-sh/uv:0.13.17@sha256:8378047194bd6f361220fb1a9af9cebb3f348ae967f2c7d5997d47fc3dd64fe9 AS uv

FROM python:3.12.16-slim-trixie@sha256:df5f432ededef71dda688441d1e57f631b2427541ac6cce5cf65da41745d3f76 AS build
COPY --from=uv /uv /bin/uv
WORKDIR /app
COPY pyproject.toml uv.lock ./
# Use the image's Python instead of downloading another one.
ENV UV_NO_MANAGED_PYTHON=1 UV_COMPILE_BYTECODE=1
RUN uv sync --locked --no-dev --no-cache

FROM python:3.12.16-slim-trixie@sha256:df5f432ededef71dda688441d1e57f631b2427541ac6cce5cf65da41745d3f76
RUN useradd --system --no-create-home easylearn
WORKDIR /app
COPY --from=build /app/.venv .venv
# `fastapi run` reads in pyproject.toml where the app is.
COPY pyproject.toml ./
COPY app app
ENV PATH="/app/.venv/bin:$PATH" PYTHONUNBUFFERED=1
USER easylearn
CMD ["fastapi", "run"]
