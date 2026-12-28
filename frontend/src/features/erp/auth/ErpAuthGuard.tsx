'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/erp/auth/AuthContext';
import { ERP_ROUTES } from '@/features/erp/navigation';

export default function ErpAuthGuard({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace(ERP_ROUTES.login);
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-4 text-xs font-medium shadow-xs">
          Verifying ERP session...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-4 text-xs font-medium shadow-xs">
          Redirecting to ERP sign in...
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
