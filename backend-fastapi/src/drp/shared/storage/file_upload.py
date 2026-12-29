"""Shared file upload validation and metadata helper for the entire DRP ERP.

Supports reusable presets for images, documents (PDF + images), and
spreadsheets (CSV/XLS/XLSX) with strict size limits, MIME checks,
magic-byte verification, and path-safe filename sanitization.
"""

from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from pathlib import Path

from drp.core.exceptions import DomainError

MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_DOCUMENT_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_SPREADSHEET_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB

IMAGE_MIME_TYPES: dict[str, tuple[bytes, ...]] = {
    "image/jpeg": (b"\xff\xd8\xff",),
    "image/png": (b"\x89PNG\r\n\x1a\n",),
    "image/webp": (b"RIFF",),
}

DOCUMENT_MIME_TYPES: dict[str, tuple[bytes, ...]] = {
    "application/pdf": (b"%PDF-",),
    **IMAGE_MIME_TYPES,
}

SPREADSHEET_MIME_TYPES: dict[str, tuple[bytes, ...]] = {
    "text/csv": (),
    "application/csv": (),
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": (b"PK\x03\x04",),
    "application/vnd.ms-excel": (b"\xd0\xcf\x11\xe0",),
}

ALL_UPLOAD_MIME_TYPES: dict[str, tuple[bytes, ...]] = {
    **DOCUMENT_MIME_TYPES,
    **SPREADSHEET_MIME_TYPES,
}

MIME_TO_EXTENSION: dict[str, str] = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "application/pdf": ".pdf",
    "text/csv": ".csv",
    "application/csv": ".csv",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
    "application/vnd.ms-excel": ".xls",
}

_SAFE_FILENAME_RE = re.compile(r"[^a-zA-Z0-9._-]+")


@dataclass(frozen=True, slots=True)
class ValidatedUpload:
    """Normalized metadata returned after common upload validation passes."""

    safe_filename: str
    mime_type: str
    extension: str
    size_bytes: int
    sha256_checksum: str


def sanitize_upload_filename(filename: str) -> str:
    """Strip directory components and unsafe characters from an uploaded filename."""
    base = Path(filename or "").name.strip()
    if not base:
        raise DomainError("Filename cannot be empty.")
    cleaned = _SAFE_FILENAME_RE.sub("_", base).strip("._")
    if not cleaned:
        raise DomainError("Filename is invalid.")
    return cleaned[:200]


def validate_file_upload(
    *,
    filename: str,
    mime_type: str,
    content: bytes,
    allowed_mime_types: dict[str, tuple[bytes, ...]] = DOCUMENT_MIME_TYPES,
    max_size_bytes: int = MAX_DOCUMENT_SIZE_BYTES,
    allowed_label: str = "PDF, JPEG, PNG, WEBP",
) -> ValidatedUpload:
    """Validate an uploaded file's MIME type, size, magic bytes, and filename."""
    cleaned_mime = (mime_type or "").strip().lower()
    if cleaned_mime not in allowed_mime_types:
        raise DomainError(f"Unsupported file type. Allowed: {allowed_label}.")
    if not content:
        raise DomainError("Uploaded file cannot be empty.")
    if len(content) > max_size_bytes:
        max_mb = max_size_bytes / (1024 * 1024)
        limit_str = f"{int(max_mb)}" if max_mb.is_integer() else f"{max_mb:.1f}"
        raise DomainError(f"File exceeds maximum allowed size of {limit_str} MB.")

    signatures = allowed_mime_types[cleaned_mime]
    if signatures and not any(content.startswith(sig) for sig in signatures):
        raise DomainError("File content does not match the declared MIME type.")
    if cleaned_mime == "image/webp" and (len(content) < 12 or content[8:12] != b"WEBP"):
        raise DomainError("File content does not match the declared MIME type.")

    safe_name = sanitize_upload_filename(filename)
    ext = Path(safe_name).suffix.lower() or MIME_TO_EXTENSION.get(cleaned_mime, ".bin")
    return ValidatedUpload(
        safe_filename=safe_name,
        mime_type=cleaned_mime,
        extension=ext,
        size_bytes=len(content),
        sha256_checksum=hashlib.sha256(content).hexdigest(),
    )
