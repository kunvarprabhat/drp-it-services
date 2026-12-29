from datetime import date, datetime
from typing import Any
from uuid import UUID

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from drp.shared.database.base import Base, BaseEntityMixin, UUIDPrimaryKeyMixin


class EmployeeModel(BaseEntityMixin, Base):
    """Employee master table (independent of ERP login User account)."""

    __tablename__ = "employees"

    company_id: Mapped[UUID] = mapped_column(
        ForeignKey("companies.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    employee_code: Mapped[str] = mapped_column(
        String(32), unique=True, index=True, nullable=False
    )
    first_name: Mapped[str] = mapped_column(String(80), nullable=False)
    middle_name: Mapped[str | None] = mapped_column(String(80), nullable=True)
    last_name: Mapped[str] = mapped_column(String(80), nullable=False)
    work_email: Mapped[str | None] = mapped_column(
        String(254), unique=True, index=True, nullable=True
    )
    personal_email: Mapped[str | None] = mapped_column(String(254), nullable=True)
    phone: Mapped[str] = mapped_column(String(32), nullable=False)
    alternate_phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    date_of_birth: Mapped[date | None] = mapped_column(Date, nullable=True)
    gender: Mapped[str | None] = mapped_column(String(24), nullable=True)
    joining_date: Mapped[date] = mapped_column(Date, nullable=False)
    employment_type: Mapped[str] = mapped_column(String(24), nullable=False)
    employment_status: Mapped[str] = mapped_column(
        String(24), index=True, nullable=False
    )

    primary_branch_id: Mapped[UUID] = mapped_column(
        ForeignKey("branches.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    department_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("departments.id", ondelete="RESTRICT"),
        index=True,
        nullable=True,
    )
    designation_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("designations.id", ondelete="RESTRICT"),
        index=True,
        nullable=True,
    )
    manager_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("employees.id", ondelete="RESTRICT"),
        index=True,
        nullable=True,
    )

    profile_photo_ref: Mapped[str | None] = mapped_column(String(500), nullable=True)
    address_line1: Mapped[str | None] = mapped_column(String(255), nullable=True)
    city: Mapped[str | None] = mapped_column(String(100), nullable=True)
    state: Mapped[str | None] = mapped_column(String(100), nullable=True)
    country: Mapped[str | None] = mapped_column(String(100), nullable=True)
    postal_code: Mapped[str | None] = mapped_column(String(20), nullable=True)

    emergency_contact_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    emergency_contact_phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    emergency_contact_relation: Mapped[str | None] = mapped_column(String(60), nullable=True)

    termination_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    termination_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, index=True, nullable=False)

    # E2 additive nullable columns (matching migration a7b8c9d0e1f2)
    blood_group: Mapped[str | None] = mapped_column(String(12), nullable=True)
    marital_status: Mapped[str | None] = mapped_column(String(24), nullable=True)
    work_location: Mapped[str | None] = mapped_column(String(120), nullable=True)
    probation_period_months: Mapped[int | None] = mapped_column(Integer, nullable=True)
    confirmation_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    current_address_line1: Mapped[str | None] = mapped_column(String(255), nullable=True)
    permanent_address_line1: Mapped[str | None] = mapped_column(String(255), nullable=True)


class EmployeeIdentityModel(BaseEntityMixin, Base):
    """Encrypted & masked employee identity metadata (1:1 with employees)."""

    __tablename__ = "employee_identities"

    employee_id: Mapped[UUID] = mapped_column(
        ForeignKey("employees.id", ondelete="RESTRICT"),
        unique=True,
        index=True,
        nullable=False,
    )
    aadhaar_masked: Mapped[str | None] = mapped_column(String(20), nullable=True)
    aadhaar_encrypted: Mapped[str | None] = mapped_column(Text, nullable=True)
    pan_masked: Mapped[str | None] = mapped_column(String(20), nullable=True)
    pan_encrypted: Mapped[str | None] = mapped_column(Text, nullable=True)
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    verified_by: Mapped[UUID | None] = mapped_column(nullable=True)


class EmployeeBankAccountModel(BaseEntityMixin, Base):
    """Employee bank accounts with encrypted account numbers."""

    __tablename__ = "employee_bank_accounts"
    __table_args__ = (
        Index(
            "uq_employee_bank_accounts_single_primary",
            "employee_id",
            unique=True,
            postgresql_where=text("is_primary = true"),
        ),
    )

    employee_id: Mapped[UUID] = mapped_column(
        ForeignKey("employees.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    account_holder_name: Mapped[str] = mapped_column(String(120), nullable=False)
    bank_name: Mapped[str] = mapped_column(String(120), nullable=False)
    account_number_masked: Mapped[str] = mapped_column(String(32), nullable=False)
    account_number_encrypted: Mapped[str] = mapped_column(Text, nullable=False)
    ifsc_code: Mapped[str] = mapped_column(String(16), nullable=False)
    bank_branch: Mapped[str | None] = mapped_column(String(120), nullable=True)
    is_primary: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class EmployeeDocumentModel(BaseEntityMixin, Base):
    """Private employee document metadata (no public URLs)."""

    __tablename__ = "employee_documents"
    __table_args__ = (
        CheckConstraint("size_bytes > 0", name="ck_employee_documents_size_positive"),
    )

    employee_id: Mapped[UUID] = mapped_column(
        ForeignKey("employees.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    document_type: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    storage_key: Mapped[str] = mapped_column(String(500), unique=True, nullable=False)
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    sha256_checksum: Mapped[str] = mapped_column(String(64), nullable=False)
    is_archived: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)


class EmployeeEmploymentHistoryModel(UUIDPrimaryKeyMixin, Base):
    """Append-only employment history timeline."""

    __tablename__ = "employee_employment_history"

    employee_id: Mapped[UUID] = mapped_column(
        ForeignKey("employees.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    event_type: Mapped[str] = mapped_column(String(48), index=True, nullable=False)
    previous_data: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    new_data: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    effective_date: Mapped[date] = mapped_column(Date, nullable=False)
    reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    changed_by: Mapped[UUID | None] = mapped_column(nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
