'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HEADER_NAV_ITEMS } from '@/components/navigation/DesktopNavigation';

export default function MobileNavigation({
  onNavigate,
}: {
  onNavigate: () => void;
}) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  return (
    <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
      {HEADER_NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={onNavigate}
          aria-current={isActive(item.href) ? 'page' : undefined}
          className={`flex min-h-[44px] items-center rounded-lg px-3 py-2 transition focus-visible:outline-2 focus-visible:outline-[#3b8fd4] ${
            isActive(item.href)
              ? 'bg-[#e8533d]/10 font-semibold text-[#e8533d]'
              : 'hover:bg-slate-50 hover:text-[#e8533d]'
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
