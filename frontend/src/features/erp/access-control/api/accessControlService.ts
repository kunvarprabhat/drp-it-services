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
  async listUsers(page = 1, pageSize = 10): Promise<PaginatedUsers> {
    const res = await erpFetch<ApiEnvelope<PaginatedUsers>>(
      `/users?page=${page}&page_size=${pageSize}`,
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

  async updateUserStatus(userId: string, isActive: boolean): Promise<ErpUser> {
    const res = await erpFetch<ApiEnvelope<ErpUser>>(`/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: isActive }),
    });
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

  async listPermissions(): Promise<PermissionItem[]> {
    const res = await erpFetch<ApiEnvelope<PermissionItem[]>>('/permissions', {
      method: 'GET',
    });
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
