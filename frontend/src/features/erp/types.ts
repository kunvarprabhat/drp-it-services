export interface ErpNavItem {
  id: string;
  label: string;
  href: string;
  icon:
    | 'dashboard'
    | 'organization'
    | 'employees'
    | 'users'
    | 'roles'
    | 'audit'
    | 'email'
    | 'settings';
  requiredPermissions?: readonly string[];
  children?: readonly ErpNavItem[];
}

export interface ErpBreadcrumbItem {
  label: string;
  href?: string;
}

export interface ErpBranchOption {
  id: string;
  code: string;
  name: string;
  isHeadOffice?: boolean;
}

export interface ErpStatItem {
  id: string;
  label: string;
  value: string;
  helper: string;
  icon: 'employees' | 'activeEmployees' | 'branches' | 'users';
}

export interface ErpActivityItem {
  id: string;
  action: string;
  target: string;
  actor: string;
  timestamp: string;
  branchCode: string;
}

export interface ErpRecentEmployeeItem {
  id: string;
  employeeCode: string;
  fullName: string;
  designation: string;
  department: string;
  branchCode: string;
  status: 'Active' | 'Inactive';
}
