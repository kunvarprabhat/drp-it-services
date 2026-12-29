"""Isolated PostgreSQL 16 integration tests for Employee Management E2 (Stage 3.2-A).

Safety:
- Runs ONLY when TEST_DATABASE_URL is explicitly set.
- Validated by assert_safe_test_database_url (rejects Supabase/prod URLs).
- Cleans up all created rows after execution.
"""

from __future__ import annotations

import asyncio
import hashlib
import os
from datetime import UTC, date, datetime
from uuid import uuid4

import pytest
from cryptography.fernet import Fernet
from sqlalchemy import delete, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from drp.core.sensitive_data import (
    decrypt_sensitive_value,
    encrypt_sensitive_value,
    mask_aadhaar,
    mask_bank_account,
    mask_pan,
)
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
from drp.modules.employees.infrastructure.repositories.employee_extended_repository import (
    SqlAlchemyEmployeeExtendedRepository,
)
from drp.modules.organization.infrastructure.models.organization_model import (
    BranchModel,
    CompanyModel,
)
from drp.shared.database.session import _build_connect_args
from drp.shared.database.test_guard import assert_safe_test_database_url
from drp.shared.database.uow import SqlAlchemyUnitOfWork

POSTGRES_TEST_URL = os.getenv("TEST_DATABASE_URL", "").strip()

pytestmark = pytest.mark.skipif(
    not POSTGRES_TEST_URL,
    reason="TEST_DATABASE_URL not set; skipping live PostgreSQL E2 integration tests.",
)


def _validated_url() -> str:
    return assert_safe_test_database_url(
        POSTGRES_TEST_URL,
        production_url=os.getenv("DATABASE_URL", ""),
    )


def _make_engine_and_factory(url: str):
    engine = create_async_engine(
        url,
        poolclass=NullPool,
        connect_args=_build_connect_args(url),
    )
    factory = async_sessionmaker(
        bind=engine,
        class_=AsyncSession,
        expire_on_commit=False,
    )
    return engine, factory


async def _ensure_company_branch_and_employee(factory):
    """Create disposable employee (reusing existing company/branch if seeded)."""
    emp_id = uuid4()
    created_company_id = None
    created_branch_id = None
    suffix = uuid4().hex[:8].upper()
    async with SqlAlchemyUnitOfWork(factory()) as uow:
        company = await uow.session.scalar(select(CompanyModel).limit(1))
        if company is None:
            company = CompanyModel(
                id=uuid4(),
                code=f"T{suffix[:4]}",
                name="Test Company",
                is_active=True,
            )
            uow.session.add(company)
            await uow.session.flush()
            created_company_id = company.id

        branch = await uow.session.scalar(
            select(BranchModel).where(BranchModel.company_id == company.id).limit(1)
        )
        if branch is None:
            branch = BranchModel(
                id=uuid4(),
                company_id=company.id,
                code=f"B{suffix[:4]}",
                name="Test Branch",
                is_head_office=True,
                is_active=True,
            )
            uow.session.add(branch)
            await uow.session.flush()
            created_branch_id = branch.id

        emp = EmployeeModel(
            id=emp_id,
            company_id=company.id,
            employee_code=f"TST-{suffix}",
            first_name="PG",
            last_name="Tester",
            phone="9999900000",
            joining_date=date(2026, 1, 1),
            employment_type="full_time",
            employment_status="probation",
            primary_branch_id=branch.id,
            blood_group="O+",
            marital_status="Single",
            work_location="CI Runner",
            probation_period_months=6,
            confirmation_date=date(2026, 7, 1),
            current_address_line1="1 Test Street",
            permanent_address_line1="2 Test Street",
            is_active=True,
        )
        uow.session.add(emp)
        await uow.commit()
    return emp_id, created_company_id, created_branch_id


