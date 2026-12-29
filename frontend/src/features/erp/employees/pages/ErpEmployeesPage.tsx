'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '../../auth/AuthContext';
import ErpActionButton from '../../components/ErpActionButton';
import ErpConfirmDialog from '../../components/ErpConfirmDialog';
import ErpDataTable, { type ErpColumn } from '../../components/ErpDataTable';
import ErpEmptyState from '../../components/ErpEmptyState';
import ErpErrorState from '../../components/ErpErrorState';
import { ErpUsersIcon } from '../../components/ErpIcons';
import ErpLoadingState from '../../components/ErpLoadingState';
import ErpPageHeader from '../../components/ErpPageHeader';
import ErpPagination from '../../components/ErpPagination';
import ErpSearchInput from '../../components/ErpSearchInput';
import ErpSection from '../../components/ErpSection';
import ErpStatusBadge from '../../components/ErpStatusBadge';
import { organizationService } from '../../organization/api/organizationService';
import type {
  Branch,
  Department,
  Designation,
} from '../../organization/types/organization.types';
import { employeeService } from '../api/employeeService';
import EmployeeDetailsPanel from '../components/EmployeeDetailsPanel';
import EmployeeForm from '../components/EmployeeForm';
import type {
  CreateEmployeeInput,
  Employee,
  EmploymentStatus,
  PaginatedEmployees,
  TerminateEmployeeInput,
  UpdateEmployeeInput,
} from '../types/employee.types';

const SELECT_CLASS =
  'rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-[#2b7bba] focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/15';

