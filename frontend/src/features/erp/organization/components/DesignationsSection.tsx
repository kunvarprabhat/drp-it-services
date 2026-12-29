'use client';

import { useCallback, useState } from 'react';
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
  CreateDesignationInput,
  Designation,
  UpdateDesignationInput,
} from '../types/organization.types';
import {
  type ValidationErrors,
  validateDesignationInput,
} from '../validation/organizationValidation';

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2b7bba] focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/15';

export default function DesignationsSection() {
  const { showToast } = useToast();
  const { hasPermission } = useAuth();
  const canRead = hasPermission('designations:read');
  const canManage = hasPermission('designations:manage');

  const fetcher = useCallback(
    (page: number, activeOnly: boolean, search: string, isActive: boolean | null) =>
      organizationService.listDesignations({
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
  } = useOrganizationList<Designation>(fetcher, canRead);

  const [editing, setEditing] = useState<Designation | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [level, setLevel] = useState('1');
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState<Designation | null>(null);
  const [deactivating, setDeactivating] = useState(false);

  const filteredRows = data?.items ?? [];

  if (!canRead) {
    return (
      <ErpEmptyState
        icon={<ErpBuildingIcon className="h-5 w-5" />}
        title="Designations Access Restricted"
        description="You need the designations:read permission to view job designations."
      />
    );
  }

  const openCreate = () => {
    setEditing(null);
    setCode('');
    setTitle('');
    setLevel('1');
    setFieldErrors({});
    setSubmitError(null);
    setShowCreate(true);
  };

  const openEdit = (d: Designation) => {
    setShowCreate(false);
    setEditing(d);
    setCode(d.code);
    setTitle(d.title);
    setLevel(String(d.level));
    setFieldErrors({});
    setSubmitError(null);
  };

  const closeForm = () => {
    setShowCreate(false);
    setEditing(null);
    setFieldErrors({});
    setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const isCreate = !editing;
    const parsedLevel = Number(level);
    const errors = validateDesignationInput(
      { code, title, level: parsedLevel },
      isCreate
    );
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      if (isCreate) {
        const payload: CreateDesignationInput = {
          code: code.trim(),
          title: title.trim(),
          level: parsedLevel,
        };
        await organizationService.createDesignation(payload);
        showToast('Designation created successfully.', 'success');
      } else if (editing) {
        const payload: UpdateDesignationInput = {
          title: title.trim(),
          level: parsedLevel,
        };
        await organizationService.updateDesignation(editing.id, payload);
        showToast('Designation updated successfully.', 'success');
      }
      closeForm();
      await reload();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to save designation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async () => {
    if (!confirmDeactivate || deactivating) return;
    setDeactivating(true);
    try {
      await organizationService.deactivateDesignation(confirmDeactivate.id);
      showToast('Designation deactivated.', 'success');
      setConfirmDeactivate(null);
      await reload();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to deactivate designation.'
      );
      setConfirmDeactivate(null);
    } finally {
      setDeactivating(false);
    }
  };

  const handleReactivate = async (desig: Designation) => {
    try {
      await organizationService.reactivateDesignation(desig.id);
      showToast('Designation reactivated.', 'success');
      await reload();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to reactivate designation.'
      );
    }
  };

  const columns: ErpColumn<Designation>[] = [
    {
      key: 'code',
      header: 'Code',
      render: (d) => <span className="font-mono font-semibold text-slate-900">{d.code}</span>,
    },
    {
      key: 'title',
      header: 'Designation Title',
      render: (d) => <span className="font-medium text-slate-900">{d.title}</span>,
    },
    {
      key: 'level',
      header: 'Level',
      render: (d) => <span className="font-mono text-slate-700">L{d.level}</span>,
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
      title="Designations"
      description="Company-wide job titles and seniority levels (1–50)."
      headerAction={
        canManage ? (
          <button
            type="button"
            onClick={openCreate}
            className="rounded-lg bg-[#2b7bba] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#236599]"
          >
            + Add Designation
          </button>
        ) : null
      }
    >
      {(showCreate || editing) && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="mb-6 rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              {editing ? `Edit Designation: ${editing.code}` : 'Create Designation'}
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
            <ErpErrorState title="Unable to save designation" message={submitError} />
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {!editing && (
              <ErpFormField
                id="desig-code"
                label="Designation Code"
                required
                error={fieldErrors.code}
              >
                <input
                  id="desig-code"
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g. SWE-2"
                  className={INPUT_CLASS}
                />
              </ErpFormField>
            )}
            <ErpFormField id="desig-title" label="Title" required error={fieldErrors.title}>
              <input
                id="desig-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Senior Software Engineer"
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <ErpFormField
              id="desig-level"
              label="Level (1–50)"
              required
              error={fieldErrors.level}
            >
              <input
                id="desig-level"
                type="number"
                min={1}
                max={50}
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className={INPUT_CLASS}
              />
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
              {submitting ? 'Saving...' : editing ? 'Save Designation' : 'Create Designation'}
            </button>
          </div>
        </form>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <ErpSearchInput
          id="desig-search"
          value={search}
          onChange={setSearch}
          placeholder="Filter current page by code or title..."
          label="Search designations"
        />
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={activeOnly}
            onChange={(e) => setActiveOnly(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-[#2b7bba]"
          />
          Active designations only
        </label>
      </div>

      {loading && <ErpLoadingState rows={4} label="Loading designations" />}
      {!loading && error && <ErpErrorState message={error} onRetry={() => void reload()} />}
      {!loading && !error && data && (
        <>
          <ErpDataTable
            columns={columns}
            rows={filteredRows}
            getRowKey={(d) => d.id}
            serialOffset={(data.page - 1) * data.page_size}
            exportTitle="Designations List"
            emptyState={
              <ErpEmptyState
                icon={<ErpBuildingIcon className="h-5 w-5" />}
                title="No designations found"
                description="No designations match your current filter criteria."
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
        title="Deactivate Designation"
        description={
          confirmDeactivate
            ? `Deactivate designation "${confirmDeactivate.title}" (${confirmDeactivate.code})?`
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
