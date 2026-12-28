'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import WebsiteLogo from '@/components/layout/WebsiteLogo';
import DesktopNavigation from '@/components/navigation/DesktopNavigation';
import MobileNavToggle from '@/components/navigation/MobileNavToggle';
import MobileMenuDrawer from '@/components/navigation/MobileMenuDrawer';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function WebsiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 border-b border-slate-200 transition-all duration-200 ${
        scrolled ? 'navbar-glass shadow-sm' : 'bg-white'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <WebsiteLogo />

        <DesktopNavigation />

        <div className="hidden items-center gap-2.5 lg:flex">
          <Link
            href="/erp/login"
            aria-label="ERP Staff Login"
            title="ERP Staff Login"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b8fd4]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.9}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4 text-slate-600"
            >
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
              <polyline points="10 17 15 12 10 7" />
              <line x1="15" y1="12" x2="3" y2="12" />
            </svg>
            <span>Login</span>
          </Link>
          <Link
            href={WEBSITE_ROUTES.contactUs}
            className="rounded-lg bg-[#e8533d] px-4 py-2 text-sm font-semibold text-white transition-transform duration-200 hover:bg-[#d6432e] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8533d]"
          >
            Get a Free Quote
          </Link>
        </div>

        <MobileNavToggle
          open={open}
          onToggle={() => setOpen((prev) => !prev)}
          controlsId="mobile-menu"
        />
      </div>

      <MobileMenuDrawer open={open} onClose={() => setOpen(false)} id="mobile-menu" />
    </header>
  );
}
