'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SERVICES_DATA } from '@/data/websiteData';
import { WEBSITE_ROUTES } from '@/routes/routes';

export const HEADER_NAV_ITEMS = [
  { label: 'Home', href: WEBSITE_ROUTES.home },
  { label: 'About Us', href: WEBSITE_ROUTES.aboutUs },
  { label: 'Services', href: WEBSITE_ROUTES.services },
  { label: 'Portfolio', href: WEBSITE_ROUTES.portfolio },
  { label: 'Industries', href: WEBSITE_ROUTES.industries },
  { label: 'Careers', href: WEBSITE_ROUTES.careers },
  { label: 'Blog', href: WEBSITE_ROUTES.blog },
  { label: 'Contact', href: WEBSITE_ROUTES.contactUs },
];

export default function DesktopNavigation() {
  const pathname = usePathname();
  const [servicesOpen, setServicesOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setServicesOpen(false);
    }
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setServicesOpen(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <nav
      aria-label="Main navigation"
      className="hidden items-center gap-6 text-sm font-medium text-slate-600 lg:flex"
    >
      {HEADER_NAV_ITEMS.map((item) => {
        if (item.label === 'Services') {
          return (
            <div
              key={item.href}
              ref={dropdownRef}
              className="relative"
              onMouseEnter={() => setServicesOpen(true)}
              onMouseLeave={() => setServicesOpen(false)}
            >
              <button
                type="button"
                aria-expanded={servicesOpen}
                aria-haspopup="menu"
                onClick={() => setServicesOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded-md px-1 py-0.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b8fd4] ${
                  isActive(item.href)
                    ? 'font-semibold text-[#e8533d]'
                    : 'hover:text-[#e8533d]'
                }`}
              >
                <span>Services</span>
                <span className="text-[10px]" aria-hidden="true">
                  ▾
                </span>
              </button>

              {servicesOpen && (
                <div
                  role="menu"
                  className="popover-enter absolute left-0 top-full z-50 w-72 pt-2"
                >
                  <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                    {SERVICES_DATA.map((service) => (
                      <Link
                        key={service.id}
                        href={WEBSITE_ROUTES.serviceDetails(service.slug)}
                        role="menuitem"
                        onClick={() => setServicesOpen(false)}
                        className="block rounded-lg px-3 py-2 text-xs transition hover:bg-slate-50"
                      >
                        <div className="font-semibold text-slate-900">
                          {service.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {service.category}
                        </div>
                      </Link>
                    ))}
                    <div className="mt-1 border-t border-slate-100 pt-1">
                      <Link
                        href={WEBSITE_ROUTES.services}
                        role="menuitem"
                        onClick={() => setServicesOpen(false)}
                        className="block rounded-lg px-3 py-2 text-xs font-semibold text-[#e8533d] hover:bg-slate-50"
                      >
                        View All Services →
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? 'page' : undefined}
            className={`relative rounded-md px-1 py-1 transition-colors duration-200 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:bg-[#e8533d] after:transition-all after:duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b8fd4] ${
              isActive(item.href)
                ? 'font-semibold text-[#e8533d] after:w-full'
                : 'after:w-0 hover:text-[#e8533d] hover:after:w-full'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
