"""Private employee document storage abstraction and content validation.

Never exposes private documents through public static URLs.
"""

from __future__ import annotations

import hashlib
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol
from uuid import UUID, uuid4

from drp.core.exceptions import DomainError

MAX_DOCUMENT_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB

ALLOWED_MIME_TYPES: dict[str, tuple[bytes, ...]] = {
    "application/pdf": (b"%PDF-",),
    "image/jpeg": (b"\xff\xd8\xff",),
    "image/png": (b"\x89PNG\r\n\x1a\n",),
}


@dataclass(frozen=True, slots=True)
class StoredDocument:
    storage_key: str
    mime_type: str
    size_bytes: int
    sha256_checksum: str


class DocumentStorageBackend(Protocol):
    """Pluggable private storage backend (local dev, Supabase Storage, or S3)."""

    async def save(
        self, *, employee_id: UUID, filename: str, mime_type: str, content: bytes
    ) -> StoredDocument: ...

    async def read(self, storage_key: str) -> bytes: ...

    async def delete(self, storage_key: str) -> None: ...


def validate_document_upload(*, filename: str, mime_type: str, content: bytes) -> str:
    """Validate document size, declared MIME type, and leading magic bytes."""
    cleaned_mime = mime_type.strip().lower()
    if cleaned_mime not in ALLOWED_MIME_TYPES:
        raise DomainError("Unsupported file type. Allowed: PDF, JPEG, PNG.")
    if not content:
        raise DomainError("Uploaded file cannot be empty.")
    if len(content) > MAX_DOCUMENT_SIZE_BYTES:
        raise DomainError("File exceeds maximum allowed size of 5 MB.")
    signatures = ALLOWED_MIME_TYPES[cleaned_mime]
    if not any(content.startswith(sig) for sig in signatures):
        raise DomainError("File content does not match the declared MIME type.")
    if not filename.strip():
        raise DomainError("Filename cannot be empty.")
    return cleaned_mime


class LocalPrivateDocumentStorage:
    """Private local filesystem storage for development and isolated tests."""

    def __init__(self, base_dir: Path) -> None:
        self._base_dir = base_dir.resolve()

    def _safe_path(self, storage_key: str) -> Path:
        candidate = (self._base_dir / storage_key).resolve()
        if self._base_dir not in candidate.parents:
            raise DomainError("Invalid storage key path.")
        return candidate

    async def save(
        self, *, employee_id: UUID, filename: str, mime_type: str, content: bytes
    ) -> StoredDocument:
        validated_mime = validate_document_upload(
            filename=filename, mime_type=mime_type, content=content
        )
        ext = Path(filename).suffix.lower() or ".bin"
        if ext not in {".pdf", ".jpg", ".jpeg", ".png"}:
            ext = ".bin"
        storage_key = f"employees/{employee_id}/{uuid4().hex}{ext}"
        target = self._safe_path(storage_key)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(content)
        return StoredDocument(
            storage_key=storage_key,
            mime_type=validated_mime,
            size_bytes=len(content),
            sha256_checksum=hashlib.sha256(content).hexdigest(),
        )

    async def read(self, storage_key: str) -> bytes:
        target = self._safe_path(storage_key)
        return target.read_bytes()

    async def delete(self, storage_key: str) -> None:
        target = self._safe_path(storage_key)
        if target.exists():
            target.unlink()
