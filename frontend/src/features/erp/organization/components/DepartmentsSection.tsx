'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '../../auth/AuthContext';
import ErpConfirmDialog from '../../components/ErpConfirmDialog';
import ErpDataTable, { type ErpColumn } from '../../components/ErpDataTable';
import ErpEmptyState from '../../components/ErpEmptyState';
import ErpErrorState from '../../components/ErpErrorState';
import ErpFormField from '../../components/ErpFormField';
import { ErpBuildingIcon } from '../../components/ErpIcons';
import ErpLoadingState from '../../components/ErpLoadingState';
import ErpPagination from '../../components/ErpPagination';
import ErpSearchInput from '../../components/ErpSearchInput';
import ErpSection from '../../components/ErpSection';
import ErpStatusBadge from '../../components/ErpStatusBadge';
import { organizationService } from '../api/organizationService';
import { useOrganizationList } from '../hooks/useOrganizationList';
import type {
  Branch,
  CreateDepartmentInput,
  Department,
  UpdateDepartmentInput,
} from '../types/organization.types';
import {
  type ValidationErrors,
  validateDepartmentInput,
} from '../validation/organizationValidation';

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2b7bba] focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/15';

interface DeptFormState {
  code: string;
  name: string;
  branch_id: string;
  parent_department_id: string;
}