async def _cleanup_employee(factory, emp_id, company_id=None, branch_id=None):
    async with SqlAlchemyUnitOfWork(factory()) as uow:
        await uow.session.execute(
            delete(EmployeeEmploymentHistoryModel).where(
                EmployeeEmploymentHistoryModel.employee_id == emp_id
            )
        )
        await uow.session.execute(
            delete(EmployeeDocumentModel).where(EmployeeDocumentModel.employee_id == emp_id)
        )
        await uow.session.execute(
            delete(EmployeeBankAccountModel).where(
                EmployeeBankAccountModel.employee_id == emp_id
            )
        )
        await uow.session.execute(
            delete(EmployeeIdentityModel).where(EmployeeIdentityModel.employee_id == emp_id)
        )
        await uow.session.execute(delete(EmployeeModel).where(EmployeeModel.id == emp_id))
        if branch_id is not None:
            await uow.session.execute(delete(BranchModel).where(BranchModel.id == branch_id))
        if company_id is not None:
            await uow.session.execute(delete(CompanyModel).where(CompanyModel.id == company_id))
        await uow.commit()


def test_postgres_e2_schema_indexes_and_head():
    url = _validated_url()

    async def _run() -> None:
        engine, _ = _make_engine_and_factory(url)
        try:
            async with engine.connect() as conn:
                tables = {
                    row[0]
                    for row in (
                        await conn.execute(
                            text(
                                "SELECT table_name FROM information_schema.tables "
                                "WHERE table_schema = 'public'"
                            )
                        )
                    ).fetchall()
                }
                expected_tables = {
                    "employee_identities",
                    "employee_bank_accounts",
                    "employee_documents",
                    "employee_employment_history",
                    "account_setup_tokens",
                }
                assert expected_tables.issubset(tables)

                # Verify H-2 partial unique index exists
                idx_def = await conn.scalar(
                    text(
                        "SELECT indexdef FROM pg_indexes "
                        "WHERE indexname = 'uq_employee_bank_accounts_single_primary'"
                    )
                )
                assert idx_def is not None
                assert "UNIQUE INDEX" in idx_def.upper()
                assert "is_primary" in idx_def.lower()

                # Verify Alembic revision reached at least a7b8c9d0e1f2 (current head b8c9d0e1f2a3)
                rev = await conn.scalar(text("SELECT version_num FROM alembic_version LIMIT 1"))
                assert rev in {"a7b8c9d0e1f2", "b8c9d0e1f2a3"}
        finally:
            await engine.dispose()

    asyncio.run(_run())


