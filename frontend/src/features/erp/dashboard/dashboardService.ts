import { erpFetch } from '../api/erpClient.ts';
import type { ApiEnvelope, AuthMe } from '../auth/types.ts';
import type {
  AuditLogDto,
  CompanyDto,
  DashboardData,
  DashboardMetricValue,
  EmployeeDto,
  PaginatedDto,
  UserDto,
} from './types.ts';

function can(
  user: Pick<AuthMe, 'is_company_admin' | 'permissions'>,
  permission: string
): boolean {
  return user.is_company_admin || user.permissions.includes(permission);
}

export function computeActiveUsersMetric(
  page: PaginatedDto<UserDto>
): DashboardMetricValue {
  if (page.total <= page.items.length) {
    return {
      value: page.items.filter((u) => u.is_active).length,
      state: 'ok',
      note: `${page.total} total user accounts`,
    };
  }
  return {
    value: null,
    state: 'unavailable',
    note: `${page.total} total users (active filter requires backend support >100)`,
  };
}

function toErrorMessage(reason: unknown): string {
  return reason instanceof Error ? reason.message : 'Failed to load data.';
}

export async function fetchDashboardData(params: {
  user: Pick<AuthMe, 'is_company_admin' | 'permissions'>;
  branchId: string | null;
}): Promise<DashboardData> {
  const { user, branchId } = params;
  const effectiveBranch = branchId && branchId !== 'ALL' ? branchId : null;
  const branchQuery = effectiveBranch
    ? `&branch_id=${encodeURIComponent(effectiveBranch)}`
    : '';

  const allowCompany = can(user, 'company:read');
  const allowBranches = can(user, 'branches:read');
  const allowEmployees = can(user, 'employees:read');
  const allowUsers = can(user, 'users:read');
  const allowAudit = can(user, 'audit:read');

  const [
    companyRes,
    branchesRes,
    employeesRes,
    activeEmployeesRes,
    usersRes,
    auditRes,
  ] = await Promise.allSettled([
    allowCompany
      ? erpFetch<ApiEnvelope<CompanyDto>>('/erp/company', { method: 'GET' })
      : Promise.resolve(null),
    allowBranches
      ? erpFetch<ApiEnvelope<PaginatedDto<unknown>>>(
          '/branches?page=1&page_size=1&active_only=true',
          { method: 'GET' }
        )
      : Promise.resolve(null),
    allowEmployees
      ? erpFetch<ApiEnvelope<PaginatedDto<EmployeeDto>>>(
          `/employees?page=1&page_size=5${branchQuery}`,
          { method: 'GET', branchId: effectiveBranch }
        )
      : Promise.resolve(null),
    allowEmployees
      ? erpFetch<ApiEnvelope<PaginatedDto<EmployeeDto>>>(
          `/employees?page=1&page_size=1&employment_status=active${branchQuery}`,
          { method: 'GET', branchId: effectiveBranch }
        )
      : Promise.resolve(null),
    allowUsers
      ? erpFetch<ApiEnvelope<PaginatedDto<UserDto>>>('/users?page=1&page_size=100', {
          method: 'GET',
        })
      : Promise.resolve(null),
    allowAudit
      ? erpFetch<ApiEnvelope<PaginatedDto<AuditLogDto>>>(
          `/audit-logs?page=1&page_size=6${branchQuery}`,
          { method: 'GET', branchId: effectiveBranch }
        )
      : Promise.resolve(null),
  ]);

  // Company
  let company: CompanyDto | null = null;
  let companyError: string | null = null;
  if (allowCompany) {
    if (companyRes.status === 'fulfilled' && companyRes.value) {
      company = companyRes.value.data;
    } else if (companyRes.status === 'rejected') {
      companyError = toErrorMessage(companyRes.reason);
    }
  }

  // Branches
  let totalBranches: DashboardMetricValue = { value: null, state: 'forbidden' };
  if (allowBranches) {
    if (branchesRes.status === 'fulfilled' && branchesRes.value) {
      totalBranches = {
        value: branchesRes.value.data.total,
        state: 'ok',
        note: 'Active company branches',
      };
    } else if (branchesRes.status === 'rejected') {
      totalBranches = {
        value: null,
        state: 'error',
        note: toErrorMessage(branchesRes.reason),
      };
    }
  }

  // Employees
  let totalEmployees: DashboardMetricValue = { value: null, state: 'forbidden' };
  let recentEmployees: EmployeeDto[] = [];
  let employeesState: DashboardData['employeesState'] = 'forbidden';
  let employeesError: string | null = null;

  if (allowEmployees) {
    if (employeesRes.status === 'fulfilled' && employeesRes.value) {
      totalEmployees = {
        value: employeesRes.value.data.total,
        state: 'ok',
        note: effectiveBranch ? 'Filtered by active branch' : 'Company-wide',
      };
      recentEmployees = employeesRes.value.data.items;
      employeesState = 'ok';
    } else if (employeesRes.status === 'rejected') {
      const msg = toErrorMessage(employeesRes.reason);
      totalEmployees = { value: null, state: 'error', note: msg };
      employeesState = 'error';
      employeesError = msg;
    }
  }

  // Active Employees
  let activeEmployees: DashboardMetricValue = { value: null, state: 'forbidden' };
  if (allowEmployees) {
    if (activeEmployeesRes.status === 'fulfilled' && activeEmployeesRes.value) {
      activeEmployees = {
        value: activeEmployeesRes.value.data.total,
        state: 'ok',
        note: effectiveBranch ? 'Active in selected branch' : 'Active company-wide',
      };
    } else if (activeEmployeesRes.status === 'rejected') {
      activeEmployees = {
        value: null,
        state: 'error',
        note: toErrorMessage(activeEmployeesRes.reason),
      };
    }
  }

  // Active Users
  let activeUsers: DashboardMetricValue = { value: null, state: 'forbidden' };
  if (allowUsers) {
    if (usersRes.status === 'fulfilled' && usersRes.value) {
      activeUsers = computeActiveUsersMetric(usersRes.value.data);
    } else if (usersRes.status === 'rejected') {
      activeUsers = {
        value: null,
        state: 'error',
        note: toErrorMessage(usersRes.reason),
      };
    }
  }

  // Audit Logs
  let recentActivities: AuditLogDto[] = [];
  let activitiesState: DashboardData['activitiesState'] = 'forbidden';
  let activitiesError: string | null = null;

  if (allowAudit) {
    if (auditRes.status === 'fulfilled' && auditRes.value) {
      recentActivities = auditRes.value.data.items;
      activitiesState = 'ok';
    } else if (auditRes.status === 'rejected') {
      activitiesState = 'error';
      activitiesError = toErrorMessage(auditRes.reason);
    }
  }

  return {
    company,
    companyError,
    totalEmployees,
    activeEmployees,
    totalBranches,
    activeUsers,
    recentEmployees,
    employeesState,
    employeesError,
    recentActivities,
    activitiesState,
    activitiesError,
  };
}
