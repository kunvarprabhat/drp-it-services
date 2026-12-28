from dataclasses import dataclass
from datetime import UTC, datetime
from enum import StrEnum
from uuid import UUID, uuid4

from drp.core.exceptions import DomainError


class RoleScopeType(StrEnum):
    COMPANY = "company"
    BRANCH = "branch"
    DEPARTMENT = "department"


@dataclass(frozen=True, slots=True)
class Permission:
    id: UUID
    code: str
    resource: str
    action: str
    description: str | None
    created_at: datetime
    updated_at: datetime

    @classmethod
    def create(cls, *, code: str, description: str | None = None) -> "Permission":
        cleaned = code.strip().lower()
        if ":" not in cleaned:
            raise DomainError("Permission code must follow 'resource:action' format.")
        resource, action = cleaned.split(":", 1)
        if not resource or not action:
            raise DomainError("Permission resource and action cannot be empty.")
        now = datetime.now(UTC)
        return cls(
            id=uuid4(),
            code=cleaned,
            resource=resource,
            action=action,
            description=description.strip() if description else None,
            created_at=now,
            updated_at=now,
        )


@dataclass(frozen=True, slots=True)
class Role:
    id: UUID
    code: str
    name: str
    description: str | None
    scope_type: RoleScopeType
    is_system: bool
    is_active: bool
    created_at: datetime
    updated_at: datetime

    @classmethod
    def create(
        cls,
        *,
        code: str,
        name: str,
        scope_type: RoleScopeType = RoleScopeType.BRANCH,
        description: str | None = None,
        is_system: bool = False,
    ) -> "Role":
        cleaned_code = code.strip().lower()
        cleaned_name = name.strip()
        if not cleaned_code or not cleaned_name:
            raise DomainError("Role code and name cannot be empty.")
        now = datetime.now(UTC)
        return cls(
            id=uuid4(),
            code=cleaned_code,
            name=cleaned_name,
            description=description.strip() if description else None,
            scope_type=scope_type,
            is_system=is_system,
            is_active=True,
            created_at=now,
            updated_at=now,
        )


@dataclass(frozen=True, slots=True)
class UserRoleAssignment:
    id: UUID
    user_id: UUID
    role_id: UUID
    scope_type: RoleScopeType
    scope_id: UUID | None
    created_at: datetime


@dataclass(frozen=True, slots=True)
class UserBranchAccess:
    id: UUID
    user_id: UUID
    branch_id: UUID
    is_default: bool
    can_manage: bool
    created_at: datetime