def test_postgres_e2_persistence_encryption_rollback_and_constraints(
    monkeypatch: pytest.MonkeyPatch,
):
    url = _validated_url()
    monkeypatch.setenv("FIELD_ENCRYPTION_KEY", Fernet.generate_key().decode("ascii"))

    async def _run() -> None:
        engine, factory = _make_engine_and_factory(url)
        emp_id, comp_id, br_id = await _ensure_company_branch_and_employee(factory)
        actor_id = uuid4()
        now = datetime.now(UTC)
        raw_aadhaar = "123456789012"
        raw_pan = "ABCDE1234F"
        raw_acct = "12345678901234"
        storage_key = f"employees/{emp_id}/{uuid4().hex}.pdf"

        try:
            # 1. Identity upsert & encryption at rest across separate sessions
            async with SqlAlchemyUnitOfWork(factory()) as uow:
                repo = SqlAlchemyEmployeeExtendedRepository(uow.session)
                await repo.upsert_identity(
                    EmployeeIdentity(
                        id=uuid4(),
                        employee_id=emp_id,
                        aadhaar_masked=mask_aadhaar(raw_aadhaar),
                        aadhaar_encrypted=encrypt_sensitive_value(raw_aadhaar),
                        pan_masked=mask_pan(raw_pan),
                        pan_encrypted=encrypt_sensitive_value(raw_pan),
                        verified_at=None,
                        verified_by=None,
                        created_at=now,
                        updated_at=now,
                    )
                )
                await uow.commit()

            async with SqlAlchemyUnitOfWork(factory()) as uow:
                repo = SqlAlchemyEmployeeExtendedRepository(uow.session)
                got = await repo.get_identity(emp_id)
                assert got is not None
                assert got.aadhaar_masked == "XXXX-XXXX-9012"
                assert got.aadhaar_encrypted != raw_aadhaar
                assert decrypt_sensitive_value(got.aadhaar_encrypted or "") == raw_aadhaar
                assert got.pan_encrypted != raw_pan
                assert decrypt_sensitive_value(got.pan_encrypted or "") == raw_pan

            # 2. Document metadata persists created_by & checksum across sessions
            async with SqlAlchemyUnitOfWork(factory()) as uow:
                repo = SqlAlchemyEmployeeExtendedRepository(uow.session)
                await repo.save_document(
                    EmployeeDocument(
                        id=uuid4(),
                        employee_id=emp_id,
                        document_type="identity",
                        original_filename="aadhaar.pdf",
                        storage_key=storage_key,
                        mime_type="application/pdf",
                        size_bytes=1024,
                        sha256_checksum=hashlib.sha256(b"test").hexdigest(),
                        is_archived=False,
                        created_at=now,
                        created_by=actor_id,
                        updated_at=now,
                    )
                )
                await uow.commit()

            async with SqlAlchemyUnitOfWork(factory()) as uow:
                repo = SqlAlchemyEmployeeExtendedRepository(uow.session)
                docs = await repo.list_documents(emp_id)
                assert len(docs) == 1
                assert docs[0].created_by == actor_id

            # 3. CHECK (size_bytes > 0) constraint enforced by PostgreSQL
            with pytest.raises(IntegrityError):
                async with SqlAlchemyUnitOfWork(factory()) as uow:
                    repo = SqlAlchemyEmployeeExtendedRepository(uow.session)
                    await repo.save_document(
                        EmployeeDocument(
                            id=uuid4(),
                            employee_id=emp_id,
                            document_type="identity",
                            original_filename="zero.pdf",
                            storage_key=f"employees/{emp_id}/{uuid4().hex}.pdf",
                            mime_type="application/pdf",
                            size_bytes=0,
                            sha256_checksum=hashlib.sha256(b"").hexdigest(),
                            is_archived=False,
                            created_at=now,
                            created_by=actor_id,
                            updated_at=now,
                        )
                    )
                    await uow.commit()

            # 4. UNIQUE (storage_key) constraint enforced by PostgreSQL
            with pytest.raises(IntegrityError):
                async with SqlAlchemyUnitOfWork(factory()) as uow:
                    repo = SqlAlchemyEmployeeExtendedRepository(uow.session)
                    await repo.save_document(
                        EmployeeDocument(
                            id=uuid4(),
                            employee_id=emp_id,
                            document_type="identity",
                            original_filename="dup.pdf",
                            storage_key=storage_key,
                            mime_type="application/pdf",
                            size_bytes=512,
                            sha256_checksum=hashlib.sha256(b"dup").hexdigest(),
                            is_archived=False,
                            created_at=now,
                            created_by=actor_id,
                            updated_at=now,
                        )
                    )
                    await uow.commit()

            # 5. History JSON persistence + rollback leaves no row
            async with SqlAlchemyUnitOfWork(factory()) as uow:
                repo = SqlAlchemyEmployeeExtendedRepository(uow.session)
                await repo.append_history(
                    EmployeeEmploymentHistory(
                        id=uuid4(),
                        employee_id=emp_id,
                        event_type="confirmed",
                        previous_data={"status": "probation"},
                        new_data={"status": "confirmed"},
                        effective_date=date(2026, 7, 1),
                        reason="Completed probation",
                        changed_by=actor_id,
                        created_at=now,
                    )
                )
                await uow.commit()

            async with SqlAlchemyUnitOfWork(factory()) as uow:
                repo = SqlAlchemyEmployeeExtendedRepository(uow.session)
                await repo.append_history(
                    EmployeeEmploymentHistory(
                        id=uuid4(),
                        employee_id=emp_id,
                        event_type="should_rollback",
                        previous_data=None,
                        new_data={"status": "rolled_back"},
                        effective_date=date(2026, 8, 1),
                        reason="Rollback test",
                        changed_by=actor_id,
                        created_at=now,
                    )
                )
                await uow.rollback()

            async with SqlAlchemyUnitOfWork(factory()) as uow:
                repo = SqlAlchemyEmployeeExtendedRepository(uow.session)
                hist = await repo.list_history(emp_id)
                assert [h.event_type for h in hist] == ["confirmed"]
                assert hist[0].new_data == {"status": "confirmed"}

            # 6. Bank account encryption + ON DELETE RESTRICT on employee
            async with SqlAlchemyUnitOfWork(factory()) as uow:
                repo = SqlAlchemyEmployeeExtendedRepository(uow.session)
                await repo.save_bank_account(
                    EmployeeBankAccount(
                        id=uuid4(),
                        employee_id=emp_id,
                        account_holder_name="PG Tester",
                        bank_name="HDFC Bank",
                        account_number_masked=mask_bank_account(raw_acct),
                        account_number_encrypted=encrypt_sensitive_value(raw_acct),
                        ifsc_code="HDFC0001234",
                        bank_branch="Lucknow",
                        is_primary=True,
                        is_active=True,
                        created_at=now,
                        updated_at=now,
                    )
                )
                await uow.commit()

            with pytest.raises(IntegrityError):
                async with SqlAlchemyUnitOfWork(factory()) as uow:
                    await uow.session.execute(
                        delete(EmployeeModel).where(EmployeeModel.id == emp_id)
                    )
                    await uow.commit()
        finally:
            await _cleanup_employee(factory, emp_id, comp_id, br_id)
            await engine.dispose()

    asyncio.run(_run())


