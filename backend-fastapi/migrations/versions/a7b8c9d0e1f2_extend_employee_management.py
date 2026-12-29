"""extend_employee_management

Additive migration for Employee Management Phases E2–E8:
- Nullable master columns on existing ``employees`` table
- ``employee_identities`` (masked + encrypted Aadhaar/PAN)
- ``employee_bank_accounts`` (masked + encrypted account number)
- ``employee_documents`` (private storage metadata)
- ``employee_employment_history`` (append-only timeline)
- ``account_setup_tokens`` (hashed single-use password setup tokens)

NOTE: Prepared for review in Stage 2. DO NOT execute against production without approval.

Revision ID: a7b8c9d0e1f2
Revises: f6a7b8c9d0e1
Create Date: 2026-12-29 01:05:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "a7b8c9d0e1f2"
down_revision: str | Sequence[str] | None = "f6a7b8c9d0e1"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # 1. Additive nullable columns on existing employees master table
    op.add_column("employees", sa.Column("blood_group", sa.String(length=12), nullable=True))
    op.add_column("employees", sa.Column("marital_status", sa.String(length=24), nullable=True))
    op.add_column("employees", sa.Column("work_location", sa.String(length=120), nullable=True))
    op.add_column(
        "employees",
        sa.Column("probation_period_months", sa.Integer(), nullable=True),
    )
    op.add_column("employees", sa.Column("confirmation_date", sa.Date(), nullable=True))
    op.add_column(
        "employees",
        sa.Column("current_address_line1", sa.String(length=255), nullable=True),
    )
    op.add_column(
        "employees",
        sa.Column("permanent_address_line1", sa.String(length=255), nullable=True),
    )

    # 2. Encrypted & masked identity metadata (1:1 with employees)
    op.create_table(
        "employee_identities",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("employee_id", sa.Uuid(), nullable=False),
        sa.Column("aadhaar_masked", sa.String(length=20), nullable=True),
        sa.Column("aadhaar_encrypted", sa.Text(), nullable=True),
        sa.Column("pan_masked", sa.String(length=20), nullable=True),
        sa.Column("pan_encrypted", sa.Text(), nullable=True),
        sa.Column("verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("verified_by", sa.Uuid(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.ForeignKeyConstraint(["employee_id"], ["employees.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("employee_id", name="uq_employee_identities_employee_id"),
    )
    op.create_index(
        op.f("ix_employee_identities_employee_id"),
        "employee_identities",
        ["employee_id"],
        unique=True,
    )

    # 3. Employee bank accounts (encrypted + masked account number)
    op.create_table(
        "employee_bank_accounts",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("employee_id", sa.Uuid(), nullable=False),
        sa.Column("account_holder_name", sa.String(length=120), nullable=False),
        sa.Column("bank_name", sa.String(length=120), nullable=False),
        sa.Column("account_number_masked", sa.String(length=32), nullable=False),
        sa.Column("account_number_encrypted", sa.Text(), nullable=False),
        sa.Column("ifsc_code", sa.String(length=16), nullable=False),
        sa.Column("bank_branch", sa.String(length=120), nullable=True),
        sa.Column("is_primary", sa.Boolean(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.ForeignKeyConstraint(["employee_id"], ["employees.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_employee_bank_accounts_employee_id"),
        "employee_bank_accounts",
        ["employee_id"],
        unique=False,
    )
    op.create_index(
        "uq_employee_bank_accounts_single_primary",
        "employee_bank_accounts",
        ["employee_id"],
        unique=True,
        postgresql_where=sa.text("is_primary = true"),
    )

    # 4. Private employee document metadata (no public URLs)
    op.create_table(
        "employee_documents",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("employee_id", sa.Uuid(), nullable=False),
        sa.Column("document_type", sa.String(length=40), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("storage_key", sa.String(length=500), nullable=False),
        sa.Column("mime_type", sa.String(length=100), nullable=False),
        sa.Column("size_bytes", sa.Integer(), nullable=False),
        sa.Column("sha256_checksum", sa.String(length=64), nullable=False),
        sa.Column("is_archived", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.ForeignKeyConstraint(["employee_id"], ["employees.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("storage_key", name="uq_employee_documents_storage_key"),
        sa.CheckConstraint("size_bytes > 0", name="ck_employee_documents_size_positive"),
    )
    op.create_index(
        op.f("ix_employee_documents_employee_id"),
        "employee_documents",
        ["employee_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_employee_documents_document_type"),
        "employee_documents",
        ["document_type"],
        unique=False,
    )

    # 5. Append-only employment history
    op.create_table(
        "employee_employment_history",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("employee_id", sa.Uuid(), nullable=False),
        sa.Column("event_type", sa.String(length=48), nullable=False),
        sa.Column("previous_data", sa.JSON(), nullable=True),
        sa.Column("new_data", sa.JSON(), nullable=True),
        sa.Column("effective_date", sa.Date(), nullable=False),
        sa.Column("reason", sa.Text(), nullable=True),
        sa.Column("changed_by", sa.Uuid(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["employee_id"], ["employees.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_employee_employment_history_employee_id"),
        "employee_employment_history",
        ["employee_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_employee_employment_history_event_type"),
        "employee_employment_history",
        ["event_type"],
        unique=False,
    )

    # 6. Secure single-use account setup tokens (hashed only)
    op.create_table(
        "account_setup_tokens",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("used_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("token_hash", name="uq_account_setup_tokens_token_hash"),
    )
    op.create_index(
        op.f("ix_account_setup_tokens_user_id"),
        "account_setup_tokens",
        ["user_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_account_setup_tokens_token_hash"),
        "account_setup_tokens",
        ["token_hash"],
        unique=True,
    )
    op.create_index(
        op.f("ix_account_setup_tokens_expires_at"),
        "account_setup_tokens",
        ["expires_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_account_setup_tokens_expires_at"), table_name="account_setup_tokens")
    op.drop_index(op.f("ix_account_setup_tokens_token_hash"), table_name="account_setup_tokens")
    op.drop_index(op.f("ix_account_setup_tokens_user_id"), table_name="account_setup_tokens")
    op.drop_table("account_setup_tokens")

    op.drop_index(
        op.f("ix_employee_employment_history_event_type"),
        table_name="employee_employment_history",
    )
    op.drop_index(
        op.f("ix_employee_employment_history_employee_id"),
        table_name="employee_employment_history",
    )
    op.drop_table("employee_employment_history")

    op.drop_index(op.f("ix_employee_documents_document_type"), table_name="employee_documents")
    op.drop_index(op.f("ix_employee_documents_employee_id"), table_name="employee_documents")
    op.drop_table("employee_documents")

    op.drop_index(
        "uq_employee_bank_accounts_single_primary",
        table_name="employee_bank_accounts",
    )
    op.drop_index(
        op.f("ix_employee_bank_accounts_employee_id"), table_name="employee_bank_accounts"
    )
    op.drop_table("employee_bank_accounts")

    op.drop_index(
        op.f("ix_employee_identities_employee_id"), table_name="employee_identities"
    )
    op.drop_table("employee_identities")

    op.drop_column("employees", "permanent_address_line1")
    op.drop_column("employees", "current_address_line1")
    op.drop_column("employees", "confirmation_date")
    op.drop_column("employees", "probation_period_months")
    op.drop_column("employees", "work_location")
    op.drop_column("employees", "marital_status")
    op.drop_column("employees", "blood_group")
