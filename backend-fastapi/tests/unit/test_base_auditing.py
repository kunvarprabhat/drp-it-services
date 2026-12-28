from datetime import UTC, datetime, timedelta
from unittest.mock import MagicMock
from uuid import uuid4

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from drp.shared.database.audit_context import get_actor_id, reset_actor_id, set_actor_id
from drp.shared.database.base import (
    Base,
    BaseEntityMixin,
    SoftDeleteMixin,
    _apply_audit_fields,
)


class _SampleAuditableEntity(BaseEntityMixin, SoftDeleteMixin, Base):
    __tablename__ = "sample_auditable_entities"
    name: Mapped[str] = mapped_column(String(50), nullable=False)


def test_base_entity_mixin_columns_and_nullable_audit_fields():
    cols = set(_SampleAuditableEntity.__table__.columns.keys())
    assert {
        "id",
        "created_at",
        "updated_at",
        "created_by",
        "updated_by",
        "deleted_at",
        "deleted_by",
        "name",
    } == cols

    assert _SampleAuditableEntity.__table__.c.created_by.nullable is True
    assert _SampleAuditableEntity.__table__.c.updated_by.nullable is True
    assert _SampleAuditableEntity.__table__.c.deleted_at.nullable is True
    assert _SampleAuditableEntity.__table__.c.deleted_by.nullable is True


def test_audit_listener_populates_actor_and_updated_at_without_fake_ids():
    entity = _SampleAuditableEntity(name="Initial")
    mock_session = MagicMock()

    # Without actor context, created_by / updated_by remain None
    assert get_actor_id() is None
    mock_session.new = {entity}
    mock_session.dirty = set()
    _apply_audit_fields(mock_session, None, None)
    assert entity.created_by is None
    assert entity.updated_by is None

    # With actor context, insert populates created_by and updated_by
    actor_id = uuid4()
    token = set_actor_id(actor_id)
    try:
        entity2 = _SampleAuditableEntity(name="CreatedByActor")
        mock_session.new = {entity2}
        mock_session.dirty = set()
        _apply_audit_fields(mock_session, None, None)
        assert entity2.created_by == actor_id
        assert entity2.updated_by == actor_id

        # Dirty update refreshes updated_at and updated_by
        old_ts = datetime.now(UTC) - timedelta(hours=1)
        entity2.updated_at = old_ts
        actor2 = uuid4()
        token2 = set_actor_id(actor2)
        try:
            mock_session.new = set()
            mock_session.dirty = {entity2}
            _apply_audit_fields(mock_session, None, None)
            assert entity2.updated_at > old_ts
            assert entity2.updated_by == actor2
            assert entity2.created_by == actor_id
        finally:
            reset_actor_id(token2)
    finally:
        reset_actor_id(token)

    assert get_actor_id() is None


def test_soft_delete_mixin_marks_deleted_without_hard_delete():
    entity = _SampleAuditableEntity(name="SoftDeletable")
    assert entity.is_deleted is False

    actor_id = uuid4()
    entity.mark_deleted(actor_id=actor_id)
    assert entity.is_deleted is True
    assert entity.deleted_at is not None
    assert entity.deleted_by == actor_id
