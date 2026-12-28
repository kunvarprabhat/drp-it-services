export type RoleScopeType = 'company' | 'branch' | 'department';

export interface ErpUser {
  id: string;
  employee_id: string | null;
  email: string;
  is_active: boolean;
  is_company_admin: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaginatedUsers {
  items: ErpUser[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CreateUserInput {
  email: string;
  password: string;
  employee_id?: string | null;
  is_company_admin?: boolean;
}

export interface PermissionItem {
  id: string;
  code: string;
  resource: string;
  action: string;
  description: string | null;
}

export interface RoleItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  scope_type: RoleScopeType;
  is_system: boolean;
  is_active: boolean;
  created_at: string;
}

export interface CreateRoleInput {
  code: string;
  name: string;
  scope_type: RoleScopeType;
  description?: string | null;
}

export interface UserRoleAssignmentInput {
  role_id: string;
  scope_type: RoleScopeType;
  scope_id: string | null;
}

export interface UserRoleAssignment {
  id: string;
  role_id: string;
  role_code: string;
  role_name: string;
  scope_type: RoleScopeType;
  scope_id: string | null;
}

export interface UserBranchAccessInput {
  branch_id: string;
  is_default: boolean;
  can_manage: boolean;
}

export interface UserBranchAccess {
  id: string;
  user_id: string;
  branch_id: string;
  is_default: boolean;
  can_manage: boolean;
}
