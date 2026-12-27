# EasyLearn API

The web API of EasyLearn. It needs [uv](https://docs.astral.sh/uv/) 0.9.17 or later, because older versions do not understand `exclude-newer = "7 days"`. MongoDB runs in Docker, so start Docker Desktop too. Run every command from this folder.

## Start

```bash
uv sync --locked
cp .env.example .env    # then fill in every empty value, except the optional ones
docker compose up -d mongo
uv run fastapi dev
```

Then open <http://127.0.0.1:8000/docs> to see and try the endpoints. The server reloads when the code changes. The API does not start if a setting is missing or malformed; after changing `.env`, stop the server with Ctrl+C and start it again.

To create an account, open `POST /api/v1/auth/register` on that page, click **Try it out**, fill in the three fields and click **Execute**. You are then signed in, and the `/api/v1/me` endpoints work.

To try these, open the page as <http://localhost:8000/docs> in Chrome, Edge or Firefox. The session cookie is always `Secure`, and Safari refuses it without HTTPS.

If MongoDB is down, the API still starts. `/api/v1/health` then answers `503`, and the terminal shows the reason. It recovers by itself when MongoDB is back.

Never commit `.env`: it holds secrets.

### Passwords

Choose two different ones, made of letters and digits only: Docker and Python do not read `$`, `#` or quotes in `.env` the same way. This prints one:

```bash
uv run python -c "import secrets; print(secrets.token_hex(24))"
```

MongoDB only reads them the first time it starts. If you change one later, the API is refused with `Authentication failed`. The same message can mean that the very first start was interrupted. In development, start again with an empty database: `docker compose down -v` **deletes all its data**.

### Google

Optional: it lets students sign in with Google. Everything else works without it.

1. In the [Google Cloud console](https://console.cloud.google.com/auth/clients), create a client of type **Web application** with the redirect address `http://localhost:5174/api/v1/auth/google/callback`.
2. Put its ID and its secret in `.env`, as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

Until the web app exists, set `PUBLIC_URL=http://localhost:8000`, use `http://localhost:8000/api/v1/auth/google/callback` as the redirect address, and open <http://localhost:8000/api/v1/auth/google>. The trip ends on a `Not Found` page, which is normal: <http://localhost:8000/api/v1/me> then shows the account.

Online, `PUBLIC_URL` is the `https://` address of the site, with nothing after the domain name.

## Run everything in Docker

```bash
docker compose up --build
```

This runs MongoDB and the API as in production, on <http://127.0.0.1:8000/api/v1/health>, without `/docs` or reloading. Stop `fastapi dev` first, since both use port 8000. `docker compose down` stops everything and keeps the data.

On a Linux server, use Docker Engine 28 or later: older versions let machines on the same network reach ports published on `127.0.0.1`.

## Add an endpoint

Create a file in `app/routes/` with an `APIRouter`, like `health.py`, and include its router in `app/main.py`. There is only one `FastAPI()`, in `app/main.py`.

For a signed-in student only, add a `user: CurrentUser` parameter, from `app/deps.py`, and add the route to the list in `tests/routes/test_me.py`. If it stores student data, delete that data in `Accounts.delete` too.

## Run in production without Docker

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
