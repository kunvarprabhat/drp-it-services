import type { Metadata } from 'next';
import ErpSettingsPage from '@/features/erp/settings/pages/ErpSettingsPage';

export const metadata: Metadata = { title: 'Settings' };

export default function SettingsRoutePage() {
  return <ErpSettingsPage />;
}
