"""Private employee document storage abstraction and content validation.

Never exposes private documents through public static URLs.
"""

from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol
from uuid import UUID, uuid4

import httpx

from drp.core.exceptions import AppError, DomainError

MAX_DOCUMENT_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB
MIN_SIGNED_URL_EXPIRES_SECONDS = 60
MAX_SIGNED_URL_EXPIRES_SECONDS = 3600
_SAFE_STORAGE_KEY_RE = re.compile(r"^employees/[0-9a-fA-F-]+/[0-9a-fA-F]+\.(pdf|jpg|jpeg|png|bin)$")
_SAFE_BUCKET_RE = re.compile(r"^[a-z0-9][a-z0-9_-]{1,62}$")

ALLOWED_MIME_TYPES: dict[str, tuple[bytes, ...]] = {
    "application/pdf": (b"%PDF-",),
    "image/jpeg": (b"\xff\xd8\xff",),
    "image/png": (b"\x89PNG\r\n\x1a\n",),
}


class StorageNotConfiguredError(AppError):
    status_code = 503
    error_code = "STORAGE_NOT_CONFIGURED"


def validate_storage_key(storage_key: str) -> str:
    """Strictly validate storage keys to prevent path traversal or bucket escape."""
    cleaned = storage_key.strip()
    if not cleaned or ".." in cleaned or "\\" in cleaned or cleaned.startswith("/"):
        raise DomainError("Invalid storage key path.")
    if not _SAFE_STORAGE_KEY_RE.match(cleaned):
        raise DomainError("Invalid storage key format.")
    return cleaned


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


class SupabasePrivateStorageBackend:
    """Private Supabase Storage backend for serverless/production deployments.

    Requires a PRIVATE bucket (never public). Uses server-side service role key
    strictly inside backend requests; never exposed to clients.
    """

    def __init__(
        self,
        *,
        supabase_url: str,
        service_role_key: str,
        bucket: str,
        timeout_seconds: float = 15.0,
    ) -> None:
        base = supabase_url.strip().rstrip("/")
        cleaned_bucket = bucket.strip()
        if not base.startswith("https://"):
            raise StorageNotConfiguredError("SUPABASE_URL must use HTTPS in production.")
        if not service_role_key.strip() or not cleaned_bucket:
            raise StorageNotConfiguredError("Supabase private storage credentials missing.")
        if not _SAFE_BUCKET_RE.match(cleaned_bucket):
            raise StorageNotConfiguredError("Invalid Supabase storage bucket name.")
        self._base_url = base
        self._bucket = cleaned_bucket
        self._headers = {
            "Authorization": f"Bearer {service_role_key.strip()}",
            "apikey": service_role_key.strip(),
        }
        self._timeout = timeout_seconds

    async def save(
        self, *, employee_id: UUID, filename: str, mime_type: str, content: bytes
    ) -> StoredDocument:
        validated_mime = validate_document_upload(
            filename=filename, mime_type=mime_type, content=content
        )
        ext = Path(filename).suffix.lower() or ".bin"
        if ext not in {".pdf", ".jpg", ".jpeg", ".png"}:
            ext = ".bin"
        storage_key = validate_storage_key(f"employees/{employee_id}/{uuid4().hex}{ext}")
        url = f"{self._base_url}/storage/v1/object/{self._bucket}/{storage_key}"
        headers = {**self._headers, "Content-Type": validated_mime, "x-upsert": "false"}
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            resp = await client.post(url, content=content, headers=headers)
            if resp.status_code >= 400:
                raise AppError("Failed to upload private document to storage.")
        return StoredDocument(
            storage_key=storage_key,
            mime_type=validated_mime,
            size_bytes=len(content),
            sha256_checksum=hashlib.sha256(content).hexdigest(),
        )

    async def read(self, storage_key: str) -> bytes:
        safe_key = validate_storage_key(storage_key)
        url = f"{self._base_url}/storage/v1/object/authenticated/{self._bucket}/{safe_key}"
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            resp = await client.get(url, headers=self._headers)
            if resp.status_code >= 400:
                raise AppError("Failed to read private document from storage.")
            return resp.content

    async def delete(self, storage_key: str) -> None:
        safe_key = validate_storage_key(storage_key)
        url = f"{self._base_url}/storage/v1/object/{self._bucket}/{safe_key}"
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            resp = await client.delete(url, headers=self._headers)
            if resp.status_code >= 400 and resp.status_code != 404:
                raise AppError("Failed to delete private document from storage.")

    async def create_signed_url(
        self, storage_key: str, *, expires_in: int = 300
    ) -> str:
        safe_key = validate_storage_key(storage_key)
        bounded_expiry = max(
            MIN_SIGNED_URL_EXPIRES_SECONDS,
            min(MAX_SIGNED_URL_EXPIRES_SECONDS, expires_in),
        )
        url = f"{self._base_url}/storage/v1/object/sign/{self._bucket}/{safe_key}"
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            resp = await client.post(
                url,
                json={"expiresIn": bounded_expiry},
                headers=self._headers,
            )
            if resp.status_code >= 400:
                raise AppError("Failed to generate signed document URL.")
            payload = resp.json()
            signed_path = str(payload.get("signedURL") or "").strip()
            if not signed_path:
                raise AppError("Storage provider did not return a signed URL.")
            if signed_path.startswith("http://") or signed_path.startswith("https://"):
                return signed_path
            return f"{self._base_url}/storage/v1{signed_path}"
