# Email Contact CSV & Excel Import/Export — Report (Step 9)

**Date**: 2026-12-29  
**Status**: CSV Import Preview, Import, and Formula-Safe Export **complete and verified**; XLSX pending `openpyxl` dependency approval.  
**Commits / Pushes / Deploys / Prod Migrations**: None.

---

## 1. CSV Import & Export Implemented

- **`csv_io.py`**:
  - `MAX_IMPORT_SIZE_BYTES = 5 MB`, **`MAX_IMPORT_ROWS = 5000`** (added in Step 9).
  - Email normalization (`strip().lower()`) and validation.
  - Formula-injection neutralization (`neutralize_csv_cell`) prefixes `=`, `+`, `-`, `@`, `\t`, `\r` with `'`.
- **Endpoints**:
  - **`POST /api/v1/email/recipients/import/preview`** (`emails:manage`, added in Step 9) — Validates CSV, detects in-file and DB duplicates, returns preview rows, invalid details, and counts **before** writing any rows.
  - `POST /api/v1/email/recipients/import` (`emails:manage`) — Skips duplicates by default (never silently overwrites), sets `marketing_consent_status = "unknown"` (never auto-subscribes), audit-logged.
  - `GET /api/v1/email/recipients/export` (`emails:export`) — Streams filtered CSV with formula-injection neutralization, `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`, audit-logged.

---

## 2. Pending Item (Honest Status)

- **XLSX (`.xlsx`) Import/Export**: Not yet enabled because `openpyxl` is **not installed** in `backend-fastapi/.venv` (`OPENPYXL_NOT_INSTALLED`). Installing `openpyxl` is pending approval.
- **Dedicated Frontend Import Wizard UI**: Pending follow-up UI component calling `/recipients/import/preview` → `/recipients/import`.
