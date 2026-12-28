import type { Metadata } from 'next';
import ErpDashboardPage from '@/features/erp/pages/ErpDashboardPage';

export const metadata: Metadata = {
  title: 'Dashboard',
};

export default function ErpPage() {
  return <ErpDashboardPage />;
}
