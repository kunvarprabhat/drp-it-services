'use client';

import Link from 'next/link';
import MobileNavigation from '@/components/navigation/MobileNavigation';
import MobileDrawer from '@/components/ui/MobileDrawer';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function MobileMenu({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <MobileDrawer open={open} onClose={onClose} title="DRP IT Services">
      <MobileNavigation onNavigate={onClose} />
      <Link
        href={WEBSITE_ROUTES.contactUs}
        onClick={onClose}
        className="mt-4 flex min-h-[44px] items-center justify-center rounded-lg bg-[#e8533d] px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-[#d6432e]"
      >
        Get a Free Quote
      </Link>
    </MobileDrawer>
  );
}
