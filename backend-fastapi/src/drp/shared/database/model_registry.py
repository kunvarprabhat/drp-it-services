"""Central SQLAlchemy ORM model registry for Alembic autogenerate."""

from drp.modules.access_control.infrastructure.models.rbac_model import (  # noqa: F401
    PermissionModel,
    RoleModel,
    RolePermissionModel,
    UserBranchAccessModel,
    UserRoleModel,
)
from drp.modules.audit.infrastructure.models.audit_model import AuditLogModel  # noqa: F401
from drp.modules.auth.infrastructure.models.auth_model import (  # noqa: F401
    RefreshTokenModel,
    UserModel,
)
from drp.modules.employees.infrastructure.models.employee_model import (  # noqa: F401
    EmployeeModel,
)
from drp.modules.geography.infrastructure.models.geography_model import (  # noqa: F401
    CityModel,
    CountryModel,
    StateModel,
)
from drp.modules.organization.infrastructure.models.organization_model import (  # noqa: F401
    BranchModel,
    CompanyModel,
    DepartmentModel,
    DesignationModel,
)
from drp.modules.website.infrastructure.models.inquiry_model import (  # noqa: F401
    ContactInquiryModel,
    NewsletterSubscriberModel,
)
from drp.shared.database.base import Base

__all__ = [
    "AuditLogModel",
    "Base",
    "BranchModel",
    "CityModel",
    "CompanyModel",
    "ContactInquiryModel",
    "CountryModel",
    "DepartmentModel",
    "DesignationModel",
    "EmployeeModel",
    "NewsletterSubscriberModel",
    "PermissionModel",
    "RefreshTokenModel",
    "RoleModel",
    "RolePermissionModel",
    "StateModel",
    "UserBranchAccessModel",
    "UserModel",
    "UserRoleModel",
]
