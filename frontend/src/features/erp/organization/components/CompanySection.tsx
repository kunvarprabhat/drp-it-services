'use client';

import { useCallback, useEffect, useState } from 'react';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '../../auth/AuthContext';
import ErpEmptyState from '../../components/ErpEmptyState';
import ErpErrorState from '../../components/ErpErrorState';
import ErpFormField from '../../components/ErpFormField';
import { ErpBuildingIcon } from '../../components/ErpIcons';
import ErpLoadingState from '../../components/ErpLoadingState';
import ErpSection from '../../components/ErpSection';
import ErpStatusBadge from '../../components/ErpStatusBadge';
import { organizationService } from '../api/organizationService';
import type { Company, UpdateCompanyInput } from '../types/organization.types';
import {
  type ValidationErrors,
  validateCompanyInput,
} from '../validation/organizationValidation';

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2b7bba] focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/15';

export default function CompanySection() {
  const { showToast } = useToast();
  const { hasPermission } = useAuth();
  const canRead = hasPermission('company:read');
  const canUpdate = hasPermission('company:update');

  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(canRead);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<UpdateCompanyInput>({});
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const loadCompany = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    setError(null);
    try {
      const data = await organizationService.getCompany();
      setCompany(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load company profile.');
    } finally {
      setLoading(false);
    }
  }, [canRead]);

  useEffect(() => {
    if (!canRead) return;
    let cancelled = false;
    organizationService
      .getCompany()
      .then((data) => {
        if (!cancelled) {
          setCompany(data);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load company profile.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [canRead]);

  if (!canRead) {
    return (
      <ErpEmptyState
        icon={<ErpBuildingIcon className="h-5 w-5" />}
        title="Company Access Restricted"
        description="You need the company:read permission to view DRP IT Services company details."
      />
    );
  }

  const startEdit = () => {
    if (!company) return;
    setForm({
      name: company.name,
      legal_name: company.legal_name,
      email: company.email ?? '',
      phone: company.phone ?? '',
      website: company.website ?? '',
      tax_id: company.tax_id ?? '',
    });
    setFieldErrors({});
    setSubmitError(null);
    setSavedNotice(null);
    setEditing(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const errors = validateCompanyInput(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const payload: UpdateCompanyInput = {
        name: form.name?.trim() || null,
        legal_name: form.legal_name?.trim() || null,
        email: form.email?.trim() || null,
        phone: form.phone?.trim() || null,
        website: form.website?.trim() || null,
        tax_id: form.tax_id?.trim() || null,
      };
      const updated = await organizationService.updateCompany(payload);
      setCompany(updated);
      setEditing(false);
      setSavedNotice('Company profile updated.');
      showToast('Company profile updated.', 'success');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to update company.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ErpSection
      title="Company Profile"
      description="Single-company legal and contact details for DRP IT Services."
      headerAction={
        canUpdate && company && !editing ? (
          <button
            type="button"
            onClick={startEdit}
            className="rounded-lg bg-[#2b7bba] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#236599]"
          >
            Edit Company
          </button>
        ) : null
      }
    >
      {loading && <ErpLoadingState rows={4} label="Loading company profile" />}
      {!loading && error && (
        <ErpErrorState message={error} onRetry={() => void loadCompany()} />
      )}
      {!loading && !error && company && !editing && (
        <div className="space-y-4">
          {savedNotice && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
              {savedNotice}
            </div>
          )}
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Company Code
              </dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-slate-900">
                {company.code}
              </dd>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Display Name
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">{company.name}</dd>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Legal Name
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">
                {company.legal_name}
              </dd>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Official Email
              </dt>
              <dd className="mt-1 text-xs text-slate-800">{company.email || '—'}</dd>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Phone
              </dt>
              <dd className="mt-1 text-xs text-slate-800">{company.phone || '—'}</dd>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Website
              </dt>
              <dd className="mt-1 text-xs text-slate-800">{company.website || '—'}</dd>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Tax / Registration ID
              </dt>
              <dd className="mt-1 font-mono text-xs text-slate-800">
                {company.tax_id || '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Status
              </dt>
              <dd className="mt-1">
                <ErpStatusBadge active={company.is_active} />
              </dd>
            </div>
          </dl>
        </div>
      )}

      {!loading && !error && company && editing && (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {submitError && <ErpErrorState title="Save failed" message={submitError} />}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ErpFormField id="co-name" label="Display Name" required error={fieldErrors.name}>
              <input
                id="co-name"
                type="text"
                value={form.name ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <ErpFormField
              id="co-legal"
              label="Legal Name"
              required
              error={fieldErrors.legal_name}
            >
              <input
                id="co-legal"
                type="text"
                value={form.legal_name ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, legal_name: e.target.value }))}
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <ErpFormField id="co-email" label="Email" error={fieldErrors.email}>
              <input
                id="co-email"
                type="email"
                value={form.email ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <ErpFormField id="co-phone" label="Phone" error={fieldErrors.phone}>
              <input
                id="co-phone"
                type="text"
                value={form.phone ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <ErpFormField id="co-website" label="Website" error={fieldErrors.website}>
              <input
                id="co-website"
                type="text"
                value={form.website ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
                className={INPUT_CLASS}
              />
            </ErpFormField>
            <ErpFormField id="co-tax" label="Tax ID" error={fieldErrors.tax_id}>
              <input
                id="co-tax"
                type="text"
                value={form.tax_id ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, tax_id: e.target.value }))}
                className={INPUT_CLASS}
              />
            </ErpFormField>
          </div>
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setEditing(false)}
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
              {submitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}
    </ErpSection>
  );
}
