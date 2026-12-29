import asyncio
import importlib.util
from pathlib import Path
from uuid import uuid4

import pytest
from cryptography.fernet import Fernet

from drp.core.config import settings
from drp.core.exceptions import AppError, DomainError
from drp.core.sensitive_data import (
    decrypt_sensitive_value,
    encrypt_sensitive_value,
    mask_aadhaar,
    mask_bank_account,
    mask_pan,
    validate_ifsc,
)
from drp.shared.storage.document_storage import (
    MAX_DOCUMENT_SIZE_BYTES,
    LocalPrivateDocumentStorage,
    validate_document_upload,
)


def test_masking_and_ifsc_validation():
    assert mask_aadhaar("1234 5678 9012") == "XXXX-XXXX-9012"
    with pytest.raises(DomainError, match="12 digits"):
        mask_aadhaar("12345")

    assert mask_pan("abcde1234f") == "XXXXX1234F"
    with pytest.raises(DomainError, match="PAN"):
        mask_pan("BADPAN")

    assert mask_bank_account("123456789012") == "XXXXXXXX9012"
    with pytest.raises(DomainError, match="at least 6 digits"):
        mask_bank_account("123")

    assert validate_ifsc("hdfc0001234") == "HDFC0001234"
    with pytest.raises(DomainError, match="IFSC"):
        validate_ifsc("INVALID")


def test_fernet_encryption_roundtrip_nonce_invalid_key_and_tamper(monkeypatch):
    # Missing key fails closed
    monkeypatch.delenv("FIELD_ENCRYPTION_KEY", raising=False)
    monkeypatch.setattr(settings, "field_encryption_key", "")
    with pytest.raises(AppError, match="FIELD_ENCRYPTION_KEY missing"):
        encrypt_sensitive_value("123456789012")

    # Invalid key fails closed
    monkeypatch.setenv("FIELD_ENCRYPTION_KEY", "not-a-valid-fernet-key")
    with pytest.raises(AppError, match="invalid"):
        encrypt_sensitive_value("123456789012")

    # Valid ephemeral key: roundtrip succeeds & uses unique random IV per call
    ephemeral_key = Fernet.generate_key().decode("utf-8")
    monkeypatch.setenv("FIELD_ENCRYPTION_KEY", ephemeral_key)
    ct1 = encrypt_sensitive_value("123456789012")
    ct2 = encrypt_sensitive_value("123456789012")
    assert ct1 != ct2
    assert "123456789012" not in ct1
    assert decrypt_sensitive_value(ct1) == "123456789012"
    assert decrypt_sensitive_value(ct2) == "123456789012"

    # Tampered ciphertext rejected
    tampered = ct1[:-2] + ("AA" if not ct1.endswith("AA") else "BB")
    with pytest.raises(AppError, match="Unable to decrypt"):
        decrypt_sensitive_value(tampered)


def test_document_storage_validation_and_path_traversal(tmp_path: Path):
    pdf_bytes = b"%PDF-1.7 test document content"
    assert (
        validate_document_upload(
            filename="resume.pdf", mime_type="application/pdf", content=pdf_bytes
        )
        == "application/pdf"
    )

    # Spoofed MIME rejected
    with pytest.raises(DomainError, match="does not match"):
        validate_document_upload(
            filename="fake.pdf", mime_type="application/pdf", content=b"not a pdf"
        )

    # Empty & oversized rejected
    with pytest.raises(DomainError, match="empty"):
        validate_document_upload(
            filename="empty.pdf", mime_type="application/pdf", content=b""
        )
    with pytest.raises(DomainError, match="5 MB"):
        validate_document_upload(
            filename="huge.pdf",
            mime_type="application/pdf",
            content=b"%PDF-" + b"0" * MAX_DOCUMENT_SIZE_BYTES,
        )

    storage = LocalPrivateDocumentStorage(tmp_path)
    emp_id = uuid4()

    async def _roundtrip() -> None:
        stored = await storage.save(
            employee_id=emp_id,
            filename="offer.pdf",
            mime_type="application/pdf",
            content=pdf_bytes,
        )
        assert await storage.read(stored.storage_key) == pdf_bytes
        with pytest.raises(DomainError, match="Invalid storage key"):
            await storage.read("../../etc/passwd")
        await storage.delete(stored.storage_key)
        assert not (tmp_path / stored.storage_key).exists()

    asyncio.run(_roundtrip())


def test_stage2_migration_chain_and_symbols():
    mig_path = (
        Path(__file__).resolve().parents[2]
        / "migrations"
        / "versions"
        / "a7b8c9d0e1f2_extend_employee_management.py"
    )
    assert mig_path.exists()
    spec = importlib.util.spec_from_file_location("mig_a7b8", mig_path)
    assert spec and spec.loader
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)

    assert mod.revision == "a7b8c9d0e1f2"
    assert mod.down_revision == "f6a7b8c9d0e1"
    assert callable(mod.upgrade)
    assert callable(mod.downgrade)
