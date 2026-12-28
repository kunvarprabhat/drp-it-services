'use client';

import { formatAuditMetadata } from '../api/auditLogService';
import type { AuditLogEntry } from '../types/auditLog.types';

export interface AuditLogDetailsPanelProps {
  log: AuditLogEntry;
  actorLabel: string;
  branchLabel: string;
  onClose: () => void;
}

export default function AuditLogDetailsPanel({
  log,
  actorLabel,
  branchLabel,
  onClose,
}: AuditLogDetailsPanelProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
      <div className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">{log.action}</h2>
            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
              {log.resource_type}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Event ID: <span className="font-mono">{log.id}</span> •{' '}
            {new Date(log.created_at).toLocaleString()}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="self-start rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          Close
        </button>
      </div>

      <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <dt className="text-slate-500">Actor</dt>
          <dd className="mt-0.5 font-medium text-slate-900">{actorLabel}</dd>
        </div>
        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <dt className="text-slate-500">Branch</dt>
          <dd className="mt-0.5 font-medium text-slate-900">{branchLabel}</dd>
        </div>
        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <dt className="text-slate-500">Resource ID</dt>
          <dd className="mt-0.5 font-mono text-slate-800">{log.resource_id || '—'}</dd>
        </div>
        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <dt className="text-slate-500">IP Address</dt>
          <dd className="mt-0.5 font-mono text-slate-800">{log.ip_address || '—'}</dd>
        </div>
        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <dt className="text-slate-500">Correlation ID</dt>
          <dd className="mt-0.5 font-mono text-slate-800">
            {log.correlation_id || '—'}
          </dd>
        </div>
        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <dt className="text-slate-500">User Agent</dt>
          <dd className="mt-0.5 truncate text-slate-800" title={log.user_agent ?? ''}>
            {log.user_agent || '—'}
          </dd>
        </div>
      </dl>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Before Data
          </h3>
          <pre className="max-h-64 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-800">
            {formatAuditMetadata(log.before_data)}
          </pre>
        </div>
        <div className="space-y-1.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            After Data
          </h3>
          <pre className="max-h-64 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-800">
            {formatAuditMetadata(log.after_data)}
          </pre>
        </div>
      </div>
    </div>
  );
}
