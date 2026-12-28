import type { Metadata } from 'next';
import Link from 'next/link';
import ErpEmptyState from '@/features/erp/components/ErpEmptyState';
import { ErpSettingsIcon } from '@/features/erp/components/ErpIcons';
import ErpPageHeader from '@/features/erp/components/ErpPageHeader';
import { ERP_ROUTES } from '@/features/erp/navigation';

export const metadata: Metadata = { title: 'Settings' };

export default function ErpSettingsPage() {
  return (
    <div className="space-y-6">
      <ErpPageHeader
        title="ERP Settings"
        description="Account preferences and security configuration."
        badge="Upcoming"
      />
      <ErpEmptyState
        icon={<ErpSettingsIcon className="h-5 w-5" />}
        title="Account & Security Settings"
        description="Password change and session preferences (/api/v1/auth/change-password and /api/v1/auth/me) are available on the backend and will be surfaced here in a future update."
        action={
          <Link
            href={ERP_ROUTES.dashboard}
            className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Dashboard
          </Link>
        }
      />
    </div>
  );
}
