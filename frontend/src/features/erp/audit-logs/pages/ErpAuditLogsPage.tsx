'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '@/components/ui/ToastProvider';
import { accessControlService } from '../../access-control/api/accessControlService';
import type { ErpUser } from '../../access-control/types/accessControl.types';
import { useAuth } from '../../auth/AuthContext';
import ErpDataTable, { type ErpColumn } from '../../components/ErpDataTable';
import ErpEmptyState from '../../components/ErpEmptyState';
import ErpErrorState from '../../components/ErpErrorState';
import { ErpAuditIcon } from '../../components/ErpIcons';
import ErpLoadingState from '../../components/ErpLoadingState';
import ErpPageHeader from '../../components/ErpPageHeader';
import ErpPagination from '../../components/ErpPagination';
import ErpSearchInput from '../../components/ErpSearchInput';
import ErpSection from '../../components/ErpSection';
import { organizationService } from '../../organization/api/organizationService';
import type { Branch } from '../../organization/types/organization.types';
import { auditLogService } from '../api/auditLogService';
import AuditLogDetailsPanel from '../components/AuditLogDetailsPanel';
import type { AuditLogEntry, PaginatedAuditLogs } from '../types/auditLog.types';

const CONTROL_CLASS =
  'rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:border-[#2b7bba] focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/15';

