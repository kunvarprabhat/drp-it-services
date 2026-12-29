'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import ErpActionButton from '@/features/erp/components/ErpActionButton';
import ErpExportButtons from '@/features/erp/components/ErpExportButtons';
import { emailApi, type EmailDelivery } from '@/features/erp/emails/api/emailApi';
import { useAuth } from '@/features/erp/auth/AuthContext';

export default function EmailDeliveriesPage() {
  const { user } = useAuth();
  const canSend = Boolean(user?.is_company_admin || user?.permissions.includes('emails:send'));
  const [deliveries, setDeliveries] = useState<EmailDelivery[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [processingQueue, setProcessingQueue] = useState(false);
  const tableRef = useRef<HTMLTableElement>(null);
  const queuedCount = deliveries.filter((d) => d.status === 'queued').length;

  const reload = useCallback(async () => {
    try {
      setDeliveries(await emailApi.listDeliveries());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load deliveries.');
    }
  }, []);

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
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process email queue.');
    } finally {
      setProcessingQueue(false);
    }
  };

  useEffect(() => {
    let active = true;
    emailApi
      .listDeliveries()
      .then((rows) => {
        if (active) setDeliveries(rows);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load deliveries.');
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Delivery History</h1>
          <p className="text-sm text-slate-500">
            Immutable delivery records with locked template version snapshots and bounded retries.
          </p>
        </div>
        {canSend && (
          <button
            type="button"
            onClick={() => void handleProcessQueue()}
            disabled={processingQueue || queuedCount === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2b7bba] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#236599] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {processingQueue
              ? 'Sending Queued...'
              : queuedCount > 0
                ? `Send Queued Now (${queuedCount})`
                : 'No Queued Emails'}
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        {deliveries.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">No deliveries recorded yet.</p>
        ) : (
          <div className="space-y-2 overflow-x-auto">
            <div className="flex justify-end">
              <ErpExportButtons tableRef={tableRef} title="Email Delivery History" />
            </div>
            <table ref={tableRef} className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="w-16 whitespace-nowrap px-3 py-2.5 text-center">Sr. No.</th>
                  <th className="px-3 py-2.5">Recipient</th>
                  <th className="px-3 py-2.5">Subject Snapshot</th>
                  <th className="px-3 py-2.5">Version</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Attempts</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {deliveries.map((d, index) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 text-center font-mono text-xs tabular-nums text-slate-500">
                      {index + 1}
                    </td>
                    <td className="px-3 py-2.5 text-xs">{d.recipient_email}</td>
                    <td className="px-3 py-2.5 text-xs font-medium text-slate-900">
                      {d.subject_snapshot}
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      {d.template_version_number ? `v${d.template_version_number}` : '—'}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs capitalize">
                        {d.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-xs">{d.attempt_count}</td>
                    <td className="px-3 py-2.5 text-right text-xs">
                      {canSend && d.status === 'failed' && d.attempt_count < 3 && (
                        <div className="flex items-center justify-end">
                          <ErpActionButton
                            icon="retry"
                            label="Retry Delivery"
                            variant="primary"
                            onClick={() => {
                              void (async () => {
                                try {
                                  await emailApi.retryDelivery(d.id);
                                  setMessage(`Retried ${d.recipient_email}.`);
                                  await reload();
                                } catch (err) {
                                  setError(err instanceof Error ? err.message : 'Retry failed.');
                                }
                              })();
                            }}
                          />
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
