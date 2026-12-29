"""Safe CSV import/export helpers with formula-injection protection."""

from __future__ import annotations

import csv
import io
import re
from typing import Any

MAX_IMPORT_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_IMPORT_ROWS = 5000
_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


def normalize_email(raw: str) -> str:
    return raw.strip().lower()


def is_valid_email(raw: str) -> bool:
    return bool(_EMAIL_RE.match(normalize_email(raw)))


def neutralize_csv_cell(value: Any) -> str:
    text = "" if value is None else str(value)
    if text.startswith(_FORMULA_PREFIXES):
        return f"'{text}"
    return text


def parse_contacts_csv(
    content: bytes,
    column_map: dict[str, str] | None = None,
) -> tuple[list[dict[str, str]], list[dict[str, Any]]]:
    """Parse CSV bytes into ``(valid_rows, invalid_rows)``.

    Never auto-subscribes imported contacts to marketing emails.
    """
    if len(content) > MAX_IMPORT_SIZE_BYTES:
        raise ValueError("Import file exceeds maximum allowed size of 5 MB.")
    decoded = content.decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(decoded))
    mapping = column_map or {}
    valid: list[dict[str, str]] = []
    invalid: list[dict[str, Any]] = []

    for idx, row in enumerate(reader, start=2):
        if idx - 1 > MAX_IMPORT_ROWS:
            raise ValueError(f"Import file exceeds maximum allowed row count ({MAX_IMPORT_ROWS}).")
        def _get(field: str, _row: dict[str | None, str | None] = row) -> str:
            src_col = mapping.get(field, field)
            return str(_row.get(src_col) or "").strip()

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


def export_contacts_csv(rows: list[dict[str, Any]]) -> str:
    """Serialize contact rows to CSV with formula-injection neutralization."""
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
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(headers)
    for row in rows:
        writer.writerow([neutralize_csv_cell(row.get(h, "")) for h in headers])
    return buf.getvalue()
