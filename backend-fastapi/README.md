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

## Docker (API + PostgreSQL)

```bash
docker compose up --build
```
