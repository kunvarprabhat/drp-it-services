"""Extended E2 employee domain entities (identity, bank, documents, history)."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime
from enum import StrEnum
from typing import Any
from uuid import UUID


class DocumentCategory(StrEnum):
    RESUME = "resume"
    PHOTOGRAPH = "photograph"
    EDUCATION = "education"
    EXPERIENCE = "experience"
    IDENTITY = "identity"
    BANK = "bank"
    OTHER = "other"


@dataclass(frozen=True, slots=True)
class EmployeeIdentity:
    id: UUID
    employee_id: UUID
    aadhaar_masked: str | None
    aadhaar_encrypted: str | None
    pan_masked: str | None
    pan_encrypted: str | None
    verified_at: datetime | None
    verified_by: UUID | None
    created_at: datetime
    updated_at: datetime


@dataclass(frozen=True, slots=True)
class EmployeeBankAccount:
    id: UUID
    employee_id: UUID
    account_holder_name: str
    bank_name: str
    account_number_masked: str
    account_number_encrypted: str
    ifsc_code: str
    bank_branch: str | None
    is_primary: bool
    is_active: bool
    created_at: datetime
    updated_at: datetime


@dataclass(frozen=True, slots=True)
class EmployeeDocument:
    id: UUID
    employee_id: UUID
    document_type: str
    original_filename: str
    storage_key: str
    mime_type: str
    size_bytes: int
    sha256_checksum: str
    is_archived: bool
    created_at: datetime
    created_by: UUID | None
    updated_at: datetime


@dataclass(frozen=True, slots=True)
class EmployeeEmploymentHistory:
    id: UUID
    employee_id: UUID
    event_type: str
    previous_data: dict[str, Any] | None
    new_data: dict[str, Any] | None
    effective_date: date
    reason: str | None
    changed_by: UUID | None
    created_at: datetime
