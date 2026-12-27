# EasyLearn API

The web API of EasyLearn. It needs [uv](https://docs.astral.sh/uv/) 0.9.17 or later, because older versions do not understand `exclude-newer = "7 days"`. Run every command from this folder.

## Start

```bash
uv sync --locked
cp .env.example .env    # then fill in every value
uv run uvicorn --factory app.main:create_app --host 127.0.0.1 --port 8000
```

Then open <http://127.0.0.1:8000/api/v1/health>. The app refuses to start if a setting is missing or malformed.

Never commit `.env`: it holds secrets.

## Check

```bash
uv run ruff check .
uv run ruff format --check .
uv run mypy
uv run pytest
```
