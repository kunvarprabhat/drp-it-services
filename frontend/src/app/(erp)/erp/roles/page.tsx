import type { Metadata } from 'next';
import ErpRolesPage from '@/features/erp/access-control/pages/ErpRolesPage';

export const metadata: Metadata = { title: 'Roles & Permissions' };

export default function RolesRoutePage() {
  return <ErpRolesPage />;
}
