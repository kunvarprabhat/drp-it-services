# Drpits.com — Full-Stack Platform

All-in-one company website, ERP, and FastAPI backend API for **Drpits.com**.

## Structure

- `frontend/` — Next.js 16 (App Router, React 19, TypeScript, Tailwind CSS)
- `backend-fastapi/` — Python FastAPI + SQLAlchemy Async + PostgreSQL REST API

## Running Locally

### 1. Start the Backend API
```bash
cd backend-fastapi
set PYTHONPATH=src
.venv\Scripts\python.exe -m uvicorn drp.main:app --host 127.0.0.1 --port 8000
```
Runs on `http://127.0.0.1:8000` (health check: `http://127.0.0.1:8000/api/v1/health`).

### 2. Start the Frontend
```bash
cd frontend
npm run dev
```
Runs on `http://localhost:3000` (ERP: `http://localhost:3000/erp`).
