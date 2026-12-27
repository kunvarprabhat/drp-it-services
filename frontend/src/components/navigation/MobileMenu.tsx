'use client';

import Link from 'next/link';
import MobileNavigation from '@/components/navigation/MobileNavigation';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function MobileMenu({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      id="mobile-menu"
      className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden"
    >
      <MobileNavigation onNavigate={onClose} />
      <Link
        href={WEBSITE_ROUTES.contactUs}
        onClick={onClose}
        className="mt-3 block rounded-lg bg-[#e8533d] px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-[#d6432e]"
      >
        Get a Free Quote
      </Link>
    </div>
  );
}
