from datetime import UTC, datetime
from uuid import UUID, uuid4

from sqlalchemy import DateTime, event
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column

from drp.shared.database.audit_context import get_actor_id


def utc_now() -> datetime:
    return datetime.now(UTC)


class Base(DeclarativeBase):
    """SQLAlchemy 2.x declarative base for all ORM models."""


class TimestampMixin:
    """UTC timestamps mixin for database entities."""

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )


class UUIDPrimaryKeyMixin:
    """UUID primary key mixin."""

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)


class AuditableMixin:
    """Nullable actor attribution mixin (populated when an actor context is active)."""

    created_by: Mapped[UUID | None] = mapped_column(nullable=True)
    updated_by: Mapped[UUID | None] = mapped_column(nullable=True)


class SoftDeleteMixin:
    """Opt-in soft deletion mixin; never performs silent hard deletes."""

    deleted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    deleted_by: Mapped[UUID | None] = mapped_column(nullable=True)

    @property
    def is_deleted(self) -> bool:
        return self.deleted_at is not None

    def mark_deleted(self, *, actor_id: UUID | None = None) -> None:
        self.deleted_at = utc_now()
        if actor_id is not None:
            self.deleted_by = actor_id


class BaseEntityMixin(UUIDPrimaryKeyMixin, TimestampMixin, AuditableMixin):
    """Standard ERP base entity mixin (UUID PK + UTC timestamps + actor audit)."""


@event.listens_for(Session, "before_flush")
def _apply_audit_fields(session: Session, _flush_context, _instances) -> None:
    """Automatically populate updated_at and authenticated actor attribution."""
    actor_id = get_actor_id()
    now = utc_now()

    for obj in session.new:
        if isinstance(obj, AuditableMixin) and actor_id is not None:
            if obj.created_by is None:
                obj.created_by = actor_id
            if obj.updated_by is None:
                obj.updated_by = actor_id

    for obj in session.dirty:
        if isinstance(obj, TimestampMixin):
            obj.updated_at = now
        if isinstance(obj, AuditableMixin) and actor_id is not None:
            obj.updated_by = actor_id
        if (
            isinstance(obj, SoftDeleteMixin)
            and obj.deleted_at is not None
            and obj.deleted_by is None
            and actor_id is not None
        ):
            obj.deleted_by = actor_id
