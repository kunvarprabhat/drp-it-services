from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from drp.modules.organization.domain.entities.organization import (
    Branch,
    Company,
    Department,
    Designation,
)
from drp.modules.organization.infrastructure.models.organization_model import (
    BranchModel,
    CompanyModel,
    DepartmentModel,
    DesignationModel,
)


def _to_company(m: CompanyModel) -> Company:
    return Company(
        id=m.id,
        code=m.code,
        name=m.name,
        legal_name=m.legal_name,
        email=m.email,
        phone=m.phone,
        website=m.website,
        tax_id=m.tax_id,
        is_active=m.is_active,
        created_at=m.created_at,
        updated_at=m.updated_at,
    )


def _to_branch(m: BranchModel) -> Branch:
    return Branch(
        id=m.id,
        company_id=m.company_id,
        code=m.code,
        name=m.name,
        is_head_office=m.is_head_office,
        email=m.email,
        phone=m.phone,
        address_line1=m.address_line1,
        city=m.city,
        state=m.state,
        country=m.country,
        postal_code=m.postal_code,
        timezone=m.timezone,
        is_active=m.is_active,
        created_at=m.created_at,
        updated_at=m.updated_at,
    )


def _to_department(m: DepartmentModel) -> Department:
    return Department(
        id=m.id,
        company_id=m.company_id,
        branch_id=m.branch_id,
        parent_department_id=m.parent_department_id,
        code=m.code,
        name=m.name,
        is_active=m.is_active,
        created_at=m.created_at,
        updated_at=m.updated_at,
    )


def _to_designation(m: DesignationModel) -> Designation:
    return Designation(
        id=m.id,
        company_id=m.company_id,
        code=m.code,
        title=m.title,
        level=m.level,
        is_active=m.is_active,
        created_at=m.created_at,
        updated_at=m.updated_at,
    )


