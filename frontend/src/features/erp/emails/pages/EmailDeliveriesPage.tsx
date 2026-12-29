'use client';

import { useCallback, useEffect, useState } from 'react';
import { emailApi, type EmailDelivery } from '@/features/erp/emails/api/emailApi';
import { useAuth } from '@/features/erp/auth/AuthContext';

export default function EmailDeliveriesPage() {
  const { user } = useAuth();
  const canSend = Boolean(user?.is_company_admin || user?.permissions.includes('emails:send'));
  const [deliveries, setDeliveries] = useState<EmailDelivery[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setDeliveries(await emailApi.listDeliveries());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load deliveries.');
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
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Delivery History</h1>
        <p className="text-sm text-slate-500">
          Immutable delivery records with locked template version snapshots and bounded retries.
        </p>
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
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2">Recipient</th>
                  <th>Subject Snapshot</th>
                  <th>Version</th>
                  <th>Status</th>
                  <th>Attempts</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {deliveries.map((d) => (
                  <tr key={d.id}>
                    <td className="py-2.5 text-xs">{d.recipient_email}</td>
                    <td className="text-xs font-medium text-slate-900">{d.subject_snapshot}</td>
                    <td className="text-xs">
                      {d.template_version_number ? `v${d.template_version_number}` : '—'}
                    </td>
                    <td>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs capitalize">
                        {d.status}
                      </span>
                    </td>
                    <td className="text-xs">{d.attempt_count}</td>
                    <td className="text-right text-xs">
                      {canSend && d.status === 'failed' && d.attempt_count < 3 && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await emailApi.retryDelivery(d.id);
                              setMessage(`Retried ${d.recipient_email}.`);
                              await reload();
                            } catch (err) {
                              setError(err instanceof Error ? err.message : 'Retry failed.');
                            }
                          }}
                          className="text-blue-600"
                        >
                          Retry
                        </button>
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
