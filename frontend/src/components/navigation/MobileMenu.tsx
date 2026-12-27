'use client';

import MobileMenuDrawer from '@/components/navigation/MobileMenuDrawer';

export default function MobileMenu({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return <MobileMenuDrawer open={open} onClose={onClose} />;
}
