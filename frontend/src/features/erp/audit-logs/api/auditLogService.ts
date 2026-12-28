import { erpFetch } from '../../api/erpClient.ts';
import type { ApiEnvelope } from '../../auth/types.ts';
import type {
  ListAuditLogsParams,
  PaginatedAuditLogs,
} from '../types/auditLog.types.ts';

function normalizeBranchHeader(branchId?: string | null): string | null {
  return branchId && branchId !== 'ALL' ? branchId : null;
}

export function normalizeDateBoundary(
  value: string | null | undefined,
  boundary: 'start' | 'end'
): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return boundary === 'start'
      ? `${trimmed}T00:00:00Z`
      : `${trimmed}T23:59:59Z`;
  }
  return trimmed;
}

const SENSITIVE_KEY_RE =
  /(password|secret|token|hash|authorization|cookie|private_key)/i;

export function redactSensitiveAuditValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(redactSensitiveAuditValue);
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SENSITIVE_KEY_RE.test(k) ? '[REDACTED]' : redactSensitiveAuditValue(v);
    }
    return out;
  }
  return value;
}

export function formatAuditMetadata(
  data: Record<string, unknown> | null | undefined
): string {
  if (!data || Object.keys(data).length === 0) return '—';
  try {
    return JSON.stringify(redactSensitiveAuditValue(data), null, 2);
  } catch {
    return '[Unserializable metadata]';
  }
}

export const auditLogService = {
  async listAuditLogs(
    params: ListAuditLogsParams = {}
  ): Promise<PaginatedAuditLogs> {
    const query = new URLSearchParams();
    query.set('page', String(params.page ?? 1));
    query.set('page_size', String(params.pageSize ?? 20));

    if (params.actorUserId?.trim()) {
      query.set('actor_user_id', params.actorUserId.trim());
    }
    if (params.action?.trim()) {
      query.set('action', params.action.trim());
    }
    if (params.resourceType?.trim()) {
      query.set('resource_type', params.resourceType.trim());
    }

    const effectiveBranch = normalizeBranchHeader(
      params.branchId ?? params.activeBranchId
    );
    if (effectiveBranch) {
      query.set('branch_id', effectiveBranch);
    }

    const dateFrom = normalizeDateBoundary(params.dateFrom, 'start');
    if (dateFrom) query.set('date_from', dateFrom);

    const dateTo = normalizeDateBoundary(params.dateTo, 'end');
    if (dateTo) query.set('date_to', dateTo);

    if (params.search?.trim()) {
      query.set('search', params.search.trim());
    }

    const res = await erpFetch<ApiEnvelope<PaginatedAuditLogs>>(
      `/audit-logs?${query.toString()}`,
      {
        method: 'GET',
        branchId: normalizeBranchHeader(params.activeBranchId ?? params.branchId),
      }
    );
    return res.data;
  },
};
