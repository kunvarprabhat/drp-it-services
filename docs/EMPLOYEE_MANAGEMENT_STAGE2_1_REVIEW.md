# Employee Management — Stage 2.1 Migration & Security Design Review

**Project:** DRP IT Services ERP (`E:\GIT\Drpits.com`)  
**Phase:** Stage 2.1 — Review Before Stage 3  
**Date:** 2026-12-29

> **Strict Safety:** Zero migrations executed, zero production DB access, zero production env changes, zero commits/pushes.

---

## 1. Dependency & Encryption Configuration

- **Added:** `cryptography>=43.0.0,<46.0.0` in [requirements.txt](file:///e:/GIT/Drpits.com/backend-fastapi/requirements.txt).
- **Config Added:** `field_encryption_key: str = ""` in [config.py](file:///e:/GIT/Drpits.com/backend-fastapi/src/drp/core/config.py#L38).
- **Algorithm & Nonce Handling:** Fernet (AES-128-CBC + HMAC-SHA256 authenticated encryption with fresh random 128-bit IV per call) in [sensitive_data.py](file:///e:/GIT/Drpits.com/backend-fastapi/src/drp/core/sensitive_data.py).
- **Fail-Closed Validation:** Raises HTTP `503 ENCRYPTION_NOT_CONFIGURED` if `FIELD_ENCRYPTION_KEY` is missing, invalid, or `cryptography` is absent. Raises HTTP `500 DECRYPTION_FAILED` on tampered ciphertext.
- **Key Generation & Rotation Procedure (Do NOT Hardcode):**
  ```bash
  python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
  ```
  Store only in environment variables / Vercel secrets manager. For rotation, wrap with `cryptography.fernet.MultiFernet([new_key, old_key])` and re-encrypt rows in a controlled offline job.

---

## 2. Alembic Migration Review (`a7b8c9d0e1f2_extend_employee_management.py`)

- **Chain:** `down_revision = "f6a7b8c9d0e1"` → `revision = "a7b8c9d0e1f2"` (verified against `f6a7b8c9d0e1_add_geography_master_tables.py`).
- **Non-Destructive:** Only nullable `ADD COLUMN` on `employees` and `CREATE TABLE` for 5 new tables.
- **Foreign Keys & `ondelete`:** `RESTRICT` on `employee_identities`, `employee_bank_accounts`, `employee_documents`, `employee_employment_history`; `CASCADE` on `account_setup_tokens` (`users.id`).
- **Unique Constraints & Indexes:**
  - `employee_identities.employee_id` unique + indexed.
  - `employee_documents.storage_key` unique; `size_bytes > 0` **`CheckConstraint` added in Stage 2.1**.
  - `account_setup_tokens.token_hash` unique + indexed; **`expires_at` index added in Stage 2.1** for cleanup queries.
  - `employee_employment_history`: indexed on `employee_id` and `event_type`.
- **Downgrade Ordering:** Strictly reverses indexes, constraints, tables, and columns with zero orphaned objects.

---

## 3. Document Storage & Sensitive Data Review

- **Path Traversal:** `LocalPrivateDocumentStorage._safe_path` resolves paths and asserts `self._base_dir in candidate.parents`.
- **Validation:** Enforces `5 MB` cap, MIME allowlist (`PDF`, `JPEG`, `PNG`), and leading magic-byte signature verification.
- **Transaction Cleanup:** Upload endpoints in Stage 3 must delete the stored blob in `except:` if database flush/commit fails.
- **No Public URLs / No Plaintext Logs:** Files served strictly via authenticated download endpoints with `Content-Disposition: attachment`. Masking helpers enforce `XXXX-XXXX-1234` (Aadhaar), `XXXXX1234F` (PAN), `XXXXXXXX1234` (bank account), and strict IFSC format.

---

## 4. Test Coverage Added

Created [test_stage2_1_security_and_storage.py](file:///e:/GIT/Drpits.com/backend-fastapi/tests/unit/test_stage2_1_security_and_storage.py):
- Masking & IFSC format validation (positive + negative)
- Fernet roundtrip, unique random IV per call, missing key (`503`), invalid key (`503`), tampered ciphertext rejection (`500`)
- Document storage magic-byte spoofing rejection, empty/oversize rejection, path traversal rejection (`../../etc/passwd`), save/read/delete lifecycle
- Migration revision chain and `upgrade`/`downgrade` symbol verification

---

**Stopped after Stage 2.1 for review.** Approve to begin **Stage 3 (E2 Backend implementation + API tests)**.
