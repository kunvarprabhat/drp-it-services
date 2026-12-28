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
  } = {}): Promise<PaginatedResult<Branch>> {
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 10;
    const activeOnly = params.activeOnly ?? false;
    const res = await erpFetch<ApiEnvelope<PaginatedResult<Branch>>>(
      `/branches?page=${page}&page_size=${pageSize}&active_only=${String(activeOnly)}`,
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

  // Departments
  async listDepartments(params: {
    page?: number;
    pageSize?: number;
    branchId?: string | null;
    activeOnly?: boolean;
  } = {}): Promise<PaginatedResult<Department>> {
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 10;
    const activeOnly = params.activeOnly ?? false;
    const effectiveBranch = normalizeBranchHeader(params.branchId);
    const branchQuery = effectiveBranch
      ? `&branch_id=${encodeURIComponent(effectiveBranch)}`
      : '';
    const res = await erpFetch<ApiEnvelope<PaginatedResult<Department>>>(
      `/departments?page=${page}&page_size=${pageSize}&active_only=${String(activeOnly)}${branchQuery}`,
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

  // Designations
  async listDesignations(params: {
    page?: number;
    pageSize?: number;
    activeOnly?: boolean;
  } = {}): Promise<PaginatedResult<Designation>> {
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 10;
    const activeOnly = params.activeOnly ?? false;
    const res = await erpFetch<ApiEnvelope<PaginatedResult<Designation>>>(
      `/designations?page=${page}&page_size=${pageSize}&active_only=${String(activeOnly)}`,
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
};
