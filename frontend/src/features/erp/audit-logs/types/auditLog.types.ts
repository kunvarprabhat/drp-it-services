export interface AuditLogEntry {
  id: string;
  actor_user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  company_id: string | null;
  branch_id: string | null;
  department_id: string | null;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  correlation_id: string | null;
  created_at: string;
}

export interface PaginatedAuditLogs {
  items: AuditLogEntry[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ListAuditLogsParams {
  page?: number;
  pageSize?: number;
  actorUserId?: string | null;
  action?: string | null;
  resourceType?: string | null;
  branchId?: string | null;
  dateFrom?: string | null;
  dateTo?: string | null;
  search?: string | null;
  activeBranchId?: string | null;
}
