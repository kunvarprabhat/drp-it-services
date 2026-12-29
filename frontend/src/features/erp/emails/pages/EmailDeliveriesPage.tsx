'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ErpActionButton from '@/features/erp/components/ErpActionButton';
import ErpExportButtons from '@/features/erp/components/ErpExportButtons';
import { emailApi, type EmailDelivery } from '@/features/erp/emails/api/emailApi';
import { useAuth } from '@/features/erp/auth/AuthContext';

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const styles =
    normalized === 'sent' || normalized === 'delivered'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : normalized === 'failed' || normalized === 'bounced'
        ? 'border-rose-200 bg-rose-50 text-rose-700'
        : normalized === 'queued' || normalized === 'pending'
          ? 'border-amber-200 bg-amber-50 text-amber-700'
          : normalized === 'suppressed'
            ? 'border-slate-300 bg-slate-100 text-slate-700'
            : 'border-slate-200 bg-slate-50 text-slate-600';

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${styles}`}
    >
      {status}
    </span>
  );
}

export default function EmailDeliveriesPage() {
  const { user } = useAuth();
  const canSend = Boolean(user?.is_company_admin || user?.permissions.includes('emails:send'));
  const [deliveries, setDeliveries] = useState<EmailDelivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingQueue, setProcessingQueue] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<EmailDelivery | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const tableRef = useRef<HTMLTableElement>(null);

  const reload = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setError(null);
    try {
      setDeliveries(await emailApi.listDeliveries());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load deliveries.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    emailApi
      .listDeliveries()
      .then((rows) => {
        if (active) setDeliveries(rows);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load deliveries.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const counts = useMemo(() => {
    const map = { total: deliveries.length, queued: 0, sent: 0, failed: 0, suppressed: 0 };
    for (const d of deliveries) {
      const s = d.status.toLowerCase();
      if (s === 'queued' || s === 'pending') map.queued += 1;
      else if (s === 'sent' || s === 'delivered') map.sent += 1;
      else if (s === 'failed' || s === 'bounced') map.failed += 1;
      else if (s === 'suppressed') map.suppressed += 1;
    }
    return map;
  }, [deliveries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deliveries.filter((d) => {
      if (statusFilter !== 'all' && d.status.toLowerCase() !== statusFilter) {
        return false;
      }
      if (q) {
        return (
          d.recipient_email.toLowerCase().includes(q) ||
          d.subject_snapshot.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [deliveries, search, statusFilter]);

  const handleProcessQueue = async () => {
    if (processingQueue) return;
    setError(null);
    setMessage(null);
    setProcessingQueue(true);
    try {
      const res = await emailApi.processQueueNow(50);
      setMessage(
        `Queue processed: ${res.sent} sent, ${res.failed} failed, ${res.suppressed} suppressed.`
      );
      await reload(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process email queue.');
    } finally {
      setProcessingQueue(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Delivery History</h1>
          <p className="text-sm text-slate-500">
            Immutable delivery records with locked template version snapshots, inspection, and retries.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void reload(true)}
            disabled={refreshing}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          {canSend && (
            <button
              type="button"
              onClick={() => void handleProcessQueue()}
              disabled={processingQueue || counts.queued === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2b7bba] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#236599] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {processingQueue
                ? 'Sending Queued...'
                : counts.queued > 0
                  ? `Send Queued Now (${counts.queued})`
                  : 'No Queued Emails'}
            </button>
          )}
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: 'Total', value: counts.total, cls: 'text-slate-900' },
          { label: 'Queued', value: counts.queued, cls: 'text-amber-700' },
          { label: 'Sent', value: counts.sent, cls: 'text-emerald-700' },
          { label: 'Failed', value: counts.failed, cls: 'text-rose-700' },
          { label: 'Suppressed', value: counts.suppressed, cls: 'text-slate-600' },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs"
          >
            <p className="text-[11px] font-medium text-slate-500">{card.label}</p>
            <p className={`mt-0.5 text-xl font-bold tabular-nums ${card.cls}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
          {message}
        </div>
      )}

      {/* Search & Status Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search recipient or subject..."
            className="w-64 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2b7bba] focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/15"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter deliveries by status"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-[#2b7bba] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="queued">Queued</option>
            <option value="sent">Sent</option>
            <option value="failed">Failed</option>
            <option value="suppressed">Suppressed</option>
          </select>
        </div>
        {filtered.length > 0 && (
          <ErpExportButtons tableRef={tableRef} title="Email Delivery History" />
        )}
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        {loading ? (
          <p className="py-8 text-center text-xs text-slate-500">Loading delivery records...</p>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            {deliveries.length === 0
              ? 'No deliveries recorded yet.'
              : 'No delivery records match your current filter.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table ref={tableRef} className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="w-16 whitespace-nowrap px-3 py-2.5 text-center">Sr. No.</th>
                  <th className="px-3 py-2.5">Recipient</th>
                  <th className="px-3 py-2.5">Subject Snapshot</th>
                  <th className="px-3 py-2.5">Version</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-center">Attempts</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((d, index) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 text-center font-mono text-xs tabular-nums text-slate-500">
                      {index + 1}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-800">{d.recipient_email}</td>
                    <td className="px-3 py-2.5 text-xs font-medium text-slate-900">
                      {d.subject_snapshot}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs text-slate-600">
                      {d.template_version_number ? `v${d.template_version_number}` : '—'}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono text-xs tabular-nums text-slate-600">
                      {d.attempt_count}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs">
                      <div className="flex items-center justify-end gap-1.5">
                        <ErpActionButton
                          icon="view"
                          label="View Delivery Details"
                          onClick={() => setSelected(d)}
                        />
                        {canSend && d.status === 'queued' && (
                          <ErpActionButton
                            icon="publish"
                            label="Send Queued Now"
                            variant="primary"
                            disabled={processingQueue}
                            onClick={() => void handleProcessQueue()}
                          />
                        )}
                        {canSend && d.status === 'failed' && d.attempt_count < 3 && (
                          <ErpActionButton
                            icon="retry"
                            label="Retry Delivery"
                            variant="warning"
                            onClick={() => {
                              void (async () => {
                                try {
                                  await emailApi.retryDelivery(d.id);
                                  setMessage(`Retried ${d.recipient_email}.`);
                                  await reload(false);
                                } catch (err) {
                                  setError(err instanceof Error ? err.message : 'Retry failed.');
                                }
                              })();
                            }}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delivery Details Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Delivery Details</h2>
                <p className="mt-0.5 text-xs text-slate-500">{selected.recipient_email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                Close
              </button>
            </div>
            <dl className="mt-4 divide-y divide-slate-100 text-xs">
              <div className="flex justify-between gap-4 py-2">
                <dt className="font-medium text-slate-500">Status</dt>
                <dd>
                  <StatusBadge status={selected.status} />
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2">
                <dt className="font-medium text-slate-500">Subject Snapshot</dt>
                <dd className="text-right font-semibold text-slate-900">
                  {selected.subject_snapshot}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2">
                <dt className="font-medium text-slate-500">Template Version</dt>
                <dd className="font-mono text-slate-700">
                  {selected.template_version_number ? `v${selected.template_version_number}` : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2">
                <dt className="font-medium text-slate-500">Attempts</dt>
                <dd className="font-mono text-slate-700">{selected.attempt_count}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2">
                <dt className="font-medium text-slate-500">Created At</dt>
                <dd className="font-mono text-slate-700">
                  {selected.created_at ? new Date(selected.created_at).toLocaleString() : '—'}
                </dd>
              </div>
              {selected.error_details && (
                <div className="py-2">
                  <dt className="font-medium text-rose-600">Error Details</dt>
                  <dd className="mt-1 rounded-md border border-rose-200 bg-rose-50 p-2 font-mono text-[11px] text-rose-700">
                    {selected.error_details}
                  </dd>
                </div>
              )}
            </dl>
            <div className="mt-5 flex justify-end gap-2">
              {canSend && selected.status === 'queued' && (
                <button
                  type="button"
                  disabled={processingQueue}
                  onClick={() => {
                    setSelected(null);
                    void handleProcessQueue();
                  }}
                  className="rounded-lg bg-[#2b7bba] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#236599] disabled:opacity-50"
                >
                  Send Queued Now
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