def test_postgres_e2_concurrent_primary_bank_and_identity_upsert(
    monkeypatch: pytest.MonkeyPatch,
):
    url = _validated_url()
    monkeypatch.setenv("FIELD_ENCRYPTION_KEY", Fernet.generate_key().decode("ascii"))

    async def _run() -> None:
        engine, factory = _make_engine_and_factory(url)
        emp_id, comp_id, br_id = await _ensure_company_branch_and_employee(factory)
        now = datetime.now(UTC)
        try:
            # Concurrent identity upserts (L-1): all succeed, single row remains
            async def _upsert_identity(i: int) -> None:
                async with SqlAlchemyUnitOfWork(factory()) as uow:
                    repo = SqlAlchemyEmployeeExtendedRepository(uow.session)
                    aadhaar = f"12345678901{i % 10}"
                    await repo.upsert_identity(
                        EmployeeIdentity(
                            id=uuid4(),
                            employee_id=emp_id,
                            aadhaar_masked=mask_aadhaar(aadhaar),
                            aadhaar_encrypted=encrypt_sensitive_value(aadhaar),
                            pan_masked="XXXXX1234F",
                            pan_encrypted=encrypt_sensitive_value("ABCDE1234F"),
                            verified_at=None,
                            verified_by=None,
                            created_at=now,
                            updated_at=now,
                        )
                    )
                    await uow.commit()

            await asyncio.gather(*[_upsert_identity(i) for i in range(5)])
            async with SqlAlchemyUnitOfWork(factory()) as uow:
                count_id = len(
                    (
                        await uow.session.scalars(
                            select(EmployeeIdentityModel).where(
                                EmployeeIdentityModel.employee_id == emp_id
                            )
                        )
                    ).all()
                )
                assert count_id == 1

            # Concurrent primary bank accounts (H-2): all succeed, exactly 1 primary remains
            async def _add_primary(i: int) -> None:
                async with SqlAlchemyUnitOfWork(factory()) as uow:
                    repo = SqlAlchemyEmployeeExtendedRepository(uow.session)
                    acct = f"1000000000{i:04d}"
                    await repo.save_bank_account(
                        EmployeeBankAccount(
                            id=uuid4(),
                            employee_id=emp_id,
                            account_holder_name="PG Tester",
                            bank_name=f"Bank {i}",
                            account_number_masked=mask_bank_account(acct),
                            account_number_encrypted=encrypt_sensitive_value(acct),
                            ifsc_code="HDFC0001234",
                            bank_branch=None,
                            is_primary=True,
                            is_active=True,
                            created_at=now,
                            updated_at=now,
                        )
                    )
                    await uow.commit()

            await asyncio.gather(*[_add_primary(i) for i in range(5)])
            async with SqlAlchemyUnitOfWork(factory()) as uow:
                repo = SqlAlchemyEmployeeExtendedRepository(uow.session)
                accounts = await repo.list_bank_accounts(emp_id)
                assert len(accounts) == 5
                assert sum(1 for a in accounts if a.is_primary) == 1
        finally:
            await _cleanup_employee(factory, emp_id, comp_id, br_id)
            await engine.dispose()

    asyncio.run(_run())
