'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ErpExportButtons from '@/features/erp/components/ErpExportButtons';
import ErpPageHeader from '@/features/erp/components/ErpPageHeader';
import {
  emailApi,
  type EmailDashboardMetrics,
  type EmailDelivery,
} from '@/features/erp/emails/api/emailApi';
import { ERP_ROUTES } from '@/features/erp/navigation';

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
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${styles}`}>
      {status}
    </span>
  );
}

function DeliveryDonutChart({
  sent,
  queued,
  failed,
  suppressed,
}: {
  sent: number;
  queued: number;
  failed: number;
  suppressed: number;
}) {
  const segments = [
    { label: 'Sent', value: sent, color: '#10b981', dotClass: 'bg-emerald-500' },
    { label: 'Queued', value: queued, color: '#f59e0b', dotClass: 'bg-amber-500' },
    { label: 'Failed', value: failed, color: '#f43f5e', dotClass: 'bg-rose-500' },
    { label: 'Suppressed', value: suppressed, color: '#64748b', dotClass: 'bg-slate-500' },
  ];
  const total = sent + queued + failed + suppressed;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  const arcs = useMemo(() => {
    if (total === 0) return [];
    let offset = 0;
    return segments
      .filter((s) => s.value > 0)
      .map((s) => {
        const len = (s.value / total) * circumference;
        const arc = { ...s, dasharray: `${len} ${circumference}`, dashoffset: -offset };
        offset += len;
        return arc;
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sent, queued, failed, suppressed, total, circumference]);

  const deliveryRate = total > 0 ? Math.round((sent / total) * 100) : 0;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="18" />
          {arcs.map((arc) => (
            <circle
              key={arc.label}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={arc.color}
              strokeWidth="18"
              strokeDasharray={arc.dasharray}
              strokeDashoffset={arc.dashoffset}
              strokeLinecap="butt"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-bold text-slate-900">{total === 0 ? '—' : `${deliveryRate}%`}</span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
            Sent Rate
          </span>
        </div>
      </div>

      <div className="grid w-full grid-cols-2 gap-3">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div key={seg.label} className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${seg.dotClass}`} />
                <span className="text-xs font-medium text-slate-600">{seg.label}</span>
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-lg font-bold text-slate-900">{seg.value}</span>
                <span className="text-[11px] font-medium text-slate-500">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function HorizontalBarChart({
  items,
}: {
  items: { label: string; value: number; colorClass: string }[];
}) {
  const maxVal = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-3.5">
      {items.map((item) => {
        const widthPct = Math.round((item.value / maxVal) * 100);
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">{item.label}</span>
              <span className="font-mono font-semibold text-slate-900">{item.value}</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-300 ${item.colorClass}`}
                style={{ width: `${item.value === 0 ? 0 : Math.max(6, widthPct)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function EmailDashboardPage() {
  const [metrics, setMetrics] = useState<EmailDashboardMetrics | null>(null);
  const [recent, setRecent] = useState<EmailDelivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recentTableRef = useRef<HTMLTableElement>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setError(null);
    try {
      const [m, d] = await Promise.all([emailApi.getDashboard(), emailApi.listDeliveries()]);
      setMetrics(m);
      setRecent(d.slice(0, 10));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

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

  const kpiCards = useMemo(() => {
    if (!metrics) return [];
    return [
      {
        label: 'Active Provider',
        value: metrics.active_provider ?? 'None',
        helper: `${metrics.total_providers} configured`,
        tone: metrics.active_provider
          ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
          : 'bg-amber-50 text-amber-600 border-amber-200',
        icon: (
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        ),
      },
      {
        label: 'Email Templates',
        value: String(metrics.total_templates),
        helper: `${metrics.published_templates} published`,
        tone: 'bg-sky-50 text-[#2b7bba] border-sky-200',
        icon: (
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M7 8h10M7 12h6M7 16h8" />
          </svg>
        ),
      },
      {
        label: 'Total Audience',
        value: String(metrics.total_external_contacts + metrics.internal_recipient_count),
        helper: `${metrics.internal_recipient_count} internal · ${metrics.total_external_contacts} external`,
        tone: 'bg-indigo-50 text-indigo-600 border-indigo-200',
        icon: (
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
          </svg>
        ),
      },
      {
        label: 'Sent Emails',
        value: String(metrics.sent_emails),
        helper: `${metrics.queued_emails} queued`,
        tone: 'bg-emerald-50 text-emerald-600 border-emerald-200',
        icon: (
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
          </svg>
        ),
      },
      {
        label: 'Failed Emails',
        value: String(metrics.failed_emails),
        helper: `${metrics.suppressed_emails} suppressed`,
        tone:
          metrics.failed_emails > 0
            ? 'bg-rose-50 text-rose-600 border-rose-200'
            : 'bg-slate-50 text-slate-600 border-slate-200',
        icon: (
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <circle cx="12" cy="12" r="9" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01" />
          </svg>
        ),
      },
      {
        label: 'Groups & Segments',
        value: String(metrics.total_groups + metrics.total_segments),
        helper: `${metrics.total_groups} groups · ${metrics.total_segments} segments`,
        tone: 'bg-violet-50 text-violet-600 border-violet-200',
        icon: (
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h10M4 18h6" />
            <circle cx="18" cy="15" r="3" />
          </svg>
        ),
      },
    ];
  }, [metrics]);

  const quickLinks = [
    {
      label: 'Compose Email',
      desc: 'Send targeted messages',
      href: ERP_ROUTES.emailCompose,
      accent: 'text-[#2b7bba] bg-sky-50 border-sky-200',
    },
    {
      label: 'Email Templates',
      desc: 'Design & seed templates',
      href: ERP_ROUTES.emailTemplates,
      accent: 'text-violet-700 bg-violet-50 border-violet-200',
    },
    {
      label: 'Email Providers',
      desc: 'Gmail & SMTP settings',
      href: ERP_ROUTES.emailProviders,
      accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    },
    {
      label: 'Recipients',
      desc: 'Contacts, groups & import',
      href: ERP_ROUTES.emailRecipients,
      accent: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    },
    {
      label: 'Delivery History',
      desc: 'Track & retry deliveries',
      href: ERP_ROUTES.emailDeliveries,
      accent: 'text-amber-700 bg-amber-50 border-amber-200',
    },
  ];

  return (
    <div className="space-y-6">
      <ErpPageHeader
        title="Email Dashboard"
        description="Live overview of SMTP providers, templates, audience segments, and delivery performance."
        badge="Email Management"
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={refreshing}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
            <Link
              href={ERP_ROUTES.emailCompose}
              className="rounded-lg bg-[#2b7bba] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#236599]"
            >
              + Compose Email
            </Link>
          </div>
        }
      />

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-4">
              <div className="h-3 w-24 rounded bg-slate-200" />
              <div className="mt-4 h-7 w-16 rounded bg-slate-200" />
              <div className="mt-3 h-3 w-32 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : (
        metrics && (
          <>
            {/* KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {kpiCards.map((card) => (
                <div
                  key={card.label}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-shadow hover:shadow-sm"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">{card.label}</p>
                    <p className="mt-1.5 truncate text-2xl font-bold tracking-tight text-slate-900">
                      {card.value}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">{card.helper}</p>
                  </div>
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${card.tone}`}>
                    {card.icon}
                  </div>
                </div>
              ))}
            </div>

            {/* Charts Row */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Delivery Breakdown</h2>
                    <p className="text-xs text-slate-500">Live distribution of email delivery statuses</p>
                  </div>
                  <Link
                    href={ERP_ROUTES.emailDeliveries}
                    className="text-xs font-semibold text-[#2b7bba] hover:underline"
                  >
                    View all →
                  </Link>
                </div>
                <DeliveryDonutChart
                  sent={metrics.sent_emails}
                  queued={metrics.queued_emails}
                  failed={metrics.failed_emails}
                  suppressed={metrics.suppressed_emails}
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Platform Capacity & Audience</h2>
                    <p className="text-xs text-slate-500">Templates, recipients, groups, and segments</p>
                  </div>
                  <Link
                    href={ERP_ROUTES.emailRecipients}
                    className="text-xs font-semibold text-[#2b7bba] hover:underline"
                  >
                    Manage →
                  </Link>
                </div>
                <HorizontalBarChart
                  items={[
                    { label: 'Total Templates', value: metrics.total_templates, colorClass: 'bg-sky-500' },
                    { label: 'Published Templates', value: metrics.published_templates, colorClass: 'bg-emerald-500' },
                    { label: 'Internal Recipients', value: metrics.internal_recipient_count, colorClass: 'bg-indigo-500' },
                    { label: 'External Contacts', value: metrics.total_external_contacts, colorClass: 'bg-violet-500' },
                    { label: 'Groups', value: metrics.total_groups, colorClass: 'bg-amber-500' },
                    { label: 'Dynamic Segments', value: metrics.total_segments, colorClass: 'bg-rose-500' },
                  ]}
                />
              </div>
            </div>

            {/* Quick Access Cards */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {quickLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs transition-colors hover:border-[#2b7bba]/50 hover:bg-sky-50/30"
                >
                  <span className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] font-semibold ${item.accent}`}>
                    Open
                  </span>
                  <p className="mt-2 text-xs font-semibold text-slate-900 group-hover:text-[#2b7bba]">
                    {item.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{item.desc}</p>
                </Link>
              ))}
            </div>

            {/* Recent Deliveries Table */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Recent Delivery History</h2>
                  <p className="text-xs text-slate-500">Latest 10 tracked email delivery records</p>
                </div>
                {recent.length > 0 && (
                  <ErpExportButtons tableRef={recentTableRef} title="Recent Email Deliveries" />
                )}
              </div>

              {recent.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 py-10 text-center">
                  <p className="text-sm font-medium text-slate-700">No deliveries recorded yet.</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Configure an SMTP provider, publish a template, and compose your first email.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-slate-200">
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
                          <td className="px-3 py-2.5 text-xs font-medium text-slate-900">
                            {d.subject_snapshot}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-xs text-slate-600">
                            {d.template_version_number ? `v${d.template_version_number}` : '—'}
                          </td>
                          <td className="px-3 py-2.5 text-xs">
                            <StatusBadge status={d.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )
      )}
    </div>
  );
}
