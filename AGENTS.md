# DRP IT Services ERP — Mandatory Project Rules

Every developer and AI agent working in this repository MUST follow these strict rules without exception:

## 1. Email Templates (MANDATORY)
- **Every outgoing email MUST use an Email Template from PostgreSQL (`email_templates`).**
  - Always load the template by `slug` (where `is_archived IS FALSE`) and render placeholders using `render_delivery_bodies()` (HTML-escaped substitution).
  - Always apply `ensure_email_watermark()` so every outgoing email carries:
    - Header logo: `https://www.drpits.com/drp-email-logo.png`
    - Subtle emblem watermark: `https://www.drpits.com/drp-logo-mark.png`
  - Hardcoded HTML is allowed **only** as an emergency fallback when the DB template has not yet been seeded or published.
  - Seed new templates idempotently in `backend-fastapi/src/drp/modules/emails/infrastructure/seed/email_seed.py`.
- **Never email plaintext passwords** and **never store raw password-reset or account-setup tokens** in database tables (including `email_deliveries`) or logs. Store only SHA-256 token hashes.

## 2. Branding, Default Avatar & Watermarks
- Default fallback image for any user avatar or empty upload zone: `/drp-logo-mark.png` (`frontend/public/drp-logo-mark.png`).
- Default email logo: `/drp-email-logo.png` (`frontend/public/drp-email-logo.png`).
- Every ERP PDF export/print report must include the DRP watermark and header mark (`frontend/src/features/erp/utils/exportTable.ts`).

## 3. Shared File Upload & Private Storage
- **Never upload employee photos, Aadhaar/PAN, offer letters, or private documents to the Git repository.**
- Use **Supabase Private Storage** (`employee-documents-private`, `public = false`) via `SupabasePrivateStorageBackend`.
- Backend: reuse `backend-fastapi/src/drp/shared/storage/file_upload.py` for all upload validation (MIME type, magic bytes, size limit, filename sanitization).
- Frontend: reuse `frontend/src/features/erp/components/ErpFileUpload.tsx` for all file uploads (images, PDFs, CSV/XLSX).

## 4. Git & Deployment Safety
- **NEVER run `git commit` or `git push` until the user explicitly says `"push kar do"`.**
- Never commit `.env` files, API keys, service role keys, SMTP passwords, or encryption keys.
- Never print secret values in terminal output, logs, or responses.
