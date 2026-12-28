import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { AuthProvider } from '@/features/erp/auth/AuthContext';
import ErpAuthGuard from '@/features/erp/auth/ErpAuthGuard';
import ErpLayout from '@/layouts/ErpLayout';

export const metadata: Metadata = {
  title: {
    default: 'DRP IT Services ERP',
    template: '%s | DRP IT Services ERP',
  },
  description: 'Internal single-company ERP workspace for DRP IT Services.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function ErpRootLayout({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <ErpAuthGuard>
          <ErpLayout>{children}</ErpLayout>
        </ErpAuthGuard>
      </AuthProvider>
    </ToastProvider>
  );
}
