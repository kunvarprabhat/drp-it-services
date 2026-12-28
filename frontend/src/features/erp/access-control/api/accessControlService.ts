import { erpFetch } from '../../api/erpClient.ts';
import type { ApiEnvelope } from '../../auth/types.ts';
import type {
  CreateRoleInput,
  CreateUserInput,
  ErpUser,
  PaginatedUsers,
  PermissionItem,
  RoleItem,
  UserBranchAccess,
  UserBranchAccessInput,
  UserRoleAssignment,
  UserRoleAssignmentInput,
} from '../types/accessControl.types.ts';

export const accessControlService = {
  // Users
  async listUsers(
    page = 1,
    pageSize = 10,
    filters: { search?: string; isActive?: boolean | null; branchId?: string | null } = {}
  ): Promise<PaginatedUsers> {
    const query = new URLSearchParams();
    query.set('page', String(page));
    query.set('page_size', String(pageSize));
    if (filters.search?.trim()) query.set('search', filters.search.trim());
    if (filters.isActive !== undefined && filters.isActive !== null) {
      query.set('is_active', String(filters.isActive));
    }
    if (filters.branchId && filters.branchId !== 'ALL') {
      query.set('branch_id', filters.branchId);
    }
    const res = await erpFetch<ApiEnvelope<PaginatedUsers>>(
      `/users?${query.toString()}`,
      { method: 'GET' }
    );
    return res.data;
  },

  async getUser(userId: string): Promise<ErpUser> {
    const res = await erpFetch<ApiEnvelope<ErpUser>>(`/users/${userId}`, {
      method: 'GET',
    });
    return res.data;
  },

  async createUser(input: CreateUserInput): Promise<ErpUser> {
    const res = await erpFetch<ApiEnvelope<ErpUser>>('/users', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.data;
  },

  async updateUser(
    userId: string,
    input: { email?: string; employee_id?: string | null; clear_employee_id?: boolean }
  ): Promise<ErpUser> {
    const res = await erpFetch<ApiEnvelope<ErpUser>>(`/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
    return res.data;
  },

  async updateUserStatus(userId: string, isActive: boolean): Promise<ErpUser> {
    const res = await erpFetch<ApiEnvelope<ErpUser>>(`/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: isActive }),
    });
    return res.data;
  },

  async getUserRoles(userId: string): Promise<UserRoleAssignment[]> {
    const res = await erpFetch<ApiEnvelope<UserRoleAssignment[]>>(
      `/users/${userId}/roles`,
      { method: 'GET' }
    );
    return res.data;
  },

  async assignUserRoles(
    userId: string,
    assignments: readonly UserRoleAssignmentInput[]
  ): Promise<UserRoleAssignment[]> {
    const res = await erpFetch<ApiEnvelope<UserRoleAssignment[]>>(
      `/users/${userId}/roles`,
      {
        method: 'PUT',
        body: JSON.stringify({ assignments }),
      }
    );
    return res.data;
  },

  async getUserBranches(userId: string): Promise<UserBranchAccess[]> {
    const res = await erpFetch<ApiEnvelope<UserBranchAccess[]>>(
      `/users/${userId}/branches`,
      { method: 'GET' }
    );
    return res.data;
  },

  async assignUserBranches(
    userId: string,
    branches: readonly UserBranchAccessInput[]
  ): Promise<UserBranchAccess[]> {
    const res = await erpFetch<ApiEnvelope<UserBranchAccess[]>>(
      `/users/${userId}/branches`,
      {
        method: 'PUT',
        body: JSON.stringify({ branches }),
      }
    );
    return res.data;
  },

  // Roles & Permissions
  async listRoles(): Promise<RoleItem[]> {
    const res = await erpFetch<ApiEnvelope<RoleItem[]>>('/roles', {
      method: 'GET',
    });
    return res.data;
  },

  async createRole(input: CreateRoleInput): Promise<RoleItem> {
    const res = await erpFetch<ApiEnvelope<RoleItem>>('/roles', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.data;
  },

  async updateRole(
    roleId: string,
    input: { name?: string; description?: string | null; clear_description?: boolean }
  ): Promise<RoleItem> {
    const res = await erpFetch<ApiEnvelope<RoleItem>>(`/roles/${roleId}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
    return res.data;
  },

  async deactivateRole(roleId: string): Promise<RoleItem> {
    const res = await erpFetch<ApiEnvelope<RoleItem>>(`/roles/${roleId}/deactivate`, {
      method: 'POST',
    });
    return res.data;
  },

  async listPermissions(): Promise<PermissionItem[]> {
    const res = await erpFetch<ApiEnvelope<PermissionItem[]>>('/permissions', {
      method: 'GET',
    });
    return res.data;
  },

  async getRolePermissions(roleId: string): Promise<PermissionItem[]> {
    const res = await erpFetch<ApiEnvelope<PermissionItem[]>>(
      `/roles/${roleId}/permissions`,
      { method: 'GET' }
    );
    return res.data;
  },

  async updateRolePermissions(
    roleId: string,
    permissionCodes: readonly string[]
  ): Promise<PermissionItem[]> {
    const res = await erpFetch<ApiEnvelope<PermissionItem[]>>(
      `/roles/${roleId}/permissions`,
      {
        method: 'PUT',
        body: JSON.stringify({ permission_codes: permissionCodes }),
      }
    );
    return res.data;
  },
};
