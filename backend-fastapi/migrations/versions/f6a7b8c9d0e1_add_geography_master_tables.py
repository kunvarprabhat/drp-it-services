"""add_geography_master_tables

Revision ID: f6a7b8c9d0e1
Revises: e5f6a7b8c9d0
Create Date: 2026-12-28 21:45:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "f6a7b8c9d0e1"
down_revision: str | Sequence[str] | None = "e5f6a7b8c9d0"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "countries",
        sa.Column("code", sa.String(length=8), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("phone_code", sa.String(length=16), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name"),
    )
    op.create_index(op.f("ix_countries_code"), "countries", ["code"], unique=True)
    op.create_index(op.f("ix_countries_is_active"), "countries", ["is_active"], unique=False)

    op.create_table(
        "states",
        sa.Column("country_id", sa.Uuid(), nullable=False),
        sa.Column("code", sa.String(length=16), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.ForeignKeyConstraint(["country_id"], ["countries.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("country_id", "code", name="uq_states_country_code"),
        sa.UniqueConstraint("country_id", "name", name="uq_states_country_name"),
    )
    op.create_index(op.f("ix_states_country_id"), "states", ["country_id"], unique=False)
    op.create_index(op.f("ix_states_is_active"), "states", ["is_active"], unique=False)

    op.create_table(
        "cities",
        sa.Column("state_id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=True),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.ForeignKeyConstraint(["state_id"], ["states.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("state_id", "name", name="uq_cities_state_name"),
    )
    op.create_index(op.f("ix_cities_is_active"), "cities", ["is_active"], unique=False)
    op.create_index(op.f("ix_cities_state_id"), "cities", ["state_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_cities_state_id"), table_name="cities")
    op.drop_index(op.f("ix_cities_is_active"), table_name="cities")
    op.drop_table("cities")
    op.drop_index(op.f("ix_states_is_active"), table_name="states")
    op.drop_index(op.f("ix_states_country_id"), table_name="states")
    op.drop_table("states")
    op.drop_index(op.f("ix_countries_is_active"), table_name="countries")
    op.drop_index(op.f("ix_countries_code"), table_name="countries")
    op.drop_table("countries")
