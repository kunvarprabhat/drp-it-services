'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { WhatsAppIcon } from '@/components/Icons';
import WebsiteLogo from '@/components/layout/WebsiteLogo';
import DesktopNavigation from '@/components/navigation/DesktopNavigation';
import MobileNavToggle from '@/components/navigation/MobileNavToggle';
import MobileMenuDrawer from '@/components/navigation/MobileMenuDrawer';
import { SITE_CONFIG } from '@/lib/site-config';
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
          <a
            href={`https://wa.me/${SITE_CONFIG.whatsapp}?text=${encodeURIComponent(
              `Hi ${SITE_CONFIG.name}! I would like to discuss a project.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <WhatsAppIcon className="h-4 w-4" />
            <span>WhatsApp Us</span>
          </a>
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
