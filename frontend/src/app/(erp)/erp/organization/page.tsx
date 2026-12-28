import type { Metadata } from 'next';
import ErpOrganizationPage from '@/features/erp/organization/pages/ErpOrganizationPage';

export const metadata: Metadata = { title: 'Organization' };

export default function OrganizationRoutePage() {
  return <ErpOrganizationPage />;
}
