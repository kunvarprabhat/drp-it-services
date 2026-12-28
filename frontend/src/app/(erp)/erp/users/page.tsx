import type { Metadata } from 'next';
import ErpUsersPage from '@/features/erp/access-control/pages/ErpUsersPage';

export const metadata: Metadata = { title: 'User Management' };

export default function UsersRoutePage() {
  return <ErpUsersPage />;
}
