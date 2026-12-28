export interface PaginatedDto<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CompanyDto {
  id: string;
  code: string;
  name: string;
  legal_name: string;
  email: string | null;
  phone: string | null;
  website: string | null;
  tax_id: string | null;
  is_active: boolean;
}

export interface EmployeeDto {
  id: string;
  company_id: string;
  employee_code: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  work_email: string | null;
  employment_status: 'active' | 'inactive' | 'terminated';
  primary_branch_id: string;
  department_id: string | null;
  designation_id: string | null;
  is_active: boolean;
  joining_date: string;
}

export interface UserDto {
  id: string;
  email: string;
  is_active: boolean;
  is_company_admin: boolean;
}

export interface AuditLogDto {
  id: string;
  actor_user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  branch_id: string | null;
  department_id: string | null;
  created_at: string;
}

export type MetricAccessState = 'ok' | 'forbidden' | 'error' | 'unavailable';

export interface DashboardMetricValue {
  value: number | null;
  state: MetricAccessState;
  note?: string;
}

export interface DashboardData {
  company: CompanyDto | null;
  companyError: string | null;
  totalEmployees: DashboardMetricValue;
  activeEmployees: DashboardMetricValue;
  totalBranches: DashboardMetricValue;
  activeUsers: DashboardMetricValue;
  recentEmployees: EmployeeDto[];
  employeesState: MetricAccessState;
  employeesError: string | null;
  recentActivities: AuditLogDto[];
  activitiesState: MetricAccessState;
  activitiesError: string | null;
}
