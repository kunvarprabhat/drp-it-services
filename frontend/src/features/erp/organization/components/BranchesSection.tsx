'use client';

import { useCallback, useState } from 'react';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '../../auth/AuthContext';
import ErpConfirmDialog from '../../components/ErpConfirmDialog';
import ErpDataTable, { type ErpColumn } from '../../components/ErpDataTable';
import ErpEmptyState from '../../components/ErpEmptyState';
import ErpErrorState from '../../components/ErpErrorState';
import ErpFormField from '../../components/ErpFormField';
import GeographyFields from '../../geography/components/GeographyFields';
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
  CreateBranchInput,
  UpdateBranchInput,
} from '../types/organization.types';
import {
  type ValidationErrors,
  validateBranchInput,
} from '../validation/organizationValidation';

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2b7bba] focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/15';

interface BranchFormState {
  code: string;
  name: string;
  is_head_office: boolean;
  email: string;
  phone: string;
  address_line1: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
  timezone: string;
}

const EMPTY_FORM: BranchFormState = {
  code: '',
  name: '',
  is_head_office: false,
  email: '',
  phone: '',
  address_line1: '',
  city: '',
  state: '',
  country: '',
  postal_code: '',
  timezone: 'Asia/Kolkata',
};

export default function BranchesSection() {
  const { showToast } = useToast();
  const { hasPermission, refreshUser } = useAuth();
  const canRead = hasPermission('branches:read');
  const canCreate = hasPermission('branches:create');
  const canUpdate = hasPermission('branches:update');

  const fetcher = useCallback(
    (page: number, activeOnly: boolean, search: string, isActive: boolean | null) =>
      organizationService.listBranches({
        page,
        pageSize: 10,
        activeOnly,
        search,
        isActive,
      }),
    []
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
  } = useOrganizationList<Branch>(fetcher, canRead);

  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<BranchFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [confirmDeactivate, setConfirmDeactivate] = useState<Branch | null>(null);
  const [deactivating, setDeactivating] = useState(false);

  const filteredRows = data?.items ?? [];

  if (!canRead) {
    return (
      <ErpEmptyState
        icon={<ErpBuildingIcon className="h-5 w-5" />}
        title="Branches Access Restricted"
        description="You need the branches:read permission to view DRP IT Services branches."
      />
    );
  }

  const openCreate = () => {
    setEditingBranch(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setSubmitError(null);
    setShowCreate(true);
  };

  const openEdit = (branch: Branch) => {
    setShowCreate(false);
    setEditingBranch(branch);
    setForm({
      code: branch.code,
      name: branch.name,
      is_head_office: branch.is_head_office,
      email: branch.email ?? '',
      phone: branch.phone ?? '',
      address_line1: branch.address_line1 ?? '',
      city: branch.city ?? '',
      state: branch.state ?? '',
      country: branch.country ?? '',
      postal_code: branch.postal_code ?? '',
      timezone: branch.timezone,
    });
    setFieldErrors({});
    setSubmitError(null);
  };

  const closeForm = () => {
    setShowCreate(false);
    setEditingBranch(null);
    setFieldErrors({});
    setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const isCreate = !editingBranch;
    const errors = validateBranchInput(form, isCreate);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      if (isCreate) {
        const payload: CreateBranchInput = {
          code: form.code.trim(),
          name: form.name.trim(),
          is_head_office: form.is_head_office,
          email: form.email.trim() || null,
          phone: form.phone.trim() || null,
          address_line1: form.address_line1.trim() || null,
          city: form.city.trim() || null,
          state: form.state.trim() || null,
          country: form.country.trim() || null,
          postal_code: form.postal_code.trim() || null,
          timezone: form.timezone.trim(),
        };
        await organizationService.createBranch(payload);
        showToast('Branch created successfully.', 'success');
      } else if (editingBranch) {
        const payload: UpdateBranchInput = {
          name: form.name.trim(),
          is_head_office: form.is_head_office,
          email: form.email.trim() || null,
          phone: form.phone.trim() || null,
          address_line1: form.address_line1.trim() || null,
          city: form.city.trim() || null,
          state: form.state.trim() || null,
          country: form.country.trim() || null,
          postal_code: form.postal_code.trim() || null,
          timezone: form.timezone.trim(),
        };
        await organizationService.updateBranch(editingBranch.id, payload);
        showToast('Branch updated successfully.', 'success');
      }
      closeForm();
      await Promise.all([reload(), refreshUser()]);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to save branch.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async () => {
    if (!confirmDeactivate || deactivating) return;
    setDeactivating(true);
    try {
      await organizationService.deactivateBranch(confirmDeactivate.id);
      showToast('Branch deactivated.', 'success');
      setConfirmDeactivate(null);
      await Promise.all([reload(), refreshUser()]);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to deactivate branch.');
      setConfirmDeactivate(null);
    } finally {
      setDeactivating(false);
    }
  };

  const handleReactivate = async (branch: Branch) => {
    try {
      await organizationService.reactivateBranch(branch.id);
      showToast('Branch reactivated.', 'success');
      await Promise.all([reload(), refreshUser()]);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to reactivate branch.');
    }
  };

  const columns: ErpColumn<Branch>[] = [
    {
      key: 'code',
      header: 'Code',
      render: (b) => <span className="font-mono font-semibold text-slate-900">{b.code}</span>,
    },
    {
      key: 'name',
      header: 'Branch Name',
      render: (b) => (
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-900">{b.name}</span>
          {b.is_head_office && (
            <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#2b7bba]">
              Head Office
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      render: (b) => [b.city, b.state, b.country].filter(Boolean).join(', ') || '—',
    },
    {
      key: 'timezone',
      header: 'Timezone',
      render: (b) => <span className="font-mono text-[11px]">{b.timezone}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (b) => <ErpStatusBadge active={b.is_active} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (b) => (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setSelectedBranch(b)}
            className="text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            View
          </button>
          {canUpdate && (
            <button
              type="button"
              onClick={() => openEdit(b)}
              className="text-xs font-medium text-[#2b7bba] hover:underline"
            >
              Edit
            </button>
          )}
          {canUpdate && b.is_active && (
            <button
              type="button"
              onClick={() => setConfirmDeactivate(b)}
              className="text-xs font-medium text-rose-600 hover:underline"
            >
              Deactivate
            </button>
          )}
          {canUpdate && !b.is_active && (
            <button
              type="button"
              onClick={() => void handleReactivate(b)}
              className="text-xs font-medium text-emerald-700 hover:underline"
            >
              Reactivate
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <ErpSection
      title="Branches"
      description="Manage DRP IT Services office locations and Head Office designation."
      headerAction={
        canCreate ? (
          <button
            type="button"
            onClick={openCreate}
            className="rounded-lg bg-[#2b7bba] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#236599]"
          >
            + Add Branch
          </button>
        ) : null
      }
    >
      {(showCreate || editingBranch) && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="mb-6 rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              {editingBranch ? `Edit Branch: ${editingBranch.code}` : 'Create Branch'}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              Close
            </button>
          </div>
          {submitError && <ErpErrorState title="Unable to save branch" message={submitError} />}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {!editingBranch && (
              <ErpFormField id="br-code" label="Branch Code" required error={fieldErrors.code}>
                <input
                  id="br-code"
                  type="text"
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  placeholder="e.g. BLR"
                  className={INPUT_CLASS}
                />
              </ErpFormField>
            )}
            <ErpFormField id="br-name" label="Branch Name" required error={fieldErrors.name}>
              <input
                id="br-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Bengaluru Engineering Hub"
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <ErpFormField id="br-tz" label="Timezone" required error={fieldErrors.timezone}>
              <input
                id="br-tz"
                type="text"
                value={form.timezone}
                onChange={(e) => setForm((f) => ({ ...f, timezone: e.target.value }))}
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <ErpFormField id="br-email" label="Email" error={fieldErrors.email}>
              <input
                id="br-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <ErpFormField id="br-phone" label="Phone" error={fieldErrors.phone}>
              <input
                id="br-phone"
                type="text"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <ErpFormField id="br-addr" label="Address Line 1">
              <input
                id="br-addr"
                type="text"
                value={form.address_line1}
                onChange={(e) => setForm((f) => ({ ...f, address_line1: e.target.value }))}
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <GeographyFields
              idPrefix="br"
              country={form.country}
              state={form.state}
              city={form.city}
              onChangeCountry={(val) => setForm((f) => ({ ...f, country: val }))}
              onChangeState={(val) => setForm((f) => ({ ...f, state: val }))}
              onChangeCity={(val) => setForm((f) => ({ ...f, city: val }))}
            />
            <ErpFormField id="br-postal" label="Postal Code">
              <input
                id="br-postal"
                type="text"
                value={form.postal_code}
                onChange={(e) => setForm((f) => ({ ...f, postal_code: e.target.value }))}
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <div className="flex items-center gap-2 pt-5">
              <input
                id="br-ho"
                type="checkbox"
                checked={form.is_head_office}
                onChange={(e) =>
                  setForm((f) => ({ ...f, is_head_office: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-[#2b7bba]"
              />
              <label htmlFor="br-ho" className="text-xs font-medium text-slate-700">
                Designate as Head Office
              </label>
            </div>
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
              {submitting ? 'Saving...' : editingBranch ? 'Save Branch' : 'Create Branch'}
            </button>
          </div>
        </form>
      )}

      {selectedBranch && (
        <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              Branch Details — {selectedBranch.code}
            </h3>
            <button
              type="button"
              onClick={() => setSelectedBranch(null)}
              className="text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              Dismiss
            </button>
          </div>
          <dl className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
            <div>
              <dt className="text-slate-500">Name</dt>
              <dd className="font-medium text-slate-900">{selectedBranch.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Email / Phone</dt>
              <dd className="text-slate-800">
                {selectedBranch.email || '—'} • {selectedBranch.phone || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Address</dt>
              <dd className="text-slate-800">
                {[
                  selectedBranch.address_line1,
                  selectedBranch.city,
                  selectedBranch.state,
                  selectedBranch.country,
                  selectedBranch.postal_code,
                ]
                  .filter(Boolean)
                  .join(', ') || '—'}
              </dd>
            </div>
          </dl>
        </div>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <ErpSearchInput
          id="branch-search"
          value={search}
          onChange={setSearch}
          placeholder="Filter current page by code, name, or city..."
          label="Search branches"
        />
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={activeOnly}
            onChange={(e) => setActiveOnly(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-[#2b7bba]"
          />
          Active branches only
        </label>
      </div>

      {loading && <ErpLoadingState rows={4} label="Loading branches" />}
      {!loading && error && <ErpErrorState message={error} onRetry={() => void reload()} />}
      {!loading && !error && data && (
        <>
          <ErpDataTable
            columns={columns}
            rows={filteredRows}
            getRowKey={(b) => b.id}
            serialOffset={(data.page - 1) * data.page_size}
            exportTitle="Branches List"
            emptyState={
              <ErpEmptyState
                icon={<ErpBuildingIcon className="h-5 w-5" />}
                title="No branches found"
                description="No branches match your current filter criteria."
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
        title="Deactivate Branch"
        description={
          confirmDeactivate
            ? `Deactivate branch "${confirmDeactivate.name}" (${confirmDeactivate.code})? Active employees or child records may block deactivation.`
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
