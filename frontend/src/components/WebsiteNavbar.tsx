'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { WEBSITE_ROUTES } from '@/routes/routes';

const NAV_ITEMS = [
  { label: 'Home', href: WEBSITE_ROUTES.home },
  { label: 'About Us', href: WEBSITE_ROUTES.aboutUs },
  { label: 'Services', href: WEBSITE_ROUTES.services },
  { label: 'Portfolio', href: WEBSITE_ROUTES.portfolio },
  { label: 'Industries', href: WEBSITE_ROUTES.industries },
  { label: 'Careers', href: WEBSITE_ROUTES.careers },
  { label: 'Blog', href: WEBSITE_ROUTES.blog },
  { label: 'Contact', href: WEBSITE_ROUTES.contactUs },
];

export default function WebsiteNavbar({
  mobile = false,
  onNavigate,
}: {
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  if (mobile) {
    return (
      <nav className="flex flex-col gap-2 text-sm font-medium text-slate-700">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`rounded-lg px-2 py-1.5 transition ${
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

  return (
    <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 lg:flex">
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`transition ${
            isActive(item.href)
              ? 'font-semibold text-[#e8533d]'
              : 'hover:text-[#e8533d]'
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