class InMemoryOrganizationRepository:
    """In-memory organization repository for unit tests and DB-less dev."""

    def __init__(self) -> None:
        self._company: Company | None = None
        self._branches: dict[UUID, Branch] = {}
        self._departments: dict[UUID, Department] = {}
        self._designations: dict[UUID, Designation] = {}

    # Company
    async def get_company(self) -> Company | None:
        return self._company

    async def save_company(self, company: Company) -> Company:
        self._company = company
        return company

    async def update_company(self, company: Company) -> Company:
        self._company = company
        return company

    # Branch
    def _filter_branches(
        self,
        *,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> list[Branch]:
        effective_active = is_active if is_active is not None else (True if active_only else None)
        term = search.strip().lower() if search and search.strip() else None
        items = [
            b
            for b in self._branches.values()
            if (effective_active is None or b.is_active is effective_active)
            and (
                term is None
                or term in b.code.lower()
                or term in b.name.lower()
                or (b.city is not None and term in b.city.lower())
            )
        ]
        items.sort(key=lambda b: (not b.is_head_office, b.code))
        return items

    async def list_branches(
        self,
        *,
        offset: int,
        limit: int,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> list[Branch]:
        return self._filter_branches(
            active_only=active_only, search=search, is_active=is_active
        )[offset : offset + limit]

    async def count_branches(
        self,
        *,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> int:
        return len(
            self._filter_branches(
                active_only=active_only, search=search, is_active=is_active
            )
        )

    async def get_branch_by_id(self, branch_id: UUID) -> Branch | None:
        return self._branches.get(branch_id)

    async def get_branch_by_code(self, code: str) -> Branch | None:
        normalized = code.strip().upper()
        return next((b for b in self._branches.values() if b.code == normalized), None)

    async def get_head_office(self, company_id: UUID) -> Branch | None:
        return next(
            (
                b
                for b in self._branches.values()
                if b.company_id == company_id and b.is_head_office and b.is_active
            ),
            None,
        )

    async def save_branch(self, branch: Branch) -> Branch:
        self._branches[branch.id] = branch
        return branch

    async def update_branch(self, branch: Branch) -> Branch:
        self._branches[branch.id] = branch
        return branch

    async def is_branch_referenced(self, branch_id: UUID) -> bool:
        return any(d.branch_id == branch_id and d.is_active for d in self._departments.values())

    # Department
    def _filter_departments(
        self,
        *,
        branch_id: UUID | None = None,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> list[Department]:
        effective_active = is_active if is_active is not None else (True if active_only else None)
        term = search.strip().lower() if search and search.strip() else None
        items = [
            d
            for d in self._departments.values()
            if (branch_id is None or d.branch_id == branch_id)
            and (effective_active is None or d.is_active is effective_active)
            and (term is None or term in d.code.lower() or term in d.name.lower())
        ]
        items.sort(key=lambda d: d.code)
        return items

    async def list_departments(
        self,
        *,
        offset: int,
        limit: int,
        branch_id: UUID | None = None,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> list[Department]:
        return self._filter_departments(
            branch_id=branch_id,
            active_only=active_only,
            search=search,
            is_active=is_active,
        )[offset : offset + limit]

    async def count_departments(
        self,
        *,
        branch_id: UUID | None = None,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> int:
        return len(
            self._filter_departments(
                branch_id=branch_id,
                active_only=active_only,
                search=search,
                is_active=is_active,
            )
        )

    async def get_department_by_id(self, department_id: UUID) -> Department | None:
        return self._departments.get(department_id)

    async def get_department_by_code(
        self, company_id: UUID, code: str
    ) -> Department | None:
        normalized = code.strip().upper()
        return next(
            (
                d
                for d in self._departments.values()
                if d.company_id == company_id and d.code == normalized
            ),
            None,
        )

    async def save_department(self, department: Department) -> Department:
        self._departments[department.id] = department
        return department

    async def update_department(self, department: Department) -> Department:
        self._departments[department.id] = department
        return department

    async def is_department_referenced(self, department_id: UUID) -> bool:
        return any(
            d.parent_department_id == department_id and d.is_active
            for d in self._departments.values()
        )

    # Designation
    def _filter_designations(
        self,
        *,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> list[Designation]:
        effective_active = is_active if is_active is not None else (True if active_only else None)
        term = search.strip().lower() if search and search.strip() else None
        items = [
            d
            for d in self._designations.values()
            if (effective_active is None or d.is_active is effective_active)
            and (term is None or term in d.code.lower() or term in d.title.lower())
        ]
        items.sort(key=lambda d: (d.level, d.code))
        return items

    async def list_designations(
        self,
        *,
        offset: int,
        limit: int,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> list[Designation]:
        return self._filter_designations(
            active_only=active_only, search=search, is_active=is_active
        )[offset : offset + limit]

    async def count_designations(
        self,
        *,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> int:
        return len(
            self._filter_designations(
                active_only=active_only, search=search, is_active=is_active
            )
        )

    async def get_designation_by_id(self, designation_id: UUID) -> Designation | None:
        return self._designations.get(designation_id)

    async def get_designation_by_code(
        self, company_id: UUID, code: str
    ) -> Designation | None:
        normalized = code.strip().upper()
        return next(
            (
                d
                for d in self._designations.values()
                if d.company_id == company_id and d.code == normalized
            ),
            None,
        )

    async def save_designation(self, designation: Designation) -> Designation:
        self._designations[designation.id] = designation
        return designation

    async def update_designation(self, designation: Designation) -> Designation:
        self._designations[designation.id] = designation
        return designation


class SqlAlchemyOrganizationRepository:
    """Async SQLAlchemy repository for single-company organization tables."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    # Company
    async def get_company(self) -> Company | None:
        row = await self._session.scalar(select(CompanyModel).limit(1))
        return _to_company(row) if row is not None else None

    async def save_company(self, company: Company) -> Company:
        row = CompanyModel(
            id=company.id,
            code=company.code,
            name=company.name,
            legal_name=company.legal_name,
            email=company.email,
            phone=company.phone,
            website=company.website,
            tax_id=company.tax_id,
            is_active=company.is_active,
        )
        self._session.add(row)
        await self._session.flush()
        return _to_company(row)

    async def update_company(self, company: Company) -> Company:
        row = await self._session.get(CompanyModel, company.id)
        assert row is not None
        row.name = company.name
        row.legal_name = company.legal_name
        row.email = company.email
        row.phone = company.phone
        row.website = company.website
        row.tax_id = company.tax_id
        row.is_active = company.is_active
        await self._session.flush()
        return _to_company(row)

    # Branch
    def _apply_branch_filters(
        self,
        stmt,
        *,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ):
        effective_active = is_active if is_active is not None else (True if active_only else None)
        if effective_active is not None:
            stmt = stmt.where(BranchModel.is_active.is_(effective_active))
        if search and search.strip():
            pattern = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    BranchModel.code.ilike(pattern),
                    BranchModel.name.ilike(pattern),
                    BranchModel.city.ilike(pattern),
                )
            )
        return stmt

    async def list_branches(
        self,
        *,
        offset: int,
        limit: int,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> list[Branch]:
        stmt = self._apply_branch_filters(
            select(BranchModel),
            active_only=active_only,
            search=search,
            is_active=is_active,
        )
        stmt = stmt.order_by(BranchModel.is_head_office.desc(), BranchModel.code).offset(
            offset
        ).limit(limit)
        rows = (await self._session.scalars(stmt)).all()
        return [_to_branch(r) for r in rows]

    async def count_branches(
        self,
        *,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> int:
        stmt = self._apply_branch_filters(
            select(func.count()).select_from(BranchModel),
            active_only=active_only,
            search=search,
            is_active=is_active,
        )
        return int((await self._session.scalar(stmt)) or 0)

    async def get_branch_by_id(self, branch_id: UUID) -> Branch | None:
        row = await self._session.get(BranchModel, branch_id)
        return _to_branch(row) if row is not None else None

    async def get_branch_by_code(self, code: str) -> Branch | None:
        row = await self._session.scalar(
            select(BranchModel).where(BranchModel.code == code.strip().upper())
        )
        return _to_branch(row) if row is not None else None

    async def get_head_office(self, company_id: UUID) -> Branch | None:
        row = await self._session.scalar(
            select(BranchModel).where(
                BranchModel.company_id == company_id,
                BranchModel.is_head_office.is_(True),
                BranchModel.is_active.is_(True),
            )
        )
        return _to_branch(row) if row is not None else None

    async def save_branch(self, branch: Branch) -> Branch:
        row = BranchModel(
            id=branch.id,
            company_id=branch.company_id,
            code=branch.code,
            name=branch.name,
            is_head_office=branch.is_head_office,
            email=branch.email,
            phone=branch.phone,
            address_line1=branch.address_line1,
            city=branch.city,
            state=branch.state,
            country=branch.country,
            postal_code=branch.postal_code,
            timezone=branch.timezone,
            is_active=branch.is_active,
        )
        self._session.add(row)
        await self._session.flush()
        return _to_branch(row)

    async def update_branch(self, branch: Branch) -> Branch:
        row = await self._session.get(BranchModel, branch.id)
        assert row is not None
        row.name = branch.name
        row.is_head_office = branch.is_head_office
        row.email = branch.email
        row.phone = branch.phone
        row.address_line1 = branch.address_line1
        row.city = branch.city
        row.state = branch.state
        row.country = branch.country
        row.postal_code = branch.postal_code
        row.timezone = branch.timezone
        row.is_active = branch.is_active
        await self._session.flush()
        return _to_branch(row)

    async def is_branch_referenced(self, branch_id: UUID) -> bool:
        count = await self._session.scalar(
            select(func.count())
            .select_from(DepartmentModel)
            .where(DepartmentModel.branch_id == branch_id, DepartmentModel.is_active.is_(True))
        )
        return bool(count and count > 0)

    # Department
    def _apply_department_filters(
        self,
        stmt,
        *,
        branch_id: UUID | None = None,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ):
        if branch_id is not None:
            stmt = stmt.where(DepartmentModel.branch_id == branch_id)
        effective_active = is_active if is_active is not None else (True if active_only else None)
        if effective_active is not None:
            stmt = stmt.where(DepartmentModel.is_active.is_(effective_active))
        if search and search.strip():
            pattern = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    DepartmentModel.code.ilike(pattern),
                    DepartmentModel.name.ilike(pattern),
                )
            )
        return stmt

    async def list_departments(
        self,
        *,
        offset: int,
        limit: int,
        branch_id: UUID | None = None,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> list[Department]:
        stmt = self._apply_department_filters(
            select(DepartmentModel),
            branch_id=branch_id,
            active_only=active_only,
            search=search,
            is_active=is_active,
        )
        stmt = stmt.order_by(DepartmentModel.code).offset(offset).limit(limit)
        rows = (await self._session.scalars(stmt)).all()
        return [_to_department(r) for r in rows]

    async def count_departments(
        self,
        *,
        branch_id: UUID | None = None,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> int:
        stmt = self._apply_department_filters(
            select(func.count()).select_from(DepartmentModel),
            branch_id=branch_id,
            active_only=active_only,
            search=search,
            is_active=is_active,
        )
        return int((await self._session.scalar(stmt)) or 0)

    async def get_department_by_id(self, department_id: UUID) -> Department | None:
        row = await self._session.get(DepartmentModel, department_id)
        return _to_department(row) if row is not None else None

    async def get_department_by_code(
        self, company_id: UUID, code: str
    ) -> Department | None:
        row = await self._session.scalar(
            select(DepartmentModel).where(
                DepartmentModel.company_id == company_id,
                DepartmentModel.code == code.strip().upper(),
            )
        )
        return _to_department(row) if row is not None else None

    async def save_department(self, department: Department) -> Department:
        row = DepartmentModel(
            id=department.id,
            company_id=department.company_id,
            branch_id=department.branch_id,
            parent_department_id=department.parent_department_id,
            code=department.code,
            name=department.name,
            is_active=department.is_active,
        )
        self._session.add(row)
        await self._session.flush()
        return _to_department(row)

    async def update_department(self, department: Department) -> Department:
        row = await self._session.get(DepartmentModel, department.id)
        assert row is not None
        row.name = department.name
        row.branch_id = department.branch_id
        row.parent_department_id = department.parent_department_id
        row.is_active = department.is_active
        await self._session.flush()
        return _to_department(row)

    async def is_department_referenced(self, department_id: UUID) -> bool:
        count = await self._session.scalar(
            select(func.count())
            .select_from(DepartmentModel)
            .where(
                DepartmentModel.parent_department_id == department_id,
                DepartmentModel.is_active.is_(True),
            )
        )
        return bool(count and count > 0)

    # Designation
    def _apply_designation_filters(
        self,
        stmt,
        *,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ):
        effective_active = is_active if is_active is not None else (True if active_only else None)
        if effective_active is not None:
            stmt = stmt.where(DesignationModel.is_active.is_(effective_active))
        if search and search.strip():
            pattern = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    DesignationModel.code.ilike(pattern),
                    DesignationModel.title.ilike(pattern),
                )
            )
        return stmt

    async def list_designations(
        self,
        *,
        offset: int,
        limit: int,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> list[Designation]:
        stmt = self._apply_designation_filters(
            select(DesignationModel),
            active_only=active_only,
            search=search,
            is_active=is_active,
        )
        stmt = (
            stmt.order_by(DesignationModel.level, DesignationModel.code)
            .offset(offset)
            .limit(limit)
        )
        rows = (await self._session.scalars(stmt)).all()
        return [_to_designation(r) for r in rows]

    async def count_designations(
        self,
        *,
        active_only: bool = False,
        search: str | None = None,
        is_active: bool | None = None,
    ) -> int:
        stmt = self._apply_designation_filters(
            select(func.count()).select_from(DesignationModel),
            active_only=active_only,
            search=search,
            is_active=is_active,
        )
        return int((await self._session.scalar(stmt)) or 0)

    async def get_designation_by_id(self, designation_id: UUID) -> Designation | None:
        row = await self._session.get(DesignationModel, designation_id)
        return _to_designation(row) if row is not None else None

    async def get_designation_by_code(
        self, company_id: UUID, code: str
    ) -> Designation | None:
        row = await self._session.scalar(
            select(DesignationModel).where(
                DesignationModel.company_id == company_id,
                DesignationModel.code == code.strip().upper(),
            )
        )
        return _to_designation(row) if row is not None else None

    async def save_designation(self, designation: Designation) -> Designation:
        row = DesignationModel(
            id=designation.id,
            company_id=designation.company_id,
            code=designation.code,
            title=designation.title,
            level=designation.level,
            is_active=designation.is_active,
        )
        self._session.add(row)
        await self._session.flush()
        return _to_designation(row)

    async def update_designation(self, designation: Designation) -> Designation:
        row = await self._session.get(DesignationModel, designation.id)
        assert row is not None
        row.title = designation.title
        row.level = designation.level
        row.is_active = designation.is_active
        await self._session.flush()
        return _to_designation(row)