export default function ErpEmployeesPage() {
  const { showToast } = useToast();
  const { hasPermission, activeBranchId, branches: userBranches } = useAuth();
  const canRead = hasPermission('employees:read');
  const canCreate = hasPermission('employees:create');
  const canUpdate = hasPermission('employees:update');
  const canManage = hasPermission('employees:manage');

  const canReadBranches = hasPermission('branches:read');
  const canReadDepts = hasPermission('departments:read');
  const canReadDesigs = hasPermission('designations:read');

  const [listData, setListData] = useState<PaginatedEmployees | null>(null);
  const [loading, setLoading] = useState(canRead);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [desigFilter, setDesigFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<EmploymentStatus | ''>('');

  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);

  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState<Employee | null>(null);
  const [deactivating, setDeactivating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const seqRef = useRef(0);

  const effectiveBranchFilter = useMemo(() => {
    if (activeBranchId && activeBranchId !== 'ALL') return activeBranchId;
    return branchFilter || null;
  }, [activeBranchId, branchFilter]);

  const reload = useCallback(async () => {
    if (!canRead) return;
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await employeeService.listEmployees({
        page,
        pageSize: 10,
        search,
        branchId: effectiveBranchFilter,
        departmentId: deptFilter || null,
        designationId: desigFilter || null,
        employmentStatus: statusFilter,
        activeBranchId,
      });
      if (seq === seqRef.current) {
        setListData(res);
      }
    } catch (err) {
      if (seq === seqRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to load employees.');
      }
    } finally {
      if (seq === seqRef.current) {
        setLoading(false);
      }
    }
  }, [
    canRead,
    page,
    search,
    effectiveBranchFilter,
    deptFilter,
    desigFilter,
    statusFilter,
    activeBranchId,
  ]);

  useEffect(() => {
    if (!canRead) return;
    let cancelled = false;
    const seq = ++seqRef.current;
    employeeService
      .listEmployees({
        page,
        pageSize: 10,
        search,
        branchId: effectiveBranchFilter,
        departmentId: deptFilter || null,
        designationId: desigFilter || null,
        employmentStatus: statusFilter,
        activeBranchId,
      })
      .then((res) => {
        if (!cancelled && seq === seqRef.current) {
          setListData(res);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled && seq === seqRef.current) {
          setError(err instanceof Error ? err.message : 'Failed to load employees.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [
    canRead,
    page,
    search,
    effectiveBranchFilter,
    deptFilter,
    desigFilter,
    statusFilter,
    activeBranchId,
  ]);

  useEffect(() => {
    if (!canRead) return;
    let cancelled = false;
    if (canReadBranches) {
      void organizationService
        .listBranches({ page: 1, pageSize: 100, activeOnly: true })
        .then((r) => {
          if (!cancelled) setBranches(r.items);
        })
        .catch(() => {});
    }
    if (canReadDepts) {
      void organizationService
        .listDepartments({
          page: 1,
          pageSize: 100,
          branchId: activeBranchId,
          activeOnly: true,
        })
        .then((r) => {
          if (!cancelled) setDepartments(r.items);
        })
        .catch(() => {});
    }
    if (canReadDesigs) {
      void organizationService
        .listDesignations({ page: 1, pageSize: 100, activeOnly: true })
        .then((r) => {
          if (!cancelled) setDesignations(r.items);
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [canRead, canReadBranches, canReadDepts, canReadDesigs, activeBranchId]);

  const branchMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of branches) map.set(b.id, `${b.code} — ${b.name}`);
    for (const b of userBranches) {
      if (!map.has(b.id)) map.set(b.id, `${b.code} — ${b.name}`);
    }
    return map;
  }, [branches, userBranches]);

  const deptMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of departments) map.set(d.id, d.name);
    return map;
  }, [departments]);

  const desigMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of designations) map.set(d.id, d.title);
    return map;
  }, [designations]);

  const empNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const e of listData?.items ?? []) {
      map.set(e.id, `${e.employee_code} — ${e.first_name} ${e.last_name}`);
    }
    return map;
  }, [listData]);

  if (!canRead) {
    return (
      <div className="space-y-6">
        <ErpPageHeader
          title="Employee Directory"
          description="Branch-scoped employee records and lifecycle management."
        />
        <ErpEmptyState
          icon={<ErpUsersIcon className="h-5 w-5" />}
          title="Employees Access Restricted"
          description="You need the employees:read permission to view DRP IT Services employees."
        />
      </div>
    );
  }

  const handleViewEmployee = async (emp: Employee) => {
    setActionError(null);
    setShowCreate(false);
    setEditingEmployee(null);
    try {
      const fresh = await employeeService.getEmployee(emp.id, activeBranchId);
      setSelectedEmployee(fresh);
    } catch (err) {
      setSelectedEmployee(emp);
      setActionError(
        err instanceof Error ? err.message : 'Unable to refresh employee details.'
      );
    }
  };

  const handleCreate = async (payload: CreateEmployeeInput) => {
    await employeeService.createEmployee(payload, activeBranchId);
    showToast('Employee created successfully.', 'success');
    setShowCreate(false);
    setPage(1);
    await reload();
  };

  const handleUpdate = async (id: string, payload: UpdateEmployeeInput) => {
    const updated = await employeeService.updateEmployee(id, payload, activeBranchId);
    showToast('Employee updated successfully.', 'success');
    setEditingEmployee(null);
    if (selectedEmployee?.id === id) setSelectedEmployee(updated);
    await reload();
  };

  const handleDeactivate = async () => {
    if (!confirmDeactivate || deactivating) return;
    setDeactivating(true);
    setActionError(null);
    try {
      const updated = await employeeService.deactivateEmployee(
        confirmDeactivate.id,
        activeBranchId
      );
      showToast('Employee deactivated.', 'success');
      if (selectedEmployee?.id === updated.id) setSelectedEmployee(updated);
      setConfirmDeactivate(null);
      await reload();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to deactivate employee.'
      );
      setConfirmDeactivate(null);
    } finally {
      setDeactivating(false);
    }
  };

  const handleReactivate = async (emp: Employee) => {
    setActionError(null);
    try {
      const updated = await employeeService.reactivateEmployee(emp.id, activeBranchId);
      showToast('Employee reactivated.', 'success');
      setSelectedEmployee(updated);
      await reload();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to reactivate employee.'
      );
    }
  };

  const handleTerminate = async (empId: string, payload: TerminateEmployeeInput) => {
    const updated = await employeeService.terminateEmployee(
      empId,
      payload,
      activeBranchId
    );
    showToast('Employee terminated.', 'info');
    setSelectedEmployee(updated);
    await reload();
  };

  const columns: ErpColumn<Employee>[] = [
    {
      key: 'code',
      header: 'Code',
      render: (e) => (
        <span className="font-mono font-semibold text-slate-900">{e.employee_code}</span>
      ),
    },
    {
      key: 'name',
      header: 'Employee',
      render: (e) => (
        <div>
          <p className="font-medium text-slate-900">
            {e.first_name} {e.last_name}
          </p>
          <p className="text-[11px] text-slate-500">{e.work_email || e.phone}</p>
        </div>
      ),
    },
    {
      key: 'branch',
      header: 'Branch',
      render: (e) => branchMap.get(e.primary_branch_id) ?? e.primary_branch_id.slice(0, 8),
    },
    {
      key: 'dept',
      header: 'Department',
      render: (e) =>
        e.department_id
          ? deptMap.get(e.department_id) ?? e.department_id.slice(0, 8)
          : '—',
    },
    {
      key: 'desig',
      header: 'Designation',
      render: (e) =>
        e.designation_id
          ? desigMap.get(e.designation_id) ?? e.designation_id.slice(0, 8)
          : '—',
    },
    {
      key: 'status',
      header: 'Status',
      render: (e) => (
        <ErpStatusBadge
          active={e.is_active && e.employment_status === 'active'}
          activeLabel={e.employment_status}
          inactiveLabel={e.employment_status}
        />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (e) => (
        <div className="flex items-center justify-end gap-1.5">
          <ErpActionButton
            icon="view"
            label="View Employee"
            onClick={() => void handleViewEmployee(e)}
          />
          {canUpdate && (
            <ErpActionButton
              icon="edit"
              label="Edit Employee"
              variant="primary"
              onClick={() => {
                setSelectedEmployee(null);
                setShowCreate(false);
                setEditingEmployee(e);
              }}
            />
          )}
          {canManage && e.is_active && e.employment_status !== 'terminated' && (
            <ErpActionButton
              icon="deactivate"
              label="Deactivate Employee"
              variant="danger"
              onClick={() => setConfirmDeactivate(e)}
            />
          )}
        </div>
      ),
    },
  ];

  const activeBranchObj = userBranches.find((b) => b.id === activeBranchId);
  const badgeText = activeBranchObj
    ? `${activeBranchObj.code} — ${activeBranchObj.name}`
    : activeBranchId === 'ALL'
      ? 'Company-Wide'
      : 'Employees';

  return (
    <div className="space-y-6">
      <ErpPageHeader
        title="Employee Directory"
        description="Branch-scoped employee records, onboarding, and lifecycle management."
        badge={badgeText}
        actions={
          canCreate && !showCreate && !editingEmployee ? (
            <button
              type="button"
              onClick={() => {
                setSelectedEmployee(null);
                setEditingEmployee(null);
                setShowCreate(true);
              }}
              className="rounded-lg bg-[#2b7bba] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#236599]"
            >
              + Add Employee
            </button>
          ) : null
        }
      />

      {actionError && (
        <ErpErrorState
          title="Action failed"
          message={actionError}
          onRetry={() => setActionError(null)}
        />
      )}

      {(showCreate || editingEmployee) && (
        <div className="space-y-3">
          {showCreate && !editingEmployee && (
            <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900">
              <p className="font-semibold">Automatic Onboarding Enabled</p>
              <p className="mt-0.5 text-sky-800">
                When an email is provided, creating this employee automatically provisions a
                pending ERP login account (<span className="font-medium">employee</span> role,
                branch-scoped), generates a single-use 24h account setup token, and queues
                welcome notifications for the <span className="font-medium">Employee</span>,{' '}
                <span className="font-medium">Reporting Manager</span>, and{' '}
                <span className="font-medium">CEO / Company Admin</span>. Plaintext passwords
                are never sent by email.
              </p>
            </div>
          )}
          <EmployeeForm
            editingEmployee={editingEmployee}
            branches={branches}
            departments={departments}
            designations={designations}
            managers={listData?.items ?? []}
            defaultBranchId={activeBranchId}
            onCancel={() => {
              setShowCreate(false);
              setEditingEmployee(null);
            }}
            onSubmitCreate={handleCreate}
            onSubmitUpdate={handleUpdate}
          />
        </div>
      )}

      {selectedEmployee && !showCreate && !editingEmployee && (
        <EmployeeDetailsPanel
          employee={selectedEmployee}
          branchLabel={
            branchMap.get(selectedEmployee.primary_branch_id) ??
            selectedEmployee.primary_branch_id.slice(0, 8)
          }
          departmentLabel={
            selectedEmployee.department_id
              ? deptMap.get(selectedEmployee.department_id) ?? 'Assigned'
              : 'Unassigned'
          }
          designationLabel={
            selectedEmployee.designation_id
              ? desigMap.get(selectedEmployee.designation_id) ?? 'Assigned'
              : 'Unassigned'
          }
          managerLabel={
            selectedEmployee.manager_id
              ? empNameMap.get(selectedEmployee.manager_id) ??
                selectedEmployee.manager_id.slice(0, 8)
              : 'None'
          }
          canUpdate={canUpdate}
          canManage={canManage}
          onClose={() => setSelectedEmployee(null)}
          onEdit={(emp) => {
            setSelectedEmployee(null);
            setEditingEmployee(emp);
          }}
          onDeactivate={(emp) => setConfirmDeactivate(emp)}
          onReactivate={handleReactivate}
          onTerminate={handleTerminate}
        />
      )}

      <ErpSection
        title="Employees"
        description="Search and filter employees across authorized branches and departments."
      >
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <ErpSearchInput
            id="employee-search"
            value={search}
            onChange={(val) => {
              setPage(1);
              setSearch(val);
            }}
            placeholder="Search by code, name, or email..."
            label="Search employees"
          />
          <div className="flex flex-wrap items-center gap-2">
            {(!activeBranchId || activeBranchId === 'ALL') && branches.length > 0 && (
              <select
                aria-label="Filter by branch"
                value={branchFilter}
                onChange={(e) => {
                  setPage(1);
                  setBranchFilter(e.target.value);
                }}
                className={SELECT_CLASS}
              >
                <option value="">All Branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.name}
                  </option>
                ))}
              </select>
            )}
            {departments.length > 0 && (
              <select
                aria-label="Filter by department"
                value={deptFilter}
                onChange={(e) => {
                  setPage(1);
                  setDeptFilter(e.target.value);
                }}
                className={SELECT_CLASS}
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            )}
            {designations.length > 0 && (
              <select
                aria-label="Filter by designation"
                value={desigFilter}
                onChange={(e) => {
                  setPage(1);
                  setDesigFilter(e.target.value);
                }}
                className={SELECT_CLASS}
              >
                <option value="">All Designations</option>
                {designations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            )}
            <select
              aria-label="Filter by employment status"
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value as EmploymentStatus | '');
              }}
              className={SELECT_CLASS}
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="terminated">Terminated</option>
            </select>
          </div>
        </div>

        {loading && <ErpLoadingState rows={5} label="Loading employees" />}
        {!loading && error && (
          <ErpErrorState message={error} onRetry={() => void reload()} />
        )}
        {!loading && !error && listData && (
          <>
            <ErpDataTable
              columns={columns}
              rows={listData.items}
              getRowKey={(e) => e.id}
              serialOffset={(listData.page - 1) * listData.page_size}
              exportTitle="Employees List"
              emptyState={
                <ErpEmptyState
                  icon={<ErpUsersIcon className="h-5 w-5" />}
                  title="No employees found"
                  description="No employee records match your current search or filter criteria."
                />
              }
            />
            <ErpPagination
              page={listData.page}
              pageSize={listData.page_size}
              total={listData.total}
              totalPages={listData.total_pages}
              onPageChange={setPage}
              disabled={loading}
            />
          </>
        )}
      </ErpSection>

      <ErpConfirmDialog
        open={Boolean(confirmDeactivate)}
        title="Deactivate Employee"
        description={
          confirmDeactivate
            ? `Deactivate ${confirmDeactivate.first_name} ${confirmDeactivate.last_name} (${confirmDeactivate.employee_code})?`
            : ''
        }
        confirmLabel="Deactivate"
        busy={deactivating}
        onConfirm={() => void handleDeactivate()}
        onCancel={() => setConfirmDeactivate(null)}
      />
    </div>
  );
}
