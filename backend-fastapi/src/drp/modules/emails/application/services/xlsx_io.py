"""Safe XLSX import/export helpers reusing CSV validation & formula-injection guards."""

from __future__ import annotations

import io
from typing import Any

from openpyxl import Workbook, load_workbook

from drp.modules.emails.application.services.csv_io import (
    MAX_IMPORT_ROWS,
    MAX_IMPORT_SIZE_BYTES,
    is_valid_email,
    neutralize_csv_cell,
    normalize_email,
)


def parse_contacts_xlsx(
    content: bytes,
    column_map: dict[str, str] | None = None,
) -> tuple[list[dict[str, str]], list[dict[str, Any]]]:
    """Parse XLSX bytes into ``(valid_rows, invalid_rows)`` safely (read-only mode)."""
    if len(content) > MAX_IMPORT_SIZE_BYTES:
        raise ValueError("Import file exceeds maximum allowed size of 5 MB.")

    wb = load_workbook(io.BytesIO(content), read_only=True, data_only=True)
    try:
        ws = wb.active
        if ws is None:
            return [], []
        rows_iter = ws.iter_rows(values_only=True)
        header_row = next(rows_iter, None)
        if not header_row:
            return [], []
        headers = [str(h or "").strip().lower() for h in header_row]
        mapping = column_map or {}
        valid: list[dict[str, str]] = []
        invalid: list[dict[str, Any]] = []

        for idx, raw_vals in enumerate(rows_iter, start=2):
            if idx - 1 > MAX_IMPORT_ROWS:
                raise ValueError(
                    f"Import file exceeds maximum allowed row count ({MAX_IMPORT_ROWS})."
                )
            row = {
                headers[i]: ("" if raw_vals[i] is None else str(raw_vals[i]).strip())
                for i in range(min(len(headers), len(raw_vals)))
            }

            def _get(field: str, _row: dict[str, str] = row) -> str:
                src = mapping.get(field, field).lower()
                return _row.get(src, "").strip()

            email = normalize_email(_get("email"))
            first_name = _get("first_name")
            if not email or not is_valid_email(email):
                invalid.append({"row": idx, "email": email, "error": "Invalid or missing email."})
                continue
            if not first_name:
                first_name = email.split("@", 1)[0]

            valid.append(
                {
                    "first_name": first_name,
                    "last_name": _get("last_name"),
                    "email": email,
                    "mobile": _get("mobile"),
                    "company_name": _get("company_name"),
                    "contact_type": _get("contact_type") or "external",
                    "notes": _get("notes"),
                }
            )
        return valid, invalid
    finally:
        wb.close()


def export_contacts_xlsx(rows: list[dict[str, Any]]) -> bytes:
    """Serialize contact rows to XLSX bytes with formula-injection neutralization."""
    headers = [
        "id",
        "first_name",
        "last_name",
        "email",
        "mobile",
        "company_name",
        "contact_type",
        "source",
        "status",
    ]
    wb = Workbook()
    ws = wb.active
    assert ws is not None
    ws.title = "Recipients"
    ws.append(headers)
    for row in rows:
        ws.append([neutralize_csv_cell(row.get(h, "")) for h in headers])
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()
