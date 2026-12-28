import type { ReactNode } from 'react';
import { AuthProvider } from '@/features/erp/auth/AuthContext';

export default function ErpAuthLayout({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
