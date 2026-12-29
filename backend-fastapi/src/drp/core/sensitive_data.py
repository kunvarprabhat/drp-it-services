"""Masking helpers and fail-closed Fernet encryption for sensitive employee fields.

IMPORTANT:
- No encryption key is hardcoded.
- Fernet provides authenticated encryption (AES-128-CBC + HMAC-SHA256) with a fresh
  random 128-bit IV per encryption call.
- Configure ``FIELD_ENCRYPTION_KEY`` using a 32-byte urlsafe base64 key generated via:
  ``python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"``
- Fails closed (HTTP 503) if key or ``cryptography`` is missing or invalid.
"""

from __future__ import annotations

import os
import re

from drp.core.config import settings
from drp.core.exceptions import AppError, DomainError


class EncryptionNotConfiguredError(AppError):
    status_code = 503
    error_code = "ENCRYPTION_NOT_CONFIGURED"


class DecryptionFailedError(AppError):
    status_code = 500
    error_code = "DECRYPTION_FAILED"

_AADHAAR_DIGITS_RE = re.compile(r"^\d{12}$")
_PAN_RE = re.compile(r"^[A-Z]{5}\d{4}[A-Z]$")
_IFSC_RE = re.compile(r"^[A-Z]{4}0[A-Z0-9]{6}$")


def mask_aadhaar(raw_aadhaar: str) -> str:
    digits = re.sub(r"\D", "", raw_aadhaar)
    if not _AADHAAR_DIGITS_RE.match(digits):
        raise DomainError("Aadhaar number must be exactly 12 digits.")
    return f"XXXX-XXXX-{digits[-4:]}"


def mask_pan(raw_pan: str) -> str:
    cleaned = raw_pan.strip().upper()
    if not _PAN_RE.match(cleaned):
        raise DomainError("PAN must follow the format AAAAA9999A.")
    return f"XXXXX{cleaned[-5:]}"


def mask_bank_account(raw_account_number: str) -> str:
    cleaned = re.sub(r"\s+", "", raw_account_number)
    if len(cleaned) < 6 or not cleaned.isdigit():
        raise DomainError("Bank account number must contain at least 6 digits.")
    return f"{'X' * max(4, len(cleaned) - 4)}{cleaned[-4:]}"


def validate_ifsc(raw_ifsc: str) -> str:
    cleaned = raw_ifsc.strip().upper()
    if not _IFSC_RE.match(cleaned):
        raise DomainError("IFSC code must follow the format AAAA0XXXXXX.")
    return cleaned


def _get_fernet():
    key = (os.getenv("FIELD_ENCRYPTION_KEY") or settings.field_encryption_key).strip()
    if not key:
        raise EncryptionNotConfiguredError(
            "Sensitive field encryption is not configured (FIELD_ENCRYPTION_KEY missing)."
        )
    try:
        from cryptography.fernet import Fernet
    except ImportError as exc:
        raise EncryptionNotConfiguredError(
            "Sensitive field encryption requires the 'cryptography' package."
        ) from exc
    try:
        return Fernet(key.encode("utf-8"))
    except (ValueError, TypeError) as exc:
        raise EncryptionNotConfiguredError(
            "Configured FIELD_ENCRYPTION_KEY is invalid."
        ) from exc


def encrypt_sensitive_value(plaintext: str) -> str:
    """Encrypt plaintext with authenticated Fernet encryption."""
    return _get_fernet().encrypt(plaintext.encode("utf-8")).decode("utf-8")


def decrypt_sensitive_value(ciphertext: str) -> str:
    """Decrypt and verify authenticated Fernet ciphertext."""
    from cryptography.fernet import InvalidToken

    fernet = _get_fernet()
    try:
        return fernet.decrypt(ciphertext.encode("utf-8")).decode("utf-8")
    except InvalidToken as exc:
        raise DecryptionFailedError(
            "Unable to decrypt sensitive field value."
        ) from exc
