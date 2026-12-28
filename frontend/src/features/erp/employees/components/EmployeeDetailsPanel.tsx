'use client';

import { useState } from 'react';
import ErpErrorState from '../../components/ErpErrorState';
import ErpFormField from '../../components/ErpFormField';
import ErpStatusBadge from '../../components/ErpStatusBadge';
import type { Employee, TerminateEmployeeInput } from '../types/employee.types';
import { validateTerminateInput } from '../validation/employeeValidation';

export interface EmployeeDetailsPanelProps {
  employee: Employee;
  branchLabel: string;
  departmentLabel: string;
  designationLabel: string;
  managerLabel: string;
  canUpdate: boolean;
  canManage: boolean;
  onClose: () => void;
  onEdit: (emp: Employee) => void;
  onDeactivate: (emp: Employee) => void;
  onReactivate: (emp: Employee) => Promise<void>;
  onTerminate: (empId: string, payload: TerminateEmployeeInput) => Promise<void>;
}

export default function EmployeeDetailsPanel({
  employee,
  branchLabel,
  departmentLabel,
  designationLabel,
  managerLabel,
  canUpdate,
  canManage,
  onClose,
  onEdit,
  onDeactivate,
  onReactivate,
  onTerminate,
}: EmployeeDetailsPanelProps) {
  const [showTerminate, setShowTerminate] = useState(false);
  const [termDate, setTermDate] = useState('');
  const [termReason, setTermReason] = useState('');
  const [termError, setTermError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const fullName = [employee.first_name, employee.middle_name, employee.last_name]
    .filter(Boolean)
    .join(' ');

  const handleTerminate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const errs = validateTerminateInput({
      termination_date: termDate,
      termination_reason: termReason || null,
    });
    if (errs.termination_date) {
      setTermError(errs.termination_date);
      return;
    }
    setBusy(true);
    setTermError(null);
    try {
      await onTerminate(employee.id, {
        termination_date: termDate,
        termination_reason: termReason.trim() || null,
      });
      setShowTerminate(false);
    } catch (err) {
      setTermError(err instanceof Error ? err.message : 'Failed to terminate employee.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-bold text-slate-900">{fullName}</h2>
            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
              {employee.employee_code}
            </span>
            <ErpStatusBadge
              active={employee.is_active}
              activeLabel={employee.employment_status}
              inactiveLabel={employee.employment_status}
            />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {designationLabel} • {departmentLabel} • {branchLabel}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canUpdate && (
            <button
              type="button"
              onClick={() => onEdit(employee)}
              className="rounded-lg bg-[#2b7bba] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#236599]"
            >
              Edit
            </button>
          )}
          {canManage && employee.is_active && employee.employment_status !== 'terminated' && (
            <button
              type="button"
              onClick={() => onDeactivate(employee)}
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              Deactivate
            </button>
          )}
          {canManage && !employee.is_active && employee.employment_status !== 'terminated' && (
            <button
              type="button"
              onClick={() => void onReactivate(employee)}
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              Reactivate
            </button>
          )}
          {canManage && employee.employment_status !== 'terminated' && (
            <button
              type="button"
              onClick={() => setShowTerminate((s) => !s)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Terminate
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      </div>

      {showTerminate && (
        <form
          onSubmit={(e) => void handleTerminate(e)}
          className="rounded-lg border border-rose-200 bg-rose-50/50 p-4 space-y-3"
        >
          <p className="text-xs font-semibold text-rose-900">
            Terminate Employment — {fullName}
          </p>
          {termError && <ErpErrorState message={termError} />}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ErpFormField id="term-date" label="Effective Date" required>
              <input
                id="term-date"
                type="date"
                value={termDate}
                onChange={(e) => setTermDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
            </ErpFormField>
            <ErpFormField id="term-reason" label="Reason (Optional)">
              <input
                id="term-reason"
                type="text"
                value={termReason}
                onChange={(e) => setTermReason(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
            </ErpFormField>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowTerminate(false)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {busy ? 'Terminating...' : 'Confirm Termination'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-4 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Contact Details
          </h3>
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Work Email</dt>
              <dd className="font-medium text-slate-900">{employee.work_email || '—'}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Phone</dt>
              <dd className="font-medium text-slate-900">{employee.phone}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Alternate Phone</dt>
              <dd className="text-slate-800">{employee.alternate_phone || '—'}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Address</dt>
              <dd className="text-right text-slate-800">
                {[
                  employee.address_line1,
                  employee.city,
                  employee.state,
                  employee.country,
                  employee.postal_code,
                ]
                  .filter(Boolean)
                  .join(', ') || '—'}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-4 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Employment & Organization
          </h3>
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Joining Date</dt>
              <dd className="font-medium text-slate-900">{employee.joining_date}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Employment Type</dt>
              <dd className="capitalize text-slate-900">
                {employee.employment_type.replace('_', ' ')}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Reporting Manager</dt>
              <dd className="text-slate-900">{managerLabel}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Updated At</dt>
              <dd className="text-slate-700">
                {new Date(employee.updated_at).toLocaleString()}
              </dd>
            </div>
            {employee.termination_date && (
              <div className="flex justify-between gap-2 text-rose-700">
                <dt>Terminated</dt>
                <dd>
                  {employee.termination_date}
                  {employee.termination_reason ? ` — ${employee.termination_reason}` : ''}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    </div>
  );
}
