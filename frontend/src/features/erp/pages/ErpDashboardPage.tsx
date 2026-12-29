'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/features/erp/auth/AuthContext';
import ErpEmptyState from '@/features/erp/components/ErpEmptyState';
import ErpExportButtons from '@/features/erp/components/ErpExportButtons';
import {
  ErpAuditIcon,
  ErpBuildingIcon,
  ErpShieldIcon,
  ErpUserCogIcon,
  ErpUsersIcon,
} from '@/features/erp/components/ErpIcons';
import ErpPageHeader from '@/features/erp/components/ErpPageHeader';
import ErpSection from '@/features/erp/components/ErpSection';
import ErpStatCard from '@/features/erp/components/ErpStatCard';
import { fetchDashboardData } from '@/features/erp/dashboard/dashboardService';
import type { DashboardData, DashboardMetricValue } from '@/features/erp/dashboard/types';
import { ERP_ROUTES } from '@/features/erp/navigation';

function formatMetricValue(metric: DashboardMetricValue | undefined): string {
  if (!metric) return '—';
  if (metric.state === 'ok' && metric.value !== null) {
    return String(metric.value);
  }
  return '—';
}

function formatMetricHelper(metric: DashboardMetricValue | undefined): string {
  if (!metric) return 'Loading...';
  if (metric.state === 'forbidden') return 'Restricted by RBAC permissions';
  if (metric.state === 'error') return metric.note || 'Failed to load';
  if (metric.state === 'unavailable') return metric.note || 'Unavailable';
  return metric.note || '';
}

function StatSkeleton() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
      <div className="mt-3 h-7 w-14 animate-pulse rounded bg-slate-200" />
      <div className="mt-3 h-3 w-36 animate-pulse rounded bg-slate-100" />
    </div>
  );
}