export default function ErpAuditLogsPage() {
  const { showToast } = useToast();
  const { hasPermission, activeBranchId, branches: userBranches } = useAuth();
  const canRead = hasPermission('audit:read');
  const canReadUsers = hasPermission('users:read');
  const canReadBranches = hasPermission('branches:read');

  const [listData, setListData] = useState<PaginatedAuditLogs | null>(null);
  const [loading, setLoading] = useState(canRead);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);

  const [page, setPage] = useState(1);
  const [actorFilter, setActorFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [resourceFilter, setResourceFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [pageSearch, setPageSearch] = useState('');

  const [users, setUsers] = useState<ErpUser[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  const effectiveBranchFilter = useMemo(() => {
    if (activeBranchId && activeBranchId !== 'ALL') return activeBranchId;
    return branchFilter || null;
  }, [activeBranchId, branchFilter]);

  const reload = useCallback(async () => {
    if (!canRead) return;
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await auditLogService.listAuditLogs({
        page,
        pageSize: 20,
        actorUserId: actorFilter || null,
        action: actionFilter || null,
        resourceType: resourceFilter || null,
        branchId: effectiveBranchFilter,
        dateFrom: dateFrom || null,
        dateTo: dateTo || null,
        activeBranchId,
      });
      if (seq === seqRef.current) {
        setListData(res);
        showToast('Audit logs refreshed.', 'info');
      }
    } catch (err) {
      if (seq === seqRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to load audit logs.');
      }
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, [
    canRead,
    page,
    actorFilter,
    actionFilter,
    resourceFilter,
    effectiveBranchFilter,
    dateFrom,
    dateTo,
    activeBranchId,
    showToast,
  ]);

  useEffect(() => {
    if (!canRead) return;
    let cancelled = false;
    const seq = ++seqRef.current;
    auditLogService
      .listAuditLogs({
        page,
        pageSize: 20,
        actorUserId: actorFilter || null,
        action: actionFilter || null,
        resourceType: resourceFilter || null,
        branchId: effectiveBranchFilter,
        dateFrom: dateFrom || null,
        dateTo: dateTo || null,
        activeBranchId,
      })
      .then((res) => {
        if (!cancelled && seq === seqRef.current) {
          setListData(res);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled && seq === seqRef.current) {
          setError(err instanceof Error ? err.message : 'Failed to load audit logs.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [
    canRead,
    page,
    actorFilter,
    actionFilter,
    resourceFilter,
    effectiveBranchFilter,
    dateFrom,
    dateTo,
    activeBranchId,
    showToast,
  ]);

  useEffect(() => {
    if (!canRead) return;
    let cancelled = false;
    if (canReadUsers) {
      void accessControlService
        .listUsers(1, 100)
        .then((r) => {
          if (!cancelled) setUsers(r.items);
        })
        .catch(() => {});
    }
    if (canReadBranches) {
      void organizationService
        .listBranches({ page: 1, pageSize: 100 })
        .then((r) => {
          if (!cancelled) setBranches(r.items);
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [canRead, canReadUsers, canReadBranches]);

  const userMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const u of users) map.set(u.id, u.email);
    return map;
  }, [users]);

  const branchMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of branches) map.set(b.id, `${b.code} — ${b.name}`);
    for (const b of userBranches) {
      if (!map.has(b.id)) map.set(b.id, `${b.code} — ${b.name}`);
    }
    return map;
  }, [branches, userBranches]);

  const getActorLabel = useCallback(
    (actorId: string | null) => {
      if (!actorId) return 'System';
      return userMap.get(actorId) ?? actorId.slice(0, 8);
    },
    [userMap]
  );

  const getBranchLabel = useCallback(
    (branchId: string | null) => {
      if (!branchId) return 'Company-Wide';
      return branchMap.get(branchId) ?? branchId.slice(0, 8);
    },
    [branchMap]
  );

  const visibleRows = useMemo(() => {
    const items = listData?.items ?? [];
    const q = pageSearch.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (log) =>
        log.action.toLowerCase().includes(q) ||
        log.resource_type.toLowerCase().includes(q) ||
        (log.resource_id ?? '').toLowerCase().includes(q) ||
        getActorLabel(log.actor_user_id).toLowerCase().includes(q) ||
        (log.ip_address ?? '').toLowerCase().includes(q)
    );
  }, [listData, pageSearch, getActorLabel]);

  if (!canRead) {
    return (
      <div className="space-y-6">
        <ErpPageHeader
          title="Audit Logs"
          description="Immutable security and business mutation audit trail."
        />
        <ErpEmptyState
          icon={<ErpAuditIcon className="h-5 w-5" />}
          title="Audit Logs Access Restricted"
          description="You need the audit:read permission to inspect DRP IT Services audit logs."
        />
      </div>
    );
  }

  const clearFilters = () => {
    setPage(1);
    setActorFilter('');
    setActionFilter('');
    setResourceFilter('');
    setBranchFilter('');
    setDateFrom('');
    setDateTo('');
    setPageSearch('');
  };

  const columns: ErpColumn<AuditLogEntry>[] = [
    {
      key: 'created_at',
      header: 'Timestamp',
      render: (l) => (
        <span className="whitespace-nowrap text-slate-700">
          {new Date(l.created_at).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (l) => (
        <span className="font-medium text-slate-900">
          {getActorLabel(l.actor_user_id)}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (l) => (
        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
          {l.action}
        </span>
      ),
    },
    {
      key: 'resource',
      header: 'Resource',
      render: (l) => (
        <div>
          <p className="font-medium text-slate-800">{l.resource_type}</p>
          {l.resource_id && (
            <p className="font-mono text-[10px] text-slate-500">
              {l.resource_id.slice(0, 12)}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'branch',
      header: 'Branch',
      render: (l) => getBranchLabel(l.branch_id),
    },
    {
      key: 'ip',
      header: 'IP Address',
      render: (l) => (
        <span className="font-mono text-[11px] text-slate-600">
          {l.ip_address || '—'}
        </span>
      ),
    },
    {
      key: 'details',
      header: 'Details',
      className: 'text-right',
      render: (l) => (
        <button
          type="button"
          onClick={() => setSelectedLog(l)}
          className="text-xs font-medium text-[#2b7bba] hover:underline"
        >
          Inspect
        </button>
      ),
    },
  ];

  const activeBranchObj = userBranches.find((b) => b.id === activeBranchId);
  const branchBadge = activeBranchObj
    ? `${activeBranchObj.code} — ${activeBranchObj.name}`
    : activeBranchId === 'ALL'
      ? 'Company-Wide'
      : 'Scoped';

  return (
    <div className="space-y-6">
      <ErpPageHeader
        title="Audit Logs"
        description="Read-only security and business mutation audit trail for DRP IT Services."
        badge={branchBadge}
        actions={
          <button
            type="button"
            onClick={() => void reload()}
            disabled={loading}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        }
      />

      {/* Accurate API-backed Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Total Matching Records
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {listData ? listData.total : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Active Branch Context
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{branchBadge}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Pagination
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            {listData
              ? `Page ${listData.page} of ${Math.max(1, listData.total_pages)}`
              : '—'}
          </p>
        </div>
      </div>

      {selectedLog && (
        <AuditLogDetailsPanel
          log={selectedLog}
          actorLabel={getActorLabel(selectedLog.actor_user_id)}
          branchLabel={getBranchLabel(selectedLog.branch_id)}
          onClose={() => setSelectedLog(null)}
        />
      )}

      <ErpSection
        title="Audit Trail"
        description="Filter by actor, action, resource type, branch, or UTC date range."
        headerAction={
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            Clear Filters
          </button>
        }
      >
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {users.length > 0 && (
            <select
              aria-label="Filter by actor"
              value={actorFilter}
              onChange={(e) => {
                setPage(1);
                setActorFilter(e.target.value);
              }}
              className={CONTROL_CLASS}
            >
              <option value="">All Actors</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.email}
                </option>
              ))}
            </select>
          )}
          <input
            aria-label="Filter by exact action"
            type="text"
            value={actionFilter}
            onChange={(e) => {
              setPage(1);
              setActionFilter(e.target.value);
            }}
            placeholder="Exact action (e.g. auth.login)"
            className={CONTROL_CLASS}
          />
          <input
            aria-label="Filter by exact resource type"
            type="text"
            value={resourceFilter}
            onChange={(e) => {
              setPage(1);
              setResourceFilter(e.target.value);
            }}
            placeholder="Resource type (e.g. employee)"
            className={CONTROL_CLASS}
          />
          {(!activeBranchId || activeBranchId === 'ALL') && branches.length > 0 && (
            <select
              aria-label="Filter by branch"
              value={branchFilter}
              onChange={(e) => {
                setPage(1);
                setBranchFilter(e.target.value);
              }}
              className={CONTROL_CLASS}
            >
              <option value="">All Authorized Branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </option>
              ))}
            </select>
          )}
          <input
            aria-label="Date from"
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setPage(1);
              setDateFrom(e.target.value);
            }}
            className={CONTROL_CLASS}
          />
          <input
            aria-label="Date to"
            type="date"
            value={dateTo}
            onChange={(e) => {
              setPage(1);
              setDateTo(e.target.value);
            }}
            className={CONTROL_CLASS}
          />
        </div>

        <div className="mb-4">
          <ErpSearchInput
            id="audit-page-search"
            value={pageSearch}
            onChange={setPageSearch}
            placeholder="Quick filter current page (action, resource, IP, actor)..."
            label="Filter current page"
          />
        </div>

        {loading && <ErpLoadingState rows={6} label="Loading audit logs" />}
        {!loading && error && (
          <ErpErrorState message={error} onRetry={() => void reload()} />
        )}
        {!loading && !error && listData && (
          <>
            <ErpDataTable
              columns={columns}
              rows={visibleRows}
              getRowKey={(l) => l.id}
              emptyState={
                <ErpEmptyState
                  icon={<ErpAuditIcon className="h-5 w-5" />}
                  title="No audit events found"
                  description="No audit log entries match the selected filters."
                />
              }
            />
            <ErpPagination
              page={listData.page}
              pageSize={listData.page_size}
              total={listData.total}
              totalPages={listData.total_pages}
              onPageChange={setPage}
              disabled={loading}
            />
          </>
        )}
      </ErpSection>
    </div>
  );
}
