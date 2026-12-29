'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import ErpExportButtons from '@/features/erp/components/ErpExportButtons';
import {
  emailApi,
  type EmailDashboardMetrics,
  type EmailDelivery,
} from '@/features/erp/emails/api/emailApi';
import { ERP_ROUTES } from '@/features/erp/navigation';

export default function EmailDashboardPage() {
  const [metrics, setMetrics] = useState<EmailDashboardMetrics | null>(null);
  const [recent, setRecent] = useState<EmailDelivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const recentTableRef = useRef<HTMLTableElement>(null);

  useEffect(() => {
    let active = true;
    Promise.all([emailApi.getDashboard(), emailApi.listDeliveries()])
      .then(([m, d]) => {
        if (!active) return;
        setMetrics(m);
        setRecent(d.slice(0, 10));
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const cards = metrics
    ? [
        { label: 'Active Provider', value: metrics.active_provider ?? 'None' },
        { label: 'Total Providers', value: String(metrics.total_providers) },
        { label: 'Total Templates', value: String(metrics.total_templates) },
        { label: 'Published Templates', value: String(metrics.published_templates) },
        { label: 'External Contacts', value: String(metrics.total_external_contacts) },
        { label: 'Internal Recipients', value: String(metrics.internal_recipient_count) },
        { label: 'Groups', value: String(metrics.total_groups) },
        { label: 'Segments', value: String(metrics.total_segments) },
        { label: 'Queued Emails', value: String(metrics.queued_emails) },
        { label: 'Sent Emails', value: String(metrics.sent_emails) },
        { label: 'Failed Emails', value: String(metrics.failed_emails) },
        { label: 'Suppressed Emails', value: String(metrics.suppressed_emails) },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Email Management Dashboard</h1>
          <p className="text-sm text-slate-500">
            Live database-driven overview of providers, templates, recipients, and deliveries.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href={ERP_ROUTES.emailProviders}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-medium text-slate-700"
          >
            Providers
          </Link>
          <Link
            href={ERP_ROUTES.emailTemplates}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-medium text-slate-700"
          >
            Templates
          </Link>
          <Link
            href={ERP_ROUTES.emailRecipients}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-medium text-slate-700"
          >
            Recipients
          </Link>
          <Link
            href={ERP_ROUTES.emailCompose}
            className="rounded-lg bg-[#e8533d] px-3 py-2 font-semibold text-white"
          >
            Compose Email
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-8 text-center text-sm text-slate-500">Loading email metrics...</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {cards.map((c) => (
              <div
                key={c.label}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <p className="text-xs font-medium text-slate-500">{c.label}</p>
                <p className="mt-1 text-xl font-bold text-slate-900">{c.value}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Recent Delivery History</h2>
              <Link href={ERP_ROUTES.emailDeliveries} className="text-xs text-blue-600">
                View All
              </Link>
            </div>
            {recent.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No deliveries recorded yet.
              </p>
            ) : (
              <div className="space-y-2 overflow-x-auto">
                <div className="flex justify-end">
                  <ErpExportButtons tableRef={recentTableRef} title="Recent Email Deliveries" />
                </div>
                <table ref={recentTableRef} className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="w-16 whitespace-nowrap px-3 py-2.5 text-center">Sr. No.</th>
                      <th className="px-3 py-2.5">Recipient</th>
                      <th className="px-3 py-2.5">Subject</th>
                      <th className="px-3 py-2.5">Version</th>
                      <th className="px-3 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recent.map((d, index) => (
                      <tr key={d.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5 text-center font-mono text-xs tabular-nums text-slate-500">
                          {index + 1}
                        </td>
                        <td className="px-3 py-2.5 text-xs">{d.recipient_email}</td>
                        <td className="px-3 py-2.5 text-xs font-medium">{d.subject_snapshot}</td>
                        <td className="px-3 py-2.5 text-xs">
                          {d.template_version_number ? `v${d.template_version_number}` : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-xs capitalize">{d.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
