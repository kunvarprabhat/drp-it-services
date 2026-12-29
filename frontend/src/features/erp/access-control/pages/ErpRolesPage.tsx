'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '../../auth/AuthContext';
import ErpConfirmDialog from '../../components/ErpConfirmDialog';
import ErpDataTable, { type ErpColumn } from '../../components/ErpDataTable';
import ErpEmptyState from '../../components/ErpEmptyState';
import ErpErrorState from '../../components/ErpErrorState';
import ErpFormField from '../../components/ErpFormField';
import { ErpShieldIcon } from '../../components/ErpIcons';
import ErpLoadingState from '../../components/ErpLoadingState';
import ErpPageHeader from '../../components/ErpPageHeader';
import ErpSearchInput from '../../components/ErpSearchInput';
import ErpSection from '../../components/ErpSection';
import ErpStatusBadge from '../../components/ErpStatusBadge';
import { accessControlService } from '../api/accessControlService';
import type {
  PermissionItem,
  RoleItem,
  RoleScopeType,
} from '../types/accessControl.types';
import {
  type ValidationErrors,
  groupPermissionsByResource,
  validateCreateRoleInput,
} from '../validation/accessControlValidation';

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2b7bba] focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/15';

export default function ErpRolesPage() {
  const { showToast } = useToast();
  const { user: currentUser, hasPermission, refreshUser } = useAuth();
  const canManageRoles = hasPermission('roles:manage');

  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [permissions, setPermissions] = useState<PermissionItem[]>([]);
  const [loading, setLoading] = useState(canManageRoles);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [scopeType, setScopeType] = useState<RoleScopeType>('branch');
  const [description, setDescription] = useState('');
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [selectedRole, setSelectedRole] = useState<RoleItem | null>(null);
  const [selectedCodes, setSelectedCodes] = useState<Set<string>>(new Set());
  const [permConfirmOpen, setPermConfirmOpen] = useState(false);
  const [permSaving, setPermSaving] = useState(false);
  const [permResult, setPermResult] = useState<PermissionItem[] | null>(null);
  const [permError, setPermError] = useState<string | null>(null);

  const [editingRole, setEditingRole] = useState<RoleItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState(false);

  const [deactivateTarget, setDeactivateTarget] = useState<RoleItem | null>(null);
  const [deactivating, setDeactivating] = useState(false);

  const reload = useCallback(async () => {
    if (!canManageRoles) return;
    setLoading(true);
    setError(null);
    try {
      const [rolesRes, permsRes] = await Promise.all([
        accessControlService.listRoles(),
        accessControlService.listPermissions(),
      ]);
      setRoles(rolesRes);
      setPermissions(permsRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load RBAC catalog.');
    } finally {
      setLoading(false);
    }
  }, [canManageRoles]);

  useEffect(() => {
    if (!canManageRoles) return;
    let cancelled = false;
    Promise.all([
      accessControlService.listRoles(),
      accessControlService.listPermissions(),
    ])
      .then(([rolesRes, permsRes]) => {
        if (!cancelled) {
          setRoles(rolesRes);
          setPermissions(permsRes);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load RBAC catalog.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [canManageRoles]);

  const filteredRoles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return roles;
    return roles.filter(
      (r) =>
        r.code.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.scope_type.toLowerCase().includes(q)
    );
  }, [roles, search]);

  const groupedPermissions = useMemo(
    () => groupPermissionsByResource(permissions),
    [permissions]
  );

  if (!canManageRoles) {
    return (
      <div className="space-y-6">
        <ErpPageHeader
          title="Roles & Permissions"
          description="Company, branch, and department-scoped RBAC policy configuration."
        />
        <ErpEmptyState
          icon={<ErpShieldIcon className="h-5 w-5" />}
          title="RBAC Access Restricted"
          description="You need the roles:manage permission to view or configure roles and permissions."
        />
      </div>
    );
  }

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    const errors = validateCreateRoleInput({
      code,
      name,
      scope_type: scopeType,
      description: description || null,
    });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setCreating(true);
    setCreateError(null);
    try {
      await accessControlService.createRole({
        code: code.trim(),
        name: name.trim(),
        scope_type: scopeType,
        description: description.trim() || null,
      });
      showToast('Role created successfully.', 'success');
      setShowCreate(false);
      setCode('');
      setName('');
      setDescription('');
      await reload();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create role.');
    } finally {
      setCreating(false);
    }
  };

  const canGrantPermission = (permCode: string): boolean => {
    if (currentUser?.is_company_admin) return true;
    return currentUser?.permissions.includes(permCode) ?? false;
  };

  const togglePermission = (permCode: string) => {
    if (!canGrantPermission(permCode)) return;
    setSelectedCodes((prev) => {
      const next = new Set(prev);
      if (next.has(permCode)) next.delete(permCode);
      else next.add(permCode);
      return next;
    });
  };

  const handleSavePermissions = async () => {
    if (!selectedRole || permSaving) return;
    setPermSaving(true);
    setPermError(null);
    try {
      const updated = await accessControlService.updateRolePermissions(
        selectedRole.id,
        Array.from(selectedCodes)
      );
      setPermResult(updated);
      showToast('Role permissions updated.', 'success');
      setPermConfirmOpen(false);
      await refreshUser();
    } catch (err) {
      setPermError(
        err instanceof Error ? err.message : 'Failed to update role permissions.'
      );
      setPermConfirmOpen(false);
    } finally {
      setPermSaving(false);
    }
  };

  const handleUpdateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRole || editSaving) return;
    if (editName.trim().length < 2) {
      setEditError('Role name must be at least 2 characters.');
      return;
    }
    setEditSaving(true);
    setEditError(null);
    try {
      await accessControlService.updateRole(editingRole.id, {
        name: editName.trim(),
        description: editDescription.trim() || null,
        clear_description: !editDescription.trim(),
      });
      showToast('Role updated successfully.', 'success');
      setEditingRole(null);
      await reload();
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Failed to update role.');
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeactivateRole = async () => {
    if (!deactivateTarget || deactivating) return;
    setDeactivating(true);
    try {
      await accessControlService.deactivateRole(deactivateTarget.id);
      showToast(`Role "${deactivateTarget.name}" deactivated.`, 'success');
      setDeactivateTarget(null);
      await reload();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to deactivate role.',
        'error'
      );
      setDeactivateTarget(null);
    } finally {
      setDeactivating(false);
    }
  };

  const roleColumns: ErpColumn<RoleItem>[] = [
    {
      key: 'code',
      header: 'Code',
      render: (r) => <span className="font-mono font-semibold text-slate-900">{r.code}</span>,
    },
    {
      key: 'name',
      header: 'Role Name',
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.name}</p>
          {r.description && <p className="text-[11px] text-slate-500">{r.description}</p>}
        </div>
      ),
    },
    {
      key: 'scope',
      header: 'Scope',
      render: (r) => (
        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-700">
          {r.scope_type}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Origin',
      render: (r) => (r.is_system ? 'System' : 'Custom'),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <ErpStatusBadge active={r.is_active} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (r) => (
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedRole(r);
              setEditingRole(null);
              setSelectedCodes(new Set());
              setPermResult(null);
              setPermError(null);
              void accessControlService
                .getRolePermissions(r.id)
                .then((existing) => {
                  setSelectedCodes(new Set(existing.map((p) => p.code)));
                })
                .catch((err) => {
                  setPermError(
                    err instanceof Error
                      ? err.message
                      : 'Failed to load existing role permissions.'
                  );
                });
            }}
            className="text-xs font-medium text-[#2b7bba] hover:underline"
          >
            Configure Permissions
          </button>
          {!r.is_system && (
            <>
              <button
                type="button"
                onClick={() => {
                  setSelectedRole(null);
                  setEditingRole(r);
                  setEditName(r.name);
                  setEditDescription(r.description ?? '');
                  setEditError(null);
                }}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline"
              >
                Edit
              </button>
              {r.is_active && (
                <button
                  type="button"
                  onClick={() => setDeactivateTarget(r)}
                  className="text-xs font-medium text-rose-600 hover:underline"
                >
                  Deactivate
                </button>
              )}
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <ErpPageHeader
        title="Roles & Permissions"
        description="Define scoped RBAC roles and manage module permission mappings."
        actions={
          !showCreate ? (
            <button
              type="button"
              onClick={() => {
                setFieldErrors({});
                setCreateError(null);
                setShowCreate(true);
              }}
              className="rounded-lg bg-[#2b7bba] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#236599]"
            >
              + Create Role
            </button>
          ) : null
        }
      />

      {showCreate && (
        <form
          onSubmit={(e) => void handleCreateRole(e)}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">Create Custom Role</h2>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Close
            </button>
          </div>
          {createError && <ErpErrorState title="Create failed" message={createError} />}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <ErpFormField id="role-code" label="Role Code" required error={fieldErrors.code}>
              <input
                id="role-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. branch_hr_lead"
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <ErpFormField id="role-name" label="Role Name" required error={fieldErrors.name}>
              <input
                id="role-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Branch HR Lead"
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <ErpFormField id="role-scope" label="Default Scope" required>
              <select
                id="role-scope"
                value={scopeType}
                onChange={(e) => setScopeType(e.target.value as RoleScopeType)}
                className={INPUT_CLASS}
              >
                <option value="company">Company</option>
                <option value="branch">Branch</option>
                <option value="department">Department</option>
              </select>
            </ErpFormField>
          </div>
          <ErpFormField id="role-desc" label="Description (Optional)">
            <input
              id="role-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>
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
              disabled={creating}
              className="rounded-lg bg-[#2b7bba] px-4 py-2 text-xs font-semibold text-white hover:bg-[#236599] disabled:opacity-50"
            >
              {creating ? 'Creating...' : 'Create Role'}
            </button>
          </div>
        </form>
      )}

      {editingRole && (
        <form
          onSubmit={(e) => void handleUpdateRole(e)}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Edit Role — {editingRole.code}
            </h2>
            <button
              type="button"
              onClick={() => setEditingRole(null)}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Close
            </button>
          </div>
          {editError && <ErpErrorState title="Update failed" message={editError} />}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ErpFormField id="edit-role-name" label="Role Name" required>
              <input
                id="edit-role-name"
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <ErpFormField id="edit-role-desc" label="Description (Optional)">
              <input
                id="edit-role-desc"
                type="text"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className={INPUT_CLASS}
              />
            </ErpFormField>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setEditingRole(null)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={editSaving}
              className="rounded-lg bg-[#2b7bba] px-4 py-2 text-xs font-semibold text-white hover:bg-[#236599] disabled:opacity-50"
            >
              {editSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      {selectedRole && (
        <ErpSection
          title={`Assign Permissions — ${selectedRole.name} (${selectedRole.code})`}
          description="Select the permissions to assign via PUT /roles/{id}/permissions. Permissions you do not hold are locked to prevent privilege escalation."
          headerAction={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedRole(null)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => setPermConfirmOpen(true)}
                className="rounded-lg bg-[#2b7bba] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#236599]"
              >
                Save Permissions ({selectedCodes.size})
              </button>
            </div>
          }
        >
          {permError && <ErpErrorState message={permError} />}
          {permResult && (
            <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              Updated {selectedRole.name}: {permResult.length} permission(s) assigned.
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {groupedPermissions.map((group) => (
              <div
                key={group.resource}
                className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 space-y-2.5"
              >
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  {group.label}
                </h3>
                <div className="space-y-2">
                  {group.items.map((perm) => {
                    const allowed = canGrantPermission(perm.code);
                    return (
                      <label
                        key={perm.id}
                        className={`flex items-start gap-2.5 rounded border border-slate-200 bg-white p-2.5 text-xs ${
                          allowed ? 'cursor-pointer hover:border-slate-300' : 'opacity-60'
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={!allowed}
                          checked={selectedCodes.has(perm.code)}
                          onChange={() => togglePermission(perm.code)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#2b7bba]"
                        />
                        <div>
                          <p className="font-mono font-semibold text-slate-900">
                            {perm.code}{' '}
                            <span className="font-sans font-normal capitalize text-slate-500">
                              ({perm.action})
                            </span>
                          </p>
                          {perm.description && (
                            <p className="text-[11px] text-slate-500">{perm.description}</p>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </ErpSection>
      )}

      <ErpSection title="Roles" description="System and custom RBAC roles.">
        <div className="mb-4">
          <ErpSearchInput
            id="role-search"
            value={search}
            onChange={setSearch}
            placeholder="Search roles by code, name, or scope..."
            label="Search roles"
          />
        </div>
        {loading && <ErpLoadingState rows={4} label="Loading roles" />}
        {!loading && error && (
          <ErpErrorState message={error} onRetry={() => void reload()} />
        )}
        {!loading && !error && (
          <ErpDataTable
            columns={roleColumns}
            rows={filteredRoles}
            getRowKey={(r) => r.id}
            exportTitle="Roles List"
            emptyState={
              <ErpEmptyState
                icon={<ErpShieldIcon className="h-5 w-5" />}
                title="No roles found"
                description="No roles match your search criteria."
              />
            }
          />
        )}
      </ErpSection>

      <ErpSection
        title="Backend Permission Catalog"
        description="Read-only reference of all permissions returned by GET /api/v1/permissions."
      >
        {!loading && !error && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {groupedPermissions.map((group) => (
              <div
                key={group.resource}
                className="rounded-lg border border-slate-200 bg-white p-4 space-y-2"
              >
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  {group.label}
                </h3>
                <ul className="space-y-1 text-xs">
                  {group.items.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-2">
                      <span className="font-mono text-slate-800">{p.code}</span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] capitalize text-slate-600">
                        {p.action}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </ErpSection>

      <ErpConfirmDialog
        open={permConfirmOpen}
        title="Replace Role Permissions"
        description={
          selectedRole
            ? `Replace all permissions on role "${selectedRole.name}" with the ${selectedCodes.size} selected permission(s)?`
            : ''
        }
        confirmLabel="Replace Permissions"
        busy={permSaving}
        onConfirm={() => void handleSavePermissions()}
        onCancel={() => setPermConfirmOpen(false)}
      />

      <ErpConfirmDialog
        open={Boolean(deactivateTarget)}
        title="Deactivate Role"
        description={
          deactivateTarget
            ? `Deactivate custom role "${deactivateTarget.name}" (${deactivateTarget.code})? Roles assigned to active users cannot be deactivated.`
            : ''
        }
        confirmLabel="Deactivate Role"
        busy={deactivating}
        onConfirm={() => void handleDeactivateRole()}
        onCancel={() => setDeactivateTarget(null)}
      />
    </div>
  );
}
