# EasyLearn API

The web API of EasyLearn. It needs [uv](https://docs.astral.sh/uv/) 0.9.17 or later, because older versions do not understand `exclude-newer = "7 days"`. Run every command from this folder.

## Start

```bash
uv sync --locked
cp .env.example .env    # then fill in every empty value
uv run fastapi dev
```

Then open <http://127.0.0.1:8000/docs> to see and try the endpoints. The server reloads when the code changes. The API does not start if a setting is missing or malformed; after changing `.env`, stop the server with Ctrl+C and start it again.

If MongoDB is down, the API still starts. `/api/v1/health` then answers `503`, and the terminal shows the reason. It recovers by itself when MongoDB is back.

Never commit `.env`: it holds secrets.

## Add an endpoint

Create a file in `app/routes/` with an `APIRouter`, like `health.py`, and include its router in `app/main.py`. There is only one `FastAPI()`, in `app/main.py`.

## Run in production

```bash
uv run fastapi run --host 127.0.0.1
```

This does not serve `/docs`. Keep `--host 127.0.0.1` behind an HTTPS proxy on the same machine: without it, the API is reachable over plain HTTP from the whole network. Run it as a service rather than in a terminal, where visitors can garble the log through the addresses they request.

## Check

```bash
uv run ruff check .
uv run ruff format --check .
uv run mypy
uv run pytest
```
