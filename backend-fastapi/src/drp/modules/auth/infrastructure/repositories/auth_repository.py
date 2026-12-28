from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import exists, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from drp.modules.auth.domain.auth_user import AuthUser, RefreshToken
from drp.modules.auth.infrastructure.models.auth_model import (
    RefreshTokenModel,
    UserModel,
)


def _to_user(m: UserModel) -> AuthUser:
    return AuthUser(
        id=m.id,
        employee_id=m.employee_id,
        email=m.email,
        password_hash=m.password_hash,
        is_active=m.is_active,
        is_company_admin=m.is_company_admin,
        last_login_at=m.last_login_at,
        password_changed_at=m.password_changed_at,
        created_at=m.created_at,
        created_by=m.created_by,
        updated_at=m.updated_at,
        updated_by=m.updated_by,
    )


def _to_token(m: RefreshTokenModel) -> RefreshToken:
    return RefreshToken(
        id=m.id,
        user_id=m.user_id,
        token_hash=m.token_hash,
        jti=m.jti,
        family_id=m.family_id,
        expires_at=m.expires_at,
        revoked_at=m.revoked_at,
        created_at=m.created_at,
        replaced_by_token_id=m.replaced_by_token_id,
    )


class InMemoryAuthRepository:
    def __init__(self) -> None:
        self._users: dict[UUID, AuthUser] = {}
        self._tokens: dict[UUID, RefreshToken] = {}

    async def get_user_by_id(self, user_id: UUID) -> AuthUser | None:
        return self._users.get(user_id)

    async def get_user_by_email(self, email: str) -> AuthUser | None:
        cleaned = email.strip().lower()
        return next((u for u in self._users.values() if u.email == cleaned), None)

    async def get_user_by_employee_id(self, employee_id: UUID) -> AuthUser | None:
        return next((u for u in self._users.values() if u.employee_id == employee_id), None)

    async def list_users(
        self,
        *,
        offset: int,
        limit: int,
        search: str | None = None,
        is_active: bool | None = None,
        branch_id: UUID | None = None,
        user_ids: set[UUID] | None = None,
    ) -> list[AuthUser]:
        term = search.strip().lower() if search and search.strip() else None
        items = [
            u
            for u in self._users.values()
            if (is_active is None or u.is_active is is_active)
            and (term is None or term in u.email.lower())
            and (user_ids is None or u.id in user_ids)
        ]
        items.sort(key=lambda u: u.email)
        return items[offset : offset + limit]

    async def count_users(
        self,
        *,
        search: str | None = None,
        is_active: bool | None = None,
        branch_id: UUID | None = None,
        user_ids: set[UUID] | None = None,
    ) -> int:
        term = search.strip().lower() if search and search.strip() else None
        return sum(
            1
            for u in self._users.values()
            if (is_active is None or u.is_active is is_active)
            and (term is None or term in u.email.lower())
            and (user_ids is None or u.id in user_ids)
        )

    async def save_user(self, user: AuthUser) -> AuthUser:
        self._users[user.id] = user
        return user

    async def update_user(self, user: AuthUser) -> AuthUser:
        self._users[user.id] = user
        return user

    async def save_refresh_token(self, token: RefreshToken) -> RefreshToken:
        self._tokens[token.id] = token
        return token

    async def get_refresh_token_by_hash(
        self, token_hash: str, *, for_update: bool = False
    ) -> RefreshToken | None:
        return next((t for t in self._tokens.values() if t.token_hash == token_hash), None)

    async def update_refresh_token(self, token: RefreshToken) -> RefreshToken:
        self._tokens[token.id] = token
        return token

    async def revoke_token_family(self, family_id: UUID) -> None:
        now = datetime.now(UTC)
        for tid, tok in list(self._tokens.items()):
            if tok.family_id == family_id and tok.revoked_at is None:
                self._tokens[tid] = RefreshToken(
                    id=tok.id,
                    user_id=tok.user_id,
                    token_hash=tok.token_hash,
                    jti=tok.jti,
                    family_id=tok.family_id,
                    expires_at=tok.expires_at,
                    revoked_at=now,
                    created_at=tok.created_at,
                    replaced_by_token_id=tok.replaced_by_token_id,
                )

    async def revoke_all_user_tokens(self, user_id: UUID) -> None:
        now = datetime.now(UTC)
        for tid, tok in list(self._tokens.items()):
            if tok.user_id == user_id and tok.revoked_at is None:
                self._tokens[tid] = RefreshToken(
                    id=tok.id,
                    user_id=tok.user_id,
                    token_hash=tok.token_hash,
                    jti=tok.jti,
                    family_id=tok.family_id,
                    expires_at=tok.expires_at,
                    revoked_at=now,
                    created_at=tok.created_at,
                    replaced_by_token_id=tok.replaced_by_token_id,
                )


class SqlAlchemyAuthRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_user_by_id(self, user_id: UUID) -> AuthUser | None:
        row = await self._session.get(UserModel, user_id)
        return _to_user(row) if row is not None else None

    async def get_user_by_email(self, email: str) -> AuthUser | None:
        row = await self._session.scalar(
            select(UserModel).where(UserModel.email == email.strip().lower())
        )
        return _to_user(row) if row is not None else None

    async def get_user_by_employee_id(self, employee_id: UUID) -> AuthUser | None:
        row = await self._session.scalar(
            select(UserModel).where(UserModel.employee_id == employee_id)
        )
        return _to_user(row) if row is not None else None

    def _apply_user_filters(
        self,
        stmt,
        *,
        search: str | None = None,
        is_active: bool | None = None,
        branch_id: UUID | None = None,
    ):
        if is_active is not None:
            stmt = stmt.where(UserModel.is_active.is_(is_active))
        if search and search.strip():
            pattern = f"%{search.strip()}%"
            stmt = stmt.where(UserModel.email.ilike(pattern))
        if branch_id is not None:
            from drp.modules.access_control.infrastructure.models.rbac_model import (
                UserBranchAccessModel,
            )

            stmt = stmt.where(
                exists().where(
                    UserBranchAccessModel.user_id == UserModel.id,
                    UserBranchAccessModel.branch_id == branch_id,
                )
            )
        return stmt

    async def list_users(
        self,
        *,
        offset: int,
        limit: int,
        search: str | None = None,
        is_active: bool | None = None,
        branch_id: UUID | None = None,
    ) -> list[AuthUser]:
        stmt = self._apply_user_filters(
            select(UserModel),
            search=search,
            is_active=is_active,
            branch_id=branch_id,
        )
        rows = (
            await self._session.scalars(
                stmt.order_by(UserModel.email).offset(offset).limit(limit)
            )
        ).all()
        return [_to_user(r) for r in rows]

    async def count_users(
        self,
        *,
        search: str | None = None,
        is_active: bool | None = None,
        branch_id: UUID | None = None,
    ) -> int:
        stmt = self._apply_user_filters(
            select(func.count()).select_from(UserModel),
            search=search,
            is_active=is_active,
            branch_id=branch_id,
        )
        return int((await self._session.scalar(stmt)) or 0)

    async def save_user(self, user: AuthUser) -> AuthUser:
        row = UserModel(
            id=user.id,
            employee_id=user.employee_id,
            email=user.email,
            password_hash=user.password_hash,
            is_active=user.is_active,
            is_company_admin=user.is_company_admin,
            last_login_at=user.last_login_at,
            password_changed_at=user.password_changed_at,
        )
        self._session.add(row)
        await self._session.flush()
        return _to_user(row)

    async def update_user(self, user: AuthUser) -> AuthUser:
        row = await self._session.get(UserModel, user.id)
        assert row is not None
        row.email = user.email
        row.employee_id = user.employee_id
        row.password_hash = user.password_hash
        row.is_active = user.is_active
        row.is_company_admin = user.is_company_admin
        row.last_login_at = user.last_login_at
        row.password_changed_at = user.password_changed_at
        await self._session.flush()
        return _to_user(row)

    async def save_refresh_token(self, token: RefreshToken) -> RefreshToken:
        row = RefreshTokenModel(
            id=token.id,
            user_id=token.user_id,
            token_hash=token.token_hash,
            jti=token.jti,
            family_id=token.family_id,
            expires_at=token.expires_at,
            revoked_at=token.revoked_at,
            replaced_by_token_id=token.replaced_by_token_id,
        )
        self._session.add(row)
        await self._session.flush()
        return _to_token(row)

    async def get_refresh_token_by_hash(
        self, token_hash: str, *, for_update: bool = False
    ) -> RefreshToken | None:
        stmt = select(RefreshTokenModel).where(RefreshTokenModel.token_hash == token_hash)
        if for_update:
            stmt = stmt.with_for_update()
        row = await self._session.scalar(stmt)
        return _to_token(row) if row is not None else None

    async def update_refresh_token(self, token: RefreshToken) -> RefreshToken:
        row = await self._session.get(RefreshTokenModel, token.id)
        assert row is not None
        row.revoked_at = token.revoked_at
        row.replaced_by_token_id = token.replaced_by_token_id
        await self._session.flush()
        return _to_token(row)

    async def revoke_token_family(self, family_id: UUID) -> None:
        await self._session.execute(
            update(RefreshTokenModel)
            .where(
                RefreshTokenModel.family_id == family_id,
                RefreshTokenModel.revoked_at.is_(None),
            )
            .values(revoked_at=datetime.now(UTC))
        )

    async def revoke_all_user_tokens(self, user_id: UUID) -> None:
        await self._session.execute(
            update(RefreshTokenModel)
            .where(
                RefreshTokenModel.user_id == user_id,
                RefreshTokenModel.revoked_at.is_(None),
            )
            .values(revoked_at=datetime.now(UTC))
        )