export default function ErpDashboardPage() {
  const { showToast } = useToast();
  const { user, activeBranchId, branches, hasAnyPermission } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const requestSeqRef = useRef(0);
  const recentEmployeesTableRef = useRef<HTMLTableElement>(null);

  const handleRefresh = useCallback(async () => {
    if (!user) return;
    const seq = ++requestSeqRef.current;
    setRefreshing(true);
    try {
      const result = await fetchDashboardData({
        user,
        branchId: activeBranchId,
      });
      if (seq === requestSeqRef.current) {
        setData(result);
        showToast('Dashboard refreshed.', 'info');
      }
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [user, activeBranchId, showToast]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const seq = ++requestSeqRef.current;
    void fetchDashboardData({
      user,
      branchId: activeBranchId,
    }).then((result) => {
      if (!cancelled && seq === requestSeqRef.current) {
        setData(result);
        setLoading(false);
        setRefreshing(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user, activeBranchId, showToast]);

  const activeBranchObj = branches.find((b) => b.id === activeBranchId);
  const branchBadge = activeBranchObj
    ? `${activeBranchObj.code} — ${activeBranchObj.name}`
    : activeBranchId
      ? `Branch ${activeBranchId.slice(0, 8)}`
      : 'No Branch Selected';

  const companyName = data?.company?.name ?? 'DRP IT Services';

  const quickActions = [
    {
      label: 'Organization',
      href: ERP_ROUTES.organization,
      perms: ['company:read', 'branches:read', 'departments:read', 'designations:read'],
      icon: <ErpBuildingIcon className="h-4 w-4 text-[#e8533d]" />,
    },
    {
      label: 'Employees',
      href: ERP_ROUTES.employees,
      perms: ['employees:read'],
      icon: <ErpUsersIcon className="h-4 w-4 text-[#2b7bba]" />,
    },
    {
      label: 'Roles & RBAC',
      href: ERP_ROUTES.roles,
      perms: ['roles:manage'],
      icon: <ErpShieldIcon className="h-4 w-4 text-slate-700" />,
    },
    {
      label: 'Audit Logs',
      href: ERP_ROUTES.auditLogs,
      perms: ['audit:read'],
      icon: <ErpAuditIcon className="h-4 w-4 text-slate-700" />,
    },
  ].filter((a) => hasAnyPermission(a.perms));

  return (
    <div className="space-y-6">
      <ErpPageHeader
        title={`Welcome, ${user?.email ?? 'DRP Staff'}`}
        description={`${companyName} • Active Context: ${branchBadge}`}
        badge={data?.company?.code ?? 'DRP'}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={loading || refreshing}
              className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
            {hasAnyPermission(['employees:read']) && (
              <Link
                href={ERP_ROUTES.employees}
                className="inline-flex items-center gap-2 rounded-lg bg-[#263238] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                <ErpUsersIcon className="h-3.5 w-3.5" />
                Employees
              </Link>
            )}
          </div>
        }
      />

      {data?.companyError && (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800"
        >
          Company profile could not be loaded: {data.companyError}
        </div>
      )}

      {/* KPI Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          <>
            <StatSkeleton />
            <StatSkeleton />
            <StatSkeleton />
            <StatSkeleton />
          </>
        ) : (
          <>
            <ErpStatCard
              label="Total Employees"
              value={formatMetricValue(data?.totalEmployees)}
              helper={formatMetricHelper(data?.totalEmployees)}
              icon={<ErpUsersIcon className="h-5 w-5" />}
            />
            <ErpStatCard
              label="Active Employees"
              value={formatMetricValue(data?.activeEmployees)}
              helper={formatMetricHelper(data?.activeEmployees)}
              icon={<ErpUsersIcon className="h-5 w-5" />}
            />
            <ErpStatCard
              label="Total Branches"
              value={formatMetricValue(data?.totalBranches)}
              helper={formatMetricHelper(data?.totalBranches)}
              icon={<ErpBuildingIcon className="h-5 w-5" />}
            />
            <ErpStatCard
              label="Active Users"
              value={formatMetricValue(data?.activeUsers)}
              helper={formatMetricHelper(data?.activeUsers)}
              icon={<ErpUserCogIcon className="h-5 w-5" />}
            />
          </>
        )}
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Employees */}
        <ErpSection
          title="Recent Employees"
          description="Employees in your authorized branch/department scope (ordered by employee code)"
          className="lg:col-span-7"
          headerAction={
            hasAnyPermission(['employees:read']) ? (
              <Link
                href={ERP_ROUTES.employees}
                className="text-xs font-semibold text-[#2b7bba] hover:underline"
              >
                Open Directory
              </Link>
            ) : null
          }
        >
          {loading ? (
            <div className="space-y-3">
              <div className="h-9 animate-pulse rounded bg-slate-100" />
              <div className="h-9 animate-pulse rounded bg-slate-100" />
              <div className="h-9 animate-pulse rounded bg-slate-100" />
            </div>
          ) : data?.employeesState === 'forbidden' ? (
            <ErpEmptyState
              icon={<ErpUsersIcon className="h-5 w-5" />}
              title="Employees Access Restricted"
              description="Your current role does not include employees:read permission."
            />
          ) : data?.employeesState === 'error' ? (
            <ErpEmptyState
              icon={<ErpUsersIcon className="h-5 w-5" />}
              title="Unable to Load Employees"
              description={data.employeesError || 'An error occurred while loading employees.'}
            />
          ) : !data || data.recentEmployees.length === 0 ? (
            <ErpEmptyState
              icon={<ErpUsersIcon className="h-5 w-5" />}
              title="No Employees Found"
              description="No employee records match the selected branch context."
            />
          ) : (
            <div className="space-y-2 overflow-x-auto">
              <div className="flex justify-end">
                <ErpExportButtons tableRef={recentEmployeesTableRef} title="Recent Employees" />
              </div>
              <table ref={recentEmployeesTableRef} className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="w-14 pb-2.5 pr-3 text-center font-semibold">Sr. No.</th>
                    <th className="pb-2.5 pr-3 font-semibold">Code</th>
                    <th className="pb-2.5 pr-3 font-semibold">Employee</th>
                    <th className="pb-2.5 pr-3 font-semibold">Joining Date</th>
                    <th className="pb-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentEmployees.map((emp, index) => (
                    <tr key={emp.id} className="text-slate-700 hover:bg-slate-50/70">
                      <td className="py-3 pr-3 text-center font-mono text-[11px] tabular-nums text-slate-500">
                        {index + 1}
                      </td>
                      <td className="py-3 pr-3 font-mono font-medium text-slate-900">
                        {emp.employee_code}
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-medium text-slate-900">
                          {emp.first_name} {emp.last_name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {emp.work_email ?? 'No work email'}
                        </p>
                      </td>
                      <td className="py-3 pr-3 font-mono text-slate-600">
                        {emp.joining_date}
                      </td>
                      <td className="py-3">
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${
                            emp.employment_status === 'active'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : emp.employment_status === 'terminated'
                                ? 'border-rose-200 bg-rose-50 text-rose-700'
                                : 'border-slate-200 bg-slate-100 text-slate-600'
                          }`}
                        >
                          {emp.employment_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ErpSection>

        {/* Quick Actions & Recent Activities */}
        <div className="space-y-6 lg:col-span-5">
          <ErpSection
            title="Quick Actions"
            description="Authorized ERP workspaces for your role"
          >
            {quickActions.length === 0 ? (
              <p className="text-xs text-slate-500">
                No module shortcuts available for your current permissions.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {quickActions.map((action) => (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100"
                  >
                    {action.icon}
                    {action.label}
                  </Link>
                ))}
              </div>
            )}
          </ErpSection>

          <ErpSection
            title="Recent Activities"
            description="Live audit events from /api/v1/audit-logs"
          >
            {loading ? (
              <div className="space-y-3">
                <div className="h-10 animate-pulse rounded bg-slate-100" />
                <div className="h-10 animate-pulse rounded bg-slate-100" />
              </div>
            ) : data?.activitiesState === 'forbidden' ? (
              <ErpEmptyState
                icon={<ErpAuditIcon className="h-5 w-5" />}
                title="Audit Logs Restricted"
                description="Requires audit:read permission to view recent activity."
              />
            ) : data?.activitiesState === 'error' ? (
              <ErpEmptyState
                icon={<ErpAuditIcon className="h-5 w-5" />}
                title="Unable to Load Audit Logs"
                description={data.activitiesError || 'Failed to load recent activities.'}
              />
            ) : !data || data.recentActivities.length === 0 ? (
              <ErpEmptyState
                icon={<ErpAuditIcon className="h-5 w-5" />}
                title="No Recent Activity"
                description="No audit log entries found for the selected scope."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {data.recentActivities.map((act) => (
                  <li key={act.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-mono text-xs font-semibold text-slate-900">
                        {act.action}
                      </p>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600">
                        {act.resource_type}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {new Date(act.created_at).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </ErpSection>
        </div>
      </div>
    </div>
  );
}
