# DRP IT Services Backend

FastAPI backend for `drpits.com`, structured as a modular monolith (`domain` / `application` / `infrastructure` / `presentation`) with SQLAlchemy 2.x, Alembic, Argon2, and JWT support.

## Setup (Local)

```powershell
cd backend-fastapi
.\.venv\Scripts\Activate.ps1
$env:PYTHONPATH="src"
uvicorn drp.main:app --reload --port 8000
```

- OpenAPI Docs: `http://localhost:8000/api/v1/docs`
- Health Check: `http://localhost:8000/api/v1/health`

## Checks

```powershell
ruff check src tests
pytest -v
```

## Docker (Local Dev: API + PostgreSQL)

```bash
docker compose up --build
```

## Production Deployment (Vercel & Docker)

### 1. Vercel (Development / Staging Serverless)
- Uses [vercel.json](vercel.json) and [api/index.py](api/index.py) (Python 3.12).
- Set `ENVIRONMENT=production`, a strong 32+ char `JWT_SECRET_KEY`, a pooled `DATABASE_URL` (e.g., Supabase `:6543` or Neon pooler), `TRUST_PROXY_HEADERS=true`, and `DB_POOL_MODE=auto` (auto-selects `NullPool` when `VERCEL=1`).

### 2. Docker (Production Server)
- Uses [Dockerfile](Dockerfile) (`python:3.12-slim`, non-root user, healthcheck) and [docker-compose.prod.yml](docker-compose.prod.yml).
- Provide secrets via `.env` (never commit `.env`), then run migrations and start the API:

```bash
docker compose -f docker-compose.prod.yml up --build -d
```

### 3. Database Migrations (Alembic)

```powershell
alembic upgrade head
```

## Production Security Notes

When `ENVIRONMENT=production`:
- `JWT_SECRET_KEY` must be set to a strong secret of at least 32 characters (the default placeholder is rejected on startup).
- `DATABASE_URL` must be configured (the in-memory repository fallback is disabled in production).
- Set `TRUST_PROXY_HEADERS=true` only when running behind a trusted reverse proxy (such as Vercel or Nginx) so `X-Forwarded-For` is used safely for rate limiting.
