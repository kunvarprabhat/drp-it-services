"""add_organization_audit_columns

Revision ID: b2c3d4e5f6a7
Revises: a1b2c3d4e5f6
Create Date: 2026-12-28 17:20:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "b2c3d4e5f6a7"
down_revision: str | Sequence[str] | None = "a1b2c3d4e5f6"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_ORG_TABLES = ("companies", "branches", "departments", "designations")


def upgrade() -> None:
    for table in _ORG_TABLES:
        op.add_column(table, sa.Column("created_by", sa.Uuid(), nullable=True))
        op.add_column(table, sa.Column("updated_by", sa.Uuid(), nullable=True))


def downgrade() -> None:
    for table in reversed(_ORG_TABLES):
        op.drop_column(table, "updated_by")
        op.drop_column(table, "created_by")
