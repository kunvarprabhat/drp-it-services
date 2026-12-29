'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '../../auth/AuthContext';
import ErpConfirmDialog from '../../components/ErpConfirmDialog';
import ErpDataTable, { type ErpColumn } from '../../components/ErpDataTable';
import ErpEmptyState from '../../components/ErpEmptyState';
import ErpErrorState from '../../components/ErpErrorState';
import ErpFormField from '../../components/ErpFormField';
import { ErpUserCogIcon } from '../../components/ErpIcons';
import ErpLoadingState from '../../components/ErpLoadingState';
import ErpPageHeader from '../../components/ErpPageHeader';
import ErpPagination from '../../components/ErpPagination';
import ErpSearchInput from '../../components/ErpSearchInput';
import ErpSection from '../../components/ErpSection';
import ErpStatusBadge from '../../components/ErpStatusBadge';
import { employeeService } from '../../employees/api/employeeService';
import type { Employee } from '../../employees/types/employee.types';
import { organizationService } from '../../organization/api/organizationService';
import type { Branch, Department } from '../../organization/types/organization.types';
import { accessControlService } from '../api/accessControlService';
import type {
  ErpUser,
  PaginatedUsers,
  RoleItem,
  RoleScopeType,
  UserBranchAccess,
  UserBranchAccessInput,
  UserRoleAssignment,
  UserRoleAssignmentInput,
} from '../types/accessControl.types';
import {
  type ValidationErrors,
  validateBranchAccesses,
  validateCreateUserInput,
  validateRoleAssignments,
} from '../validation/accessControlValidation';

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2b7bba] focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/15';

