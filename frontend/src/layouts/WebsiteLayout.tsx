import type { ReactNode } from 'react';
import WebsiteHeader from '@/components/WebsiteHeader';
import WebsiteFooter from '@/components/WebsiteFooter';
import FloatingWhatsAppButton from '@/components/FloatingWhatsAppButton';

export default function WebsiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <WebsiteHeader />
      <main className="page-enter flex-1">{children}</main>
      <WebsiteFooter />
      <FloatingWhatsAppButton />
    </div>
  );
}
