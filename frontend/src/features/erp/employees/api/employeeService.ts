import { erpFetch } from '../../api/erpClient.ts';
import type { ApiEnvelope } from '../../auth/types.ts';
import type {
  CreateEmployeeInput,
  Employee,
  ListEmployeesParams,
  PaginatedEmployees,
  TerminateEmployeeInput,
  UpdateEmployeeInput,
} from '../types/employee.types.ts';

function normalizeBranchHeader(branchId?: string | null): string | null {
  return branchId && branchId !== 'ALL' ? branchId : null;
}

export const employeeService = {
  async listEmployees(params: ListEmployeesParams = {}): Promise<PaginatedEmployees> {
    const query = new URLSearchParams();
    query.set('page', String(params.page ?? 1));
    query.set('page_size', String(params.pageSize ?? 10));
    if (params.search?.trim()) query.set('search', params.search.trim());

    const filterBranch = normalizeBranchHeader(params.branchId ?? params.activeBranchId);
    if (filterBranch) query.set('branch_id', filterBranch);
    if (params.departmentId) query.set('department_id', params.departmentId);
    if (params.designationId) query.set('designation_id', params.designationId);
    if (params.employmentStatus) query.set('employment_status', params.employmentStatus);

    const res = await erpFetch<ApiEnvelope<PaginatedEmployees>>(
      `/employees?${query.toString()}`,
      {
        method: 'GET',
        branchId: normalizeBranchHeader(params.activeBranchId ?? params.branchId),
      }
    );
    return res.data;
  },

  async getEmployee(
    employeeId: string,
    activeBranchId?: string | null
  ): Promise<Employee> {
    const res = await erpFetch<ApiEnvelope<Employee>>(`/employees/${employeeId}`, {
      method: 'GET',
      branchId: normalizeBranchHeader(activeBranchId),
    });
    return res.data;
  },

  async createEmployee(
    input: CreateEmployeeInput,
    activeBranchId?: string | null
  ): Promise<Employee> {
    const res = await erpFetch<ApiEnvelope<Employee>>('/employees', {
      method: 'POST',
      branchId: normalizeBranchHeader(activeBranchId ?? input.primary_branch_id),
      body: JSON.stringify(input),
    });
    return res.data;
  },

  async updateEmployee(
    employeeId: string,
    input: UpdateEmployeeInput,
    activeBranchId?: string | null
  ): Promise<Employee> {
    const res = await erpFetch<ApiEnvelope<Employee>>(`/employees/${employeeId}`, {
      method: 'PATCH',
      branchId: normalizeBranchHeader(activeBranchId ?? input.primary_branch_id),
      body: JSON.stringify(input),
    });
    return res.data;
  },

  async deactivateEmployee(
    employeeId: string,
    activeBranchId?: string | null
  ): Promise<Employee> {
    const res = await erpFetch<ApiEnvelope<Employee>>(
      `/employees/${employeeId}/deactivate`,
      {
        method: 'POST',
        branchId: normalizeBranchHeader(activeBranchId),
      }
    );
    return res.data;
  },

  async reactivateEmployee(
    employeeId: string,
    activeBranchId?: string | null
  ): Promise<Employee> {
    const res = await erpFetch<ApiEnvelope<Employee>>(
      `/employees/${employeeId}/reactivate`,
      {
        method: 'POST',
        branchId: normalizeBranchHeader(activeBranchId),
      }
    );
    return res.data;
  },

  async terminateEmployee(
    employeeId: string,
    input: TerminateEmployeeInput,
    activeBranchId?: string | null
  ): Promise<Employee> {
    const res = await erpFetch<ApiEnvelope<Employee>>(
      `/employees/${employeeId}/terminate`,
      {
        method: 'POST',
        branchId: normalizeBranchHeader(activeBranchId),
        body: JSON.stringify(input),
      }
    );
    return res.data;
  },

  async uploadEmployeePhoto(
    employeeId: string,
    file: File
  ): Promise<{ profile_photo_url: string }> {
    const form = new FormData();
    form.append('file', file);
    const res = await erpFetch<ApiEnvelope<{ profile_photo_url: string }>>(
      `/employees/${employeeId}/photo`,
      {
        method: 'POST',
        body: form,
      }
    );
    return res.data;
  },

  async deleteEmployeePhoto(employeeId: string): Promise<void> {
    await erpFetch<ApiEnvelope<null>>(`/employees/${employeeId}/photo`, {
      method: 'DELETE',
    });
  },
};
