import type { Metadata } from 'next';
import ErpAuditLogsPage from '@/features/erp/audit-logs/pages/ErpAuditLogsPage';

export const metadata: Metadata = { title: 'Audit Logs' };

export default function AuditLogsRoutePage() {
  return <ErpAuditLogsPage />;
}
