import type { Metadata } from 'next';
import ErpLoginForm from '@/features/erp/auth/ErpLoginForm';

export const metadata: Metadata = {
  title: 'Sign In | DRP IT Services ERP',
  robots: {
    index: false,
    follow: false,
  },
};

export default function ErpLoginPage() {
  return <ErpLoginForm />;
}
