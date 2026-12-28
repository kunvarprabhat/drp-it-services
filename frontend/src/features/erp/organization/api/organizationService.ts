import { erpFetch } from '../../api/erpClient.ts';
import type { ApiEnvelope } from '../../auth/types.ts';
import type {
  Branch,
  Company,
  CreateBranchInput,
  CreateDepartmentInput,
  CreateDesignationInput,
  Department,
  Designation,
  PaginatedResult,
  UpdateBranchInput,
  UpdateCompanyInput,
  UpdateDepartmentInput,
  UpdateDesignationInput,
} from '../types/organization.types.ts';

function normalizeBranchHeader(branchId?: string | null): string | null {
  return branchId && branchId !== 'ALL' ? branchId : null;
}

export const organizationService = {
  // Company
  async getCompany(): Promise<Company> {
    const res = await erpFetch<ApiEnvelope<Company>>('/erp/company', { method: 'GET' });
    return res.data;
  },

  async updateCompany(input: UpdateCompanyInput): Promise<Company> {
    const res = await erpFetch<ApiEnvelope<Company>>('/erp/company', {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
    return res.data;
  },

  // Branches
  async listBranches(params: {
    page?: number;
    pageSize?: number;
    activeOnly?: boolean;
    search?: string;
    isActive?: boolean | null;
  } = {}): Promise<PaginatedResult<Branch>> {
    const query = new URLSearchParams();
    query.set('page', String(params.page ?? 1));
    query.set('page_size', String(params.pageSize ?? 10));
    query.set('active_only', String(params.activeOnly ?? false));
    if (params.search?.trim()) query.set('search', params.search.trim());
    if (params.isActive !== undefined && params.isActive !== null) {
      query.set('is_active', String(params.isActive));
    }
    const res = await erpFetch<ApiEnvelope<PaginatedResult<Branch>>>(
      `/branches?${query.toString()}`,
      { method: 'GET' }
    );
    return res.data;
  },

  async getBranch(branchId: string): Promise<Branch> {
    const res = await erpFetch<ApiEnvelope<Branch>>(`/branches/${branchId}`, {
      method: 'GET',
      branchId,
    });
    return res.data;
  },

  async createBranch(input: CreateBranchInput): Promise<Branch> {
    const res = await erpFetch<ApiEnvelope<Branch>>('/branches', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.data;
  },

  async updateBranch(branchId: string, input: UpdateBranchInput): Promise<Branch> {
    const res = await erpFetch<ApiEnvelope<Branch>>(`/branches/${branchId}`, {
      method: 'PATCH',
      branchId,
      body: JSON.stringify(input),
    });
    return res.data;
  },

  async deactivateBranch(branchId: string): Promise<Branch> {
    const res = await erpFetch<ApiEnvelope<Branch>>(
      `/branches/${branchId}/deactivate`,
      {
        method: 'POST',
        branchId,
      }
    );
    return res.data;
  },

  async reactivateBranch(branchId: string): Promise<Branch> {
    const res = await erpFetch<ApiEnvelope<Branch>>(
      `/branches/${branchId}/reactivate`,
      {
        method: 'POST',
        branchId,
      }
    );
    return res.data;
  },

  // Departments
  async listDepartments(params: {
    page?: number;
    pageSize?: number;
    branchId?: string | null;
    activeOnly?: boolean;
    search?: string;
    isActive?: boolean | null;
  } = {}): Promise<PaginatedResult<Department>> {
    const query = new URLSearchParams();
    query.set('page', String(params.page ?? 1));
    query.set('page_size', String(params.pageSize ?? 10));
    query.set('active_only', String(params.activeOnly ?? false));
    const effectiveBranch = normalizeBranchHeader(params.branchId);
    if (effectiveBranch) query.set('branch_id', effectiveBranch);
    if (params.search?.trim()) query.set('search', params.search.trim());
    if (params.isActive !== undefined && params.isActive !== null) {
      query.set('is_active', String(params.isActive));
    }
    const res = await erpFetch<ApiEnvelope<PaginatedResult<Department>>>(
      `/departments?${query.toString()}`,
      { method: 'GET', branchId: effectiveBranch }
    );
    return res.data;
  },

  async createDepartment(
    input: CreateDepartmentInput,
    activeBranchId?: string | null
  ): Promise<Department> {
    const res = await erpFetch<ApiEnvelope<Department>>('/departments', {
      method: 'POST',
      branchId: normalizeBranchHeader(input.branch_id ?? activeBranchId),
      body: JSON.stringify(input),
    });
    return res.data;
  },

  async updateDepartment(
    departmentId: string,
    input: UpdateDepartmentInput,
    activeBranchId?: string | null
  ): Promise<Department> {
    const res = await erpFetch<ApiEnvelope<Department>>(
      `/departments/${departmentId}`,
      {
        method: 'PATCH',
        branchId: normalizeBranchHeader(input.branch_id ?? activeBranchId),
        body: JSON.stringify(input),
      }
    );
    return res.data;
  },

  async deactivateDepartment(
    departmentId: string,
    activeBranchId?: string | null
  ): Promise<Department> {
    const res = await erpFetch<ApiEnvelope<Department>>(
      `/departments/${departmentId}/deactivate`,
      {
        method: 'POST',
        branchId: normalizeBranchHeader(activeBranchId),
      }
    );
    return res.data;
  },

  async reactivateDepartment(
    departmentId: string,
    activeBranchId?: string | null
  ): Promise<Department> {
    const res = await erpFetch<ApiEnvelope<Department>>(
      `/departments/${departmentId}/reactivate`,
      {
        method: 'POST',
        branchId: normalizeBranchHeader(activeBranchId),
      }
    );
    return res.data;
  },

  // Designations
  async listDesignations(params: {
    page?: number;
    pageSize?: number;
    activeOnly?: boolean;
    search?: string;
    isActive?: boolean | null;
  } = {}): Promise<PaginatedResult<Designation>> {
    const query = new URLSearchParams();
    query.set('page', String(params.page ?? 1));
    query.set('page_size', String(params.pageSize ?? 10));
    query.set('active_only', String(params.activeOnly ?? false));
    if (params.search?.trim()) query.set('search', params.search.trim());
    if (params.isActive !== undefined && params.isActive !== null) {
      query.set('is_active', String(params.isActive));
    }
    const res = await erpFetch<ApiEnvelope<PaginatedResult<Designation>>>(
      `/designations?${query.toString()}`,
      { method: 'GET' }
    );
    return res.data;
  },

  async createDesignation(input: CreateDesignationInput): Promise<Designation> {
    const res = await erpFetch<ApiEnvelope<Designation>>('/designations', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.data;
  },

  async updateDesignation(
    designationId: string,
    input: UpdateDesignationInput
  ): Promise<Designation> {
    const res = await erpFetch<ApiEnvelope<Designation>>(
      `/designations/${designationId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(input),
      }
    );
    return res.data;
  },

  async deactivateDesignation(designationId: string): Promise<Designation> {
    const res = await erpFetch<ApiEnvelope<Designation>>(
      `/designations/${designationId}/deactivate`,
      { method: 'POST' }
    );
    return res.data;
  },

  async reactivateDesignation(designationId: string): Promise<Designation> {
    const res = await erpFetch<ApiEnvelope<Designation>>(
      `/designations/${designationId}/reactivate`,
      { method: 'POST' }
    );
    return res.data;
  },
};