export default function ErpUsersPage() {
  const { showToast } = useToast();
  const { user: currentUser, hasPermission, refreshUser, activeBranchId } = useAuth();
  const canRead = hasPermission('users:read');
  const canManageUsers = hasPermission('users:manage');
  const canAssignBranches = hasPermission('branches:assign');
  const canManageRoles = hasPermission('roles:manage');
  const canReadEmployees = hasPermission('employees:read');
  const canReadBranches = hasPermission('branches:read');
  const canReadDepts = hasPermission('departments:read');

  const [listData, setListData] = useState<PaginatedUsers | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [isActiveFilter, setIsActiveFilter] = useState<'' | 'true' | 'false'>('');
  const [branchFilter, setBranchFilter] = useState('');
  const [loading, setLoading] = useState(canRead);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  const [selectedUser, setSelectedUser] = useState<ErpUser | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [isCompanyAdmin, setIsCompanyAdmin] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [statusTarget, setStatusTarget] = useState<ErpUser | null>(null);
  const [statusBusy, setStatusBusy] = useState(false);

  // Role & Branch assignment state for selectedUser
  const [roleRows, setRoleRows] = useState<UserRoleAssignmentInput[]>([]);
  const [savedRoles, setSavedRoles] = useState<UserRoleAssignment[] | null>(null);
  const [roleSaving, setRoleSaving] = useState(false);
  const [roleError, setRoleError] = useState<string | null>(null);

  const [branchRows, setBranchRows] = useState<UserBranchAccessInput[]>([]);
  const [savedBranches, setSavedBranches] = useState<UserBranchAccess[] | null>(null);
  const [branchSaving, setBranchSaving] = useState(false);
  const [branchError, setBranchError] = useState<string | null>(null);

  // Edit profile state for selectedUser
  const [editEmail, setEditEmail] = useState('');
  const [editEmployeeId, setEditEmployeeId] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const parsedIsActive =
    isActiveFilter === 'true' ? true : isActiveFilter === 'false' ? false : null;

  const reload = useCallback(async () => {
    if (!canRead) return;
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await accessControlService.listUsers(page, 10, {
        search,
        isActive: parsedIsActive,
        branchId: branchFilter || null,
      });
      if (seq === seqRef.current) setListData(res);
    } catch (err) {
      if (seq === seqRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to load users.');
      }
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, [canRead, page, search, parsedIsActive, branchFilter]);

  useEffect(() => {
    if (!canRead) return;
    let cancelled = false;
    const seq = ++seqRef.current;
    accessControlService
      .listUsers(page, 10, {
        search,
        isActive: parsedIsActive,
        branchId: branchFilter || null,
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
          setError(err instanceof Error ? err.message : 'Failed to load users.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [canRead, page, search, parsedIsActive, branchFilter]);

  useEffect(() => {
    if (!canRead) return;
    let cancelled = false;
    if (canReadEmployees) {
      void employeeService
        .listEmployees({ page: 1, pageSize: 100, activeBranchId })
        .then((r) => {
          if (!cancelled) setEmployees(r.items);
        })
        .catch(() => {});
    }
    if (canManageRoles) {
      void accessControlService
        .listRoles()
        .then((r) => {
          if (!cancelled) setRoles(r);
        })
        .catch(() => {});
    }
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
        .listDepartments({ page: 1, pageSize: 100, activeOnly: true })
        .then((r) => {
          if (!cancelled) setDepartments(r.items);
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [canRead, canReadEmployees, canManageRoles, canReadBranches, canReadDepts, activeBranchId]);

  const employeeMap = useMemo(() => {
    const map = new Map<string, Employee>();
    for (const e of employees) map.set(e.id, e);
    return map;
  }, [employees]);

  const filteredUsers = listData?.items ?? [];

  if (!canRead) {
    return (
      <div className="space-y-6">
        <ErpPageHeader
          title="User Management"
          description="ERP login accounts, role assignments, and branch access."
        />
        <ErpEmptyState
          icon={<ErpUserCogIcon className="h-5 w-5" />}
          title="Users Access Restricted"
          description="You need the users:read permission to view ERP user accounts."
        />
      </div>
    );
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const errors = validateCreateUserInput({
      email,
      password,
      employee_id: employeeId || null,
      is_company_admin: isCompanyAdmin,
    });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await accessControlService.createUser({
        email: email.trim(),
        password,
        employee_id: employeeId || null,
        is_company_admin: Boolean(currentUser?.is_company_admin && isCompanyAdmin),
      });
      showToast('User account created successfully.', 'success');
      setShowCreate(false);
      setEmail('');
      setPassword('');
      setEmployeeId('');
      setIsCompanyAdmin(false);
      setPage(1);
      await reload();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to create user.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!statusTarget || statusBusy) return;
    setStatusBusy(true);
    try {
      const updated = await accessControlService.updateUserStatus(
        statusTarget.id,
        !statusTarget.is_active
      );
      showToast(
        updated.is_active ? 'User activated.' : 'User deactivated.',
        'success'
      );
      if (selectedUser?.id === updated.id) setSelectedUser(updated);
      setStatusTarget(null);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user status.');
      setStatusTarget(null);
    } finally {
      setStatusBusy(false);
    }
  };

  const openUserDetails = async (u: ErpUser) => {
    setShowCreate(false);
    setSavedRoles(null);
    setSavedBranches(null);
    setRoleError(null);
    setBranchError(null);
    setRoleRows([]);
    setBranchRows([]);
    setEditError(null);
    setEditEmail(u.email);
    setEditEmployeeId(u.employee_id ?? '');
    try {
      const [fresh, existingRoles, existingBranches] = await Promise.all([
        accessControlService.getUser(u.id),
        accessControlService.getUserRoles(u.id),
        accessControlService.getUserBranches(u.id),
      ]);
      setSelectedUser(fresh);
      setEditEmail(fresh.email);
      setEditEmployeeId(fresh.employee_id ?? '');
      setRoleRows(
        existingRoles.map((r) => ({
          role_id: r.role_id,
          scope_type: r.scope_type,
          scope_id: r.scope_id,
        }))
      );
      setBranchRows(
        existingBranches.map((b) => ({
          branch_id: b.branch_id,
          is_default: b.is_default,
          can_manage: b.can_manage,
        }))
      );
    } catch {
      setSelectedUser(u);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || editSaving) return;
    if (!editEmail.trim() || !editEmail.includes('@')) {
      setEditError('Please enter a valid email address.');
      return;
    }
    setEditSaving(true);
    setEditError(null);
    try {
      const updated = await accessControlService.updateUser(selectedUser.id, {
        email: editEmail.trim(),
        employee_id: editEmployeeId || null,
        clear_employee_id: !editEmployeeId,
      });
      setSelectedUser(updated);
      showToast('User profile updated.', 'success');
      await reload();
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Failed to update user profile.');
    } finally {
      setEditSaving(false);
    }
  };

  const handleSaveRoles = async () => {
    if (!selectedUser || roleSaving) return;
    const err = validateRoleAssignments(roleRows);
    if (err) {
      setRoleError(err);
      return;
    }
    setRoleSaving(true);
    setRoleError(null);
    try {
      const result = await accessControlService.assignUserRoles(selectedUser.id, roleRows);
      setSavedRoles(result);
      showToast('User role assignments updated.', 'success');
      if (selectedUser.id === currentUser?.user_id) {
        await refreshUser();
      }
    } catch (e) {
      setRoleError(e instanceof Error ? e.message : 'Failed to assign roles.');
    } finally {
      setRoleSaving(false);
    }
  };

  const handleSaveBranches = async () => {
    if (!selectedUser || branchSaving) return;
    const err = validateBranchAccesses(branchRows);
    if (err) {
      setBranchError(err);
      return;
    }
    setBranchSaving(true);
    setBranchError(null);
    try {
      const result = await accessControlService.assignUserBranches(
        selectedUser.id,
        branchRows
      );
      setSavedBranches(result);
      showToast('User branch access updated.', 'success');
      if (selectedUser.id === currentUser?.user_id) {
        await refreshUser();
      }
    } catch (e) {
      setBranchError(e instanceof Error ? e.message : 'Failed to assign branches.');
    } finally {
      setBranchSaving(false);
    }
  };

  const columns: ErpColumn<ErpUser>[] = [
    {
      key: 'email',
      header: 'User Email',
      render: (u) => (
        <div>
          <p className="font-medium text-slate-900">{u.email}</p>
          {u.is_company_admin && (
            <span className="inline-block rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
              Company Admin
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'employee',
      header: 'Linked Employee',
      render: (u) => {
        if (!u.employee_id) return <span className="text-slate-400">Unlinked</span>;
        const emp = employeeMap.get(u.employee_id);
        return emp
          ? `${emp.employee_code} — ${emp.first_name} ${emp.last_name}`
          : u.employee_id.slice(0, 8);
      },
    },
    {
      key: 'last_login',
      header: 'Last Login',
      render: (u) =>
        u.last_login_at ? new Date(u.last_login_at).toLocaleString() : 'Never',
    },
    {
      key: 'status',
      header: 'Status',
      render: (u) => <ErpStatusBadge active={u.is_active} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (u) => (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => void openUserDetails(u)}
            className="text-xs font-medium text-[#2b7bba] hover:underline"
          >
            Manage
          </button>
          {canManageUsers && u.id !== currentUser?.user_id && (
            <button
              type="button"
              onClick={() => setStatusTarget(u)}
              className={`text-xs font-medium hover:underline ${
                u.is_active ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              {u.is_active ? 'Deactivate' : 'Activate'}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <ErpPageHeader
        title="User Management"
        description="Provision ERP login accounts, manage activation status, and assign scoped roles and branches."
        actions={
          canManageUsers && !showCreate ? (
            <button
              type="button"
              onClick={() => {
                setSelectedUser(null);
                setFieldErrors({});
                setSubmitError(null);
                setShowCreate(true);
              }}
              className="rounded-lg bg-[#2b7bba] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#236599]"
            >
              + Create User
            </button>
          ) : null
        }
      />

      {showCreate && (
        <form
          onSubmit={(e) => void handleCreateUser(e)}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">Create ERP User</h2>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Close
            </button>
          </div>
          {submitError && <ErpErrorState title="Create failed" message={submitError} />}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ErpFormField id="usr-email" label="Work Email" required error={fieldErrors.email}>
              <input
                id="usr-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@drpits.com"
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <ErpFormField
              id="usr-pass"
              label="Initial Password"
              required
              error={fieldErrors.password}
              hint="Minimum 8 characters. Password is never stored or displayed in plaintext."
            >
              <input
                id="usr-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <ErpFormField id="usr-emp" label="Link Employee (Optional)">
              <select
                id="usr-emp"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">No linked employee</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.employee_code} — {e.first_name} {e.last_name}
                  </option>
                ))}
              </select>
            </ErpFormField>
            {currentUser?.is_company_admin && (
              <div className="flex items-center gap-2 pt-5">
                <input
                  id="usr-admin"
                  type="checkbox"
                  checked={isCompanyAdmin}
                  onChange={(e) => setIsCompanyAdmin(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#2b7bba]"
                />
                <label htmlFor="usr-admin" className="text-xs font-medium text-slate-700">
                  Grant Company Admin privileges
                </label>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#2b7bba] px-4 py-2 text-xs font-semibold text-white hover:bg-[#236599] disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      )}

      {selectedUser && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
          <div className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-bold text-slate-900">{selectedUser.email}</h2>
                <ErpStatusBadge active={selectedUser.is_active} />
                {selectedUser.is_company_admin && (
                  <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                    Company Admin
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                User ID: <span className="font-mono">{selectedUser.id}</span> • Created:{' '}
                {new Date(selectedUser.created_at).toLocaleDateString()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedUser(null)}
              className="self-start rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Close
            </button>
          </div>

          {selectedUser.id === currentUser?.user_id && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs space-y-1">
              <p className="font-semibold text-slate-900">Your Effective Session Access</p>
              <p className="text-slate-600">
                Roles: {currentUser.roles.join(', ') || 'None'} • Permissions:{' '}
                {currentUser.permissions.length} granted
              </p>
            </div>
          )}

          {/* Safe Profile Edit (email + employee link) */}
          {canManageUsers && (!selectedUser.is_company_admin || currentUser?.is_company_admin) && (
            <form
              onSubmit={(e) => void handleSaveProfile(e)}
              className="space-y-3 border-t border-slate-100 pt-4"
            >
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Edit User Profile
                </h3>
                <p className="text-[11px] text-slate-500">
                  Updates email and linked employee via PATCH /users/{'{id}'}. Password and roles cannot be changed here.
                </p>
              </div>
              {editError && <ErpErrorState message={editError} />}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <ErpFormField id="edit-usr-email" label="Work Email" required>
                  <input
                    id="edit-usr-email"
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </ErpFormField>
                <ErpFormField id="edit-usr-emp" label="Linked Employee">
                  <select
                    id="edit-usr-emp"
                    value={editEmployeeId}
                    onChange={(e) => setEditEmployeeId(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    <option value="">No linked employee</option>
                    {employees.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.employee_code} — {e.first_name} {e.last_name}
                      </option>
                    ))}
                  </select>
                </ErpFormField>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={editSaving}
                    className="rounded-lg bg-[#2b7bba] px-4 py-2 text-xs font-semibold text-white hover:bg-[#236599] disabled:opacity-50"
                  >
                    {editSaving ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Role Assignment */}
          {canManageUsers && canManageRoles && (
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Replace User Role Assignments
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Saving replaces this user&apos;s role assignments via PUT /users/{'{id}'}/roles.
                    Assigning a role does not bypass branch access restrictions.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setRoleRows((r) => [
                      ...r,
                      { role_id: roles[0]?.id ?? '', scope_type: 'branch', scope_id: null },
                    ])
                  }
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  + Add Role
                </button>
              </div>
              {roleError && <ErpErrorState message={roleError} />}
              {roleRows.map((row, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                  <select
                    aria-label="Role"
                    value={row.role_id}
                    onChange={(e) =>
                      setRoleRows((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, role_id: e.target.value } : item
                        )
                      )
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="">Select role...</option>
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.code})
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Scope Type"
                    value={row.scope_type}
                    onChange={(e) =>
                      setRoleRows((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                scope_type: e.target.value as RoleScopeType,
                                scope_id: null,
                              }
                            : item
                        )
                      )
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="company">Company-Wide</option>
                    <option value="branch">Branch</option>
                    <option value="department">Department</option>
                  </select>
                  {row.scope_type === 'branch' ? (
                    <select
                      aria-label="Scope Branch"
                      value={row.scope_id ?? ''}
                      onChange={(e) =>
                        setRoleRows((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, scope_id: e.target.value || null }
                              : item
                          )
                        )
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="">Select branch...</option>
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} — {b.name}
                        </option>
                      ))}
                    </select>
                  ) : row.scope_type === 'department' ? (
                    <select
                      aria-label="Scope Department"
                      value={row.scope_id ?? ''}
                      onChange={(e) =>
                        setRoleRows((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, scope_id: e.target.value || null }
                              : item
                          )
                        )
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="">Select department...</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.code} — {d.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="flex items-center px-2 text-xs text-slate-500">
                      DRP IT Services (Company)
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setRoleRows((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    Remove
                  </button>
                </div>
              ))}
              {roleRows.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleSaveRoles()}
                    disabled={roleSaving}
                    className="rounded-lg bg-[#2b7bba] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#236599] disabled:opacity-50"
                  >
                    {roleSaving ? 'Saving Roles...' : 'Save Role Assignments'}
                  </button>
                </div>
              )}
              {savedRoles && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                  Updated roles ({savedRoles.length}):{' '}
                  {savedRoles.map((r) => `${r.role_name} [${r.scope_type}]`).join(', ') ||
                    'Cleared'}
                </div>
              )}
            </div>
          )}

          {/* Branch Access Assignment */}
          {canAssignBranches && (
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Replace User Branch Access
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Controls which branches this user can select via X-Branch-Id.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setBranchRows((prev) => [
                      ...prev,
                      {
                        branch_id: branches[0]?.id ?? '',
                        is_default: prev.length === 0,
                        can_manage: false,
                      },
                    ])
                  }
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  + Add Branch
                </button>
              </div>
              {branchError && <ErpErrorState message={branchError} />}
              {branchRows.map((row, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                  <select
                    aria-label="Branch"
                    value={row.branch_id}
                    onChange={(e) =>
                      setBranchRows((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, branch_id: e.target.value } : item
                        )
                      )
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="">Select branch...</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.code} — {b.name}
                      </option>
                    ))}
                  </select>
                  <label className="flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={row.is_default}
                      onChange={(e) =>
                        setBranchRows((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, is_default: e.target.checked } : item
                          )
                        )
                      }
                    />
                    Default Branch
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={row.can_manage}
                      onChange={(e) =>
                        setBranchRows((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, can_manage: e.target.checked } : item
                          )
                        )
                      }
                    />
                    Can Manage Branch
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setBranchRows((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    Remove
                  </button>
                </div>
              ))}
              {branchRows.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleSaveBranches()}
                    disabled={branchSaving}
                    className="rounded-lg bg-[#2b7bba] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#236599] disabled:opacity-50"
                  >
                    {branchSaving ? 'Saving Branches...' : 'Save Branch Access'}
                  </button>
                </div>
              )}
              {savedBranches && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                  Updated branch access ({savedBranches.length} branch(es) assigned).
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <ErpSection
        title="ERP User Accounts"
        description="Active and inactive login accounts for DRP IT Services."
      >
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <ErpSearchInput
            id="user-search"
            value={search}
            onChange={(val) => {
              setPage(1);
              setSearch(val);
            }}
            placeholder="Search users by email..."
            label="Search users"
          />
          <select
            aria-label="Filter users by status"
            value={isActiveFilter}
            onChange={(e) => {
              setPage(1);
              setIsActiveFilter(e.target.value as '' | 'true' | 'false');
            }}
            className={INPUT_CLASS}
          >
            <option value="">All Statuses</option>
            <option value="true">Active Only</option>
            <option value="false">Inactive Only</option>
          </select>
          <select
            aria-label="Filter users by branch"
            value={branchFilter}
            onChange={(e) => {
              setPage(1);
              setBranchFilter(e.target.value);
            }}
            className={INPUT_CLASS}
          >
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.name}
              </option>
            ))}
          </select>
        </div>

        {loading && <ErpLoadingState rows={4} label="Loading users" />}
        {!loading && error && (
          <ErpErrorState message={error} onRetry={() => void reload()} />
        )}
        {!loading && !error && listData && (
          <>
            <ErpDataTable
              columns={columns}
              rows={filteredUsers}
              getRowKey={(u) => u.id}
              serialOffset={(listData.page - 1) * listData.page_size}
              exportTitle="Users List"
              emptyState={
                <ErpEmptyState
                  icon={<ErpUserCogIcon className="h-5 w-5" />}
                  title="No users found"
                  description="No ERP user accounts match your filter."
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
        open={Boolean(statusTarget)}
        title={statusTarget?.is_active ? 'Deactivate User' : 'Activate User'}
        description={
          statusTarget
            ? `${statusTarget.is_active ? 'Deactivate' : 'Activate'} ERP account "${statusTarget.email}"?`
            : ''
        }
        confirmLabel={statusTarget?.is_active ? 'Deactivate' : 'Activate'}
        busy={statusBusy}
        onConfirm={() => void handleToggleStatus()}
        onCancel={() => setStatusTarget(null)}
      />
    </div>
  );
}
