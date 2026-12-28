from uuid import UUID

from sqlalchemy import Boolean, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from drp.shared.database.base import Base, BaseEntityMixin


class CountryModel(BaseEntityMixin, Base):
    """Master table for countries."""

    __tablename__ = "countries"

    code: Mapped[str] = mapped_column(String(8), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    phone_code: Mapped[str | None] = mapped_column(String(16), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, index=True, nullable=False)


class StateModel(BaseEntityMixin, Base):
    """Master table for states / provinces belonging to a country."""

    __tablename__ = "states"
    __table_args__ = (
        UniqueConstraint("country_id", "code", name="uq_states_country_code"),
        UniqueConstraint("country_id", "name", name="uq_states_country_name"),
    )

    country_id: Mapped[UUID] = mapped_column(
        ForeignKey("countries.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    code: Mapped[str] = mapped_column(String(16), nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, index=True, nullable=False)


class CityModel(BaseEntityMixin, Base):
    """Master table for cities belonging to a state."""

    __tablename__ = "cities"
    __table_args__ = (
        UniqueConstraint("state_id", "name", name="uq_cities_state_name"),
    )

    state_id: Mapped[UUID] = mapped_column(
        ForeignKey("states.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, index=True, nullable=False)
