"""Repositories for E2 extended employee records (identity, bank, documents, history)."""

from __future__ import annotations

from dataclasses import replace
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from drp.modules.employees.domain.entities.employee_extended import (
    EmployeeBankAccount,
    EmployeeDocument,
    EmployeeEmploymentHistory,
    EmployeeIdentity,
)
from drp.modules.employees.infrastructure.models.employee_model import (
    EmployeeBankAccountModel,
    EmployeeDocumentModel,
    EmployeeEmploymentHistoryModel,
    EmployeeIdentityModel,
    EmployeeModel,
)


def _to_identity(m: EmployeeIdentityModel) -> EmployeeIdentity:
    return EmployeeIdentity(
        id=m.id,
        employee_id=m.employee_id,
        aadhaar_masked=m.aadhaar_masked,
        aadhaar_encrypted=m.aadhaar_encrypted,
        pan_masked=m.pan_masked,
        pan_encrypted=m.pan_encrypted,
        verified_at=m.verified_at,
        verified_by=m.verified_by,
        created_at=m.created_at,
        updated_at=m.updated_at,
    )


def _to_bank(m: EmployeeBankAccountModel) -> EmployeeBankAccount:
    return EmployeeBankAccount(
        id=m.id,
        employee_id=m.employee_id,
        account_holder_name=m.account_holder_name,
        bank_name=m.bank_name,
        account_number_masked=m.account_number_masked,
        account_number_encrypted=m.account_number_encrypted,
        ifsc_code=m.ifsc_code,
        bank_branch=m.bank_branch,
        is_primary=m.is_primary,
        is_active=m.is_active,
        created_at=m.created_at,
        updated_at=m.updated_at,
    )


def _to_document(m: EmployeeDocumentModel) -> EmployeeDocument:
    return EmployeeDocument(
        id=m.id,
        employee_id=m.employee_id,
        document_type=m.document_type,
        original_filename=m.original_filename,
        storage_key=m.storage_key,
        mime_type=m.mime_type,
        size_bytes=m.size_bytes,
        sha256_checksum=m.sha256_checksum,
        is_archived=m.is_archived,
        created_at=m.created_at,
        created_by=m.created_by,
        updated_at=m.updated_at,
    )


def _to_history(m: EmployeeEmploymentHistoryModel) -> EmployeeEmploymentHistory:
    return EmployeeEmploymentHistory(
        id=m.id,
        employee_id=m.employee_id,
        event_type=m.event_type,
        previous_data=m.previous_data,
        new_data=m.new_data,
        effective_date=m.effective_date,
        reason=m.reason,
        changed_by=m.changed_by,
        created_at=m.created_at,
    )


class InMemoryEmployeeExtendedRepository:
    def __init__(self) -> None:
        self._identities: dict[UUID, EmployeeIdentity] = {}
        self._bank_accounts: dict[UUID, EmployeeBankAccount] = {}
        self._documents: dict[UUID, EmployeeDocument] = {}
        self._history: list[EmployeeEmploymentHistory] = []

    # Identity
    async def get_identity(self, employee_id: UUID) -> EmployeeIdentity | None:
        return self._identities.get(employee_id)

    async def upsert_identity(self, identity: EmployeeIdentity) -> EmployeeIdentity:
        self._identities[identity.employee_id] = identity
        return identity

    # Bank accounts
    async def list_bank_accounts(self, employee_id: UUID) -> list[EmployeeBankAccount]:
        return sorted(
            [b for b in self._bank_accounts.values() if b.employee_id == employee_id],
            key=lambda b: (not b.is_primary, b.created_at),
        )

    async def save_bank_account(self, account: EmployeeBankAccount) -> EmployeeBankAccount:
        if account.is_primary:
            for bid, existing in list(self._bank_accounts.items()):
                if existing.employee_id == account.employee_id and existing.is_primary:
                    self._bank_accounts[bid] = replace(
                        existing,
                        is_primary=False,
                        updated_at=datetime.now(UTC),
                    )
        self._bank_accounts[account.id] = account
        return account

    # Documents
    async def list_documents(self, employee_id: UUID) -> list[EmployeeDocument]:
        return sorted(
            [
                d
                for d in self._documents.values()
                if d.employee_id == employee_id and not d.is_archived
            ],
            key=lambda d: d.created_at,
            reverse=True,
        )

    async def get_document(self, employee_id: UUID, doc_id: UUID) -> EmployeeDocument | None:
        doc = self._documents.get(doc_id)
        if doc is None or doc.employee_id != employee_id or doc.is_archived:
            return None
        return doc

    async def save_document(self, document: EmployeeDocument) -> EmployeeDocument:
        self._documents[document.id] = document
        return document

    # Employment history (append-only)
    async def list_history(self, employee_id: UUID) -> list[EmployeeEmploymentHistory]:
        return sorted(
            [h for h in self._history if h.employee_id == employee_id],
            key=lambda h: (h.effective_date, h.created_at),
            reverse=True,
        )

    async def append_history(self, entry: EmployeeEmploymentHistory) -> EmployeeEmploymentHistory:
        self._history.append(entry)
        return entry


class SqlAlchemyEmployeeExtendedRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    # Identity
    async def get_identity(self, employee_id: UUID) -> EmployeeIdentity | None:
        row = await self._session.scalar(
            select(EmployeeIdentityModel).where(EmployeeIdentityModel.employee_id == employee_id)
        )
        return _to_identity(row) if row is not None else None

    async def upsert_identity(self, identity: EmployeeIdentity) -> EmployeeIdentity:
        now = datetime.now(UTC)
        stmt = (
            pg_insert(EmployeeIdentityModel)
            .values(
                id=identity.id,
                employee_id=identity.employee_id,
                aadhaar_masked=identity.aadhaar_masked,
                aadhaar_encrypted=identity.aadhaar_encrypted,
                pan_masked=identity.pan_masked,
                pan_encrypted=identity.pan_encrypted,
                verified_at=identity.verified_at,
                verified_by=identity.verified_by,
                created_at=now,
                updated_at=now,
            )
            .on_conflict_do_update(
                index_elements=[EmployeeIdentityModel.employee_id],
                set_={
                    "aadhaar_masked": identity.aadhaar_masked,
                    "aadhaar_encrypted": identity.aadhaar_encrypted,
                    "pan_masked": identity.pan_masked,
                    "pan_encrypted": identity.pan_encrypted,
                    "verified_at": identity.verified_at,
                    "verified_by": identity.verified_by,
                    "updated_at": now,
                },
            )
            .returning(EmployeeIdentityModel)
        )
        row = (await self._session.scalars(stmt)).one()
        await self._session.flush()
        return _to_identity(row)

    # Bank accounts
    async def list_bank_accounts(self, employee_id: UUID) -> list[EmployeeBankAccount]:
        stmt = (
            select(EmployeeBankAccountModel)
            .where(EmployeeBankAccountModel.employee_id == employee_id)
            .order_by(
                EmployeeBankAccountModel.is_primary.desc(),
                EmployeeBankAccountModel.created_at.asc(),
            )
        )
        rows = (await self._session.scalars(stmt)).all()
        return [_to_bank(r) for r in rows]

    async def save_bank_account(self, account: EmployeeBankAccount) -> EmployeeBankAccount:
        if account.is_primary:
            # Serialize concurrent primary-account updates for this employee.
            await self._session.execute(
                select(EmployeeModel.id)
                .where(EmployeeModel.id == account.employee_id)
                .with_for_update()
            )
            await self._session.execute(
                update(EmployeeBankAccountModel)
                .where(
                    EmployeeBankAccountModel.employee_id == account.employee_id,
                    EmployeeBankAccountModel.is_primary.is_(True),
                )
                .values(is_primary=False, updated_at=datetime.now(UTC))
            )
        new_row = EmployeeBankAccountModel(
            id=account.id,
            employee_id=account.employee_id,
            account_holder_name=account.account_holder_name,
            bank_name=account.bank_name,
            account_number_masked=account.account_number_masked,
            account_number_encrypted=account.account_number_encrypted,
            ifsc_code=account.ifsc_code,
            bank_branch=account.bank_branch,
            is_primary=account.is_primary,
            is_active=account.is_active,
        )
        self._session.add(new_row)
        await self._session.flush()
        return _to_bank(new_row)

    # Documents
    async def list_documents(self, employee_id: UUID) -> list[EmployeeDocument]:
        stmt = (
            select(EmployeeDocumentModel)
            .where(
                EmployeeDocumentModel.employee_id == employee_id,
                EmployeeDocumentModel.is_archived.is_(False),
            )
            .order_by(EmployeeDocumentModel.created_at.desc())
        )
        rows = (await self._session.scalars(stmt)).all()
        return [_to_document(r) for r in rows]

    async def get_document(self, employee_id: UUID, doc_id: UUID) -> EmployeeDocument | None:
        row = await self._session.scalar(
            select(EmployeeDocumentModel).where(
                EmployeeDocumentModel.id == doc_id,
                EmployeeDocumentModel.employee_id == employee_id,
                EmployeeDocumentModel.is_archived.is_(False),
            )
        )
        return _to_document(row) if row is not None else None

    async def save_document(self, document: EmployeeDocument) -> EmployeeDocument:
        row = EmployeeDocumentModel(
            id=document.id,
            employee_id=document.employee_id,
            document_type=document.document_type,
            original_filename=document.original_filename,
            storage_key=document.storage_key,
            mime_type=document.mime_type,
            size_bytes=document.size_bytes,
            sha256_checksum=document.sha256_checksum,
            is_archived=document.is_archived,
            created_by=document.created_by,
        )
        self._session.add(row)
        await self._session.flush()
        return _to_document(row)

    # Employment history (append-only)
    async def list_history(self, employee_id: UUID) -> list[EmployeeEmploymentHistory]:
        stmt = (
            select(EmployeeEmploymentHistoryModel)
            .where(EmployeeEmploymentHistoryModel.employee_id == employee_id)
            .order_by(
                EmployeeEmploymentHistoryModel.effective_date.desc(),
                EmployeeEmploymentHistoryModel.created_at.desc(),
            )
        )
        rows = (await self._session.scalars(stmt)).all()
        return [_to_history(r) for r in rows]

    async def append_history(self, entry: EmployeeEmploymentHistory) -> EmployeeEmploymentHistory:
        row = EmployeeEmploymentHistoryModel(
            id=entry.id,
            employee_id=entry.employee_id,
            event_type=entry.event_type,
            previous_data=entry.previous_data,
            new_data=entry.new_data,
            effective_date=entry.effective_date,
            reason=entry.reason,
            changed_by=entry.changed_by,
            created_at=entry.created_at,
        )
        self._session.add(row)
        await self._session.flush()
        return _to_history(row)