export default function DepartmentsSection() {
  const { showToast } = useToast();
  const { hasPermission, activeBranchId } = useAuth();
  const canRead = hasPermission('departments:read');
  const canManage = hasPermission('departments:manage');
  const canReadBranches = hasPermission('branches:read');

  const fetcher = useCallback(
    (page: number, activeOnly: boolean, search: string, isActive: boolean | null) =>
      organizationService.listDepartments({
        page,
        pageSize: 10,
        branchId: activeBranchId,
        activeOnly,
        search,
        isActive,
      }),
    [activeBranchId]
  );

  const {
    data,
    setPage,
    activeOnly,
    setActiveOnly,
    search,
    setSearch,
    loading,
    error,
    reload,
  } = useOrganizationList<Department>(fetcher, canRead);

  const [branches, setBranches] = useState<Branch[]>([]);
  useEffect(() => {
    if (!canRead || !canReadBranches) return;
    let cancelled = false;
    organizationService
      .listBranches({ page: 1, pageSize: 100, activeOnly: true })
      .then((res) => {
        if (!cancelled) setBranches(res.items);
      })
      .catch(() => {
        // Branch lookup is optional for display
      });
    return () => {
      cancelled = true;
    };
  }, [canRead, canReadBranches]);

  const branchMap = useMemo(() => {
    const map = new Map<string, Branch>();
    for (const b of branches) map.set(b.id, b);
    return map;
  }, [branches]);

  const deptMap = useMemo(() => {
    const map = new Map<string, Department>();
    for (const d of data?.items ?? []) map.set(d.id, d);
    return map;
  }, [data]);

  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<DeptFormState>({
    code: '',
    name: '',
    branch_id: '',
    parent_department_id: '',
  });
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState<Department | null>(null);
  const [deactivating, setDeactivating] = useState(false);

  const filteredRows = data?.items ?? [];

  if (!canRead) {
    return (
      <ErpEmptyState
        icon={<ErpBuildingIcon className="h-5 w-5" />}
        title="Departments Access Restricted"
        description="You need the departments:read permission to view organization departments."
      />
    );
  }

  const openCreate = () => {
    setEditingDept(null);
    setForm({
      code: '',
      name: '',
      branch_id: activeBranchId && activeBranchId !== 'ALL' ? activeBranchId : '',
      parent_department_id: '',
    });
    setFieldErrors({});
    setSubmitError(null);
    setShowCreate(true);
  };

  const openEdit = (dept: Department) => {
    setShowCreate(false);
    setEditingDept(dept);
    setForm({
      code: dept.code,
      name: dept.name,
      branch_id: dept.branch_id ?? '',
      parent_department_id: dept.parent_department_id ?? '',
    });
    setFieldErrors({});
    setSubmitError(null);
  };

  const closeForm = () => {
    setShowCreate(false);
    setEditingDept(null);
    setFieldErrors({});
    setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const isCreate = !editingDept;
    const errors = validateDepartmentInput(
      {
        code: form.code,
        name: form.name,
        branch_id: form.branch_id || null,
        parent_department_id: form.parent_department_id || null,
      },
      isCreate,
      editingDept?.id
    );
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      if (isCreate) {
        const payload: CreateDepartmentInput = {
          code: form.code.trim(),
          name: form.name.trim(),
          branch_id: form.branch_id || null,
          parent_department_id: form.parent_department_id || null,
        };
        await organizationService.createDepartment(payload, activeBranchId);
        showToast('Department created successfully.', 'success');
      } else if (editingDept) {
        const payload: UpdateDepartmentInput = {
          name: form.name.trim(),
          branch_id: form.branch_id || null,
          clear_branch: Boolean(editingDept.branch_id && !form.branch_id),
          parent_department_id: form.parent_department_id || null,
          clear_parent: Boolean(
            editingDept.parent_department_id && !form.parent_department_id
          ),
        };
        await organizationService.updateDepartment(
          editingDept.id,
          payload,
          activeBranchId
        );
        showToast('Department updated successfully.', 'success');
      }
      closeForm();
      await reload();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to save department.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async () => {
    if (!confirmDeactivate || deactivating) return;
    setDeactivating(true);
    try {
      await organizationService.deactivateDepartment(
        confirmDeactivate.id,
        activeBranchId
      );
      showToast('Department deactivated.', 'success');
      setConfirmDeactivate(null);
      await reload();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to deactivate department.'
      );
      setConfirmDeactivate(null);
    } finally {
      setDeactivating(false);
    }
  };

  const handleReactivate = async (dept: Department) => {
    try {
      await organizationService.reactivateDepartment(dept.id, activeBranchId);
      showToast('Department reactivated.', 'success');
      await reload();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to reactivate department.'
      );
    }
  };

  const columns: ErpColumn<Department>[] = [
    {
      key: 'code',
      header: 'Code',
      render: (d) => <span className="font-mono font-semibold text-slate-900">{d.code}</span>,
    },
    {
      key: 'name',
      header: 'Department',
      render: (d) => <span className="font-medium text-slate-900">{d.name}</span>,
    },
    {
      key: 'branch',
      header: 'Scope / Branch',
      render: (d) => {
        if (!d.branch_id) return <span className="text-slate-600">Company-Wide</span>;
        const b = branchMap.get(d.branch_id);
        return b ? `${b.code} — ${b.name}` : d.branch_id.slice(0, 8);
      },
    },
    {
      key: 'parent',
      header: 'Parent Dept',
      render: (d) => {
        if (!d.parent_department_id) return '—';
        const parent = deptMap.get(d.parent_department_id);
        return parent ? parent.name : d.parent_department_id.slice(0, 8);
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (d) => <ErpStatusBadge active={d.is_active} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (d) =>
        canManage ? (
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => openEdit(d)}
              className="text-xs font-medium text-[#2b7bba] hover:underline"
            >
              Edit
            </button>
            {d.is_active && (
              <button
                type="button"
                onClick={() => setConfirmDeactivate(d)}
                className="text-xs font-medium text-rose-600 hover:underline"
              >
                Deactivate
              </button>
            )}
            {!d.is_active && (
              <button
                type="button"
                onClick={() => void handleReactivate(d)}
                className="text-xs font-medium text-emerald-700 hover:underline"
              >
                Reactivate
              </button>
            )}
          </div>
        ) : (
          <span className="text-slate-400">—</span>
        ),
    },
  ];

  return (
    <ErpSection
      title="Departments"
      description={
        activeBranchId && activeBranchId !== 'ALL'
          ? 'Showing departments filtered by the selected branch context.'
          : 'Company-wide and branch-specific departments.'
      }
      headerAction={
        canManage ? (
          <button
            type="button"
            onClick={openCreate}
            className="rounded-lg bg-[#2b7bba] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#236599]"
          >
            + Add Department
          </button>
        ) : null
      }
    >
      {(showCreate || editingDept) && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="mb-6 rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              {editingDept ? `Edit Department: ${editingDept.code}` : 'Create Department'}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              Close
            </button>
          </div>
          {submitError && (
            <ErpErrorState title="Unable to save department" message={submitError} />
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {!editingDept && (
              <ErpFormField
                id="dept-code"
                label="Department Code"
                required
                error={fieldErrors.code}
              >
                <input
                  id="dept-code"
                  type="text"
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  placeholder="e.g. ENG"
                  className={INPUT_CLASS}
                />
              </ErpFormField>
            )}
            <ErpFormField
              id="dept-name"
              label="Department Name"
              required
              error={fieldErrors.name}
            >
              <input
                id="dept-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Software Engineering"
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <ErpFormField
              id="dept-branch"
              label="Assigned Branch (Optional)"
              hint="Leave empty for a company-wide department."
            >
              <select
                id="dept-branch"
                value={form.branch_id}
                onChange={(e) => setForm((f) => ({ ...f, branch_id: e.target.value }))}
                className={INPUT_CLASS}
              >
                <option value="">Company-Wide (No specific branch)</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.name}
                  </option>
                ))}
              </select>
            </ErpFormField>
            <ErpFormField
              id="dept-parent"
              label="Parent Department (Optional)"
              error={fieldErrors.parent_department_id}
            >
              <select
                id="dept-parent"
                value={form.parent_department_id}
                onChange={(e) =>
                  setForm((f) => ({ ...f, parent_department_id: e.target.value }))
                }
                className={INPUT_CLASS}
              >
                <option value="">None (Top-level department)</option>
                {(data?.items ?? [])
                  .filter((d) => d.id !== editingDept?.id)
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.code} — {d.name}
                    </option>
                  ))}
              </select>
            </ErpFormField>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
            <button
              type="button"
              onClick={closeForm}
              disabled={submitting}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#2b7bba] px-4 py-2 text-xs font-semibold text-white hover:bg-[#236599] disabled:opacity-50"
            >
              {submitting
                ? 'Saving...'
                : editingDept
                  ? 'Save Department'
                  : 'Create Department'}
            </button>
          </div>
        </form>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <ErpSearchInput
          id="dept-search"
          value={search}
          onChange={setSearch}
          placeholder="Filter current page by code or name..."
          label="Search departments"
        />
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={activeOnly}
            onChange={(e) => setActiveOnly(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-[#2b7bba]"
          />
          Active departments only
        </label>
      </div>

      {loading && <ErpLoadingState rows={4} label="Loading departments" />}
      {!loading && error && <ErpErrorState message={error} onRetry={() => void reload()} />}
      {!loading && !error && data && (
        <>
          <ErpDataTable
            columns={columns}
            rows={filteredRows}
            getRowKey={(d) => d.id}
            serialOffset={(data.page - 1) * data.page_size}
            exportTitle="Departments List"
            emptyState={
              <ErpEmptyState
                icon={<ErpBuildingIcon className="h-5 w-5" />}
                title="No departments found"
                description="No departments match the selected branch or search filter."
              />
            }
          />
          <ErpPagination
            page={data.page}
            pageSize={data.page_size}
            total={data.total}
            totalPages={data.total_pages}
            onPageChange={setPage}
            disabled={loading}
          />
        </>
      )}

      <ErpConfirmDialog
        open={Boolean(confirmDeactivate)}
        title="Deactivate Department"
        description={
          confirmDeactivate
            ? `Deactivate department "${confirmDeactivate.name}" (${confirmDeactivate.code})?`
            : ''
        }
        confirmLabel="Deactivate"
        busy={deactivating}
        onConfirm={() => void handleDeactivate()}
        onCancel={() => setConfirmDeactivate(null)}
      />
    </ErpSection>
  );
}
