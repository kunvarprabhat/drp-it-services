'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowRightIcon,
  CloseIcon,
  DashboardIcon,
  LayersIcon,
  ShieldIcon,
  StarIcon,
  UsersIcon,
  WalletIcon,
  WhatsAppIcon,
} from '@/components/Icons';
import WebsiteLogo from '@/components/layout/WebsiteLogo';
import { HEADER_NAV_ITEMS } from '@/components/navigation/DesktopNavigation';
import { SERVICES_CATALOG } from '@/lib/services-data';
import { SITE_CONFIG } from '@/lib/site-config';
import { WEBSITE_ROUTES } from '@/routes/routes';

function getServiceIcon(slug: string) {
  switch (slug) {
    case 'web-mobile-app-development':
      return <DashboardIcon className="h-4 w-4 text-[var(--color-primary)]" />;
    case 'cloud-devops-cybersecurity':
      return <ShieldIcon className="h-4 w-4 text-[var(--color-secondary-dark)]" />;
    case 'ai-chatbots-workflow-automation':
      return <LayersIcon className="h-4 w-4 text-[var(--color-primary)]" />;
    case 'digital-marketing-brand-growth':
      return <StarIcon className="h-4 w-4 text-[var(--color-secondary-dark)]" />;
    case 'ecommerce-payment-platforms':
      return <WalletIcon className="h-4 w-4 text-[var(--color-primary)]" />;
    default:
      return <UsersIcon className="h-4 w-4 text-[var(--color-secondary-dark)]" />;
  }
}

export interface MobileMenuDrawerProps {
  open: boolean;
  onClose: () => void;
  id?: string;
}

export default function MobileMenuDrawer({
  open,
  onClose,
  id = 'mobile-menu',
}: MobileMenuDrawerProps) {
  const pathname = usePathname();
  const router = useRouter();
  const drawerRef = useRef<HTMLDivElement>(null);
  const [servicesExpanded, setServicesExpanded] = useState(
    pathname.startsWith(WEBSITE_ROUTES.services)
  );

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  const whatsappUrl = `https://wa.me/${SITE_CONFIG.whatsapp}?text=${encodeURIComponent(
    `Hi ${SITE_CONFIG.name}! I would like to discuss a project.`
  )}`;

  useEffect(() => {
    if (!open) return;

    const drawer = drawerRef.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusables = drawer?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    focusables?.[0]?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !drawer) return;

      const currentFocusables = drawer.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (currentFocusables.length === 0) return;

      const first = currentFocusables[0];
      const last = currentFocusables[currentFocusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [open, onClose]);

  function handleQuoteClick() {
    onClose();
    const contactEl = document.getElementById('contact');
    if (contactEl && pathname === WEBSITE_ROUTES.home) {
      contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    router.push('/#contact');
  }

  return (
    <div
      aria-hidden={!open}
      className={`fixed inset-0 z-50 lg:hidden ${
        open ? 'pointer-events-auto' : 'pointer-events-none invisible'
      }`}
    >
      {/* Dimmed Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-slate-950/45 backdrop-blur-[2px] transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Frosted-Glass Slide-Over Panel */}
      <div
        id={id}
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation menu"
        className={`fixed top-0 right-0 flex h-[100dvh] w-[min(21rem,88vw)] flex-col border-l border-white/60 bg-white/90 shadow-2xl backdrop-blur-xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--color-border)]/80 px-5 py-3.5">
          <WebsiteLogo />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="focus-ring inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-white/70 text-[var(--color-ink)] transition hover:bg-[var(--color-surface-subtle)] active:scale-95"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Navigation Links */}
        <nav
          aria-label="Mobile navigation"
          className="flex-1 overflow-y-auto px-4 py-4"
        >
          <ul className="space-y-1">
            {HEADER_NAV_ITEMS.map((item, idx) => {
              const active = isActive(item.href);
              const staggerStyle = {
                transitionDelay: open ? `${60 + idx * 32}ms` : '0ms',
              };

              if (item.label === 'Services') {
                return (
                  <li
                    key={item.href}
                    style={staggerStyle}
                    className={`transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      open
                        ? 'translate-y-0 opacity-100'
                        : 'translate-y-2 opacity-0'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setServicesExpanded((prev) => !prev)}
                      aria-expanded={servicesExpanded}
                      aria-controls="mobile-services-submenu"
                      className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-[15px] font-medium transition ${
                        active
                          ? 'bg-[var(--color-primary)]/10 font-semibold text-[var(--color-primary)]'
                          : 'text-[var(--color-text)] hover:bg-slate-100/80'
                      }`}
                    >
                      <span>{item.label}</span>
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                          servicesExpanded ? 'rotate-180 text-[var(--color-primary)]' : ''
                        }`}
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>

                    {/* Smooth CSS grid-row accordion */}
                    <div
                      id="mobile-services-submenu"
                      className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        servicesExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="mt-1 space-y-1 border-l-2 border-[var(--color-border)] pl-3 ml-3.5 py-1">
                          {SERVICES_CATALOG.map((service) => (
                            <Link
                              key={service.id}
                              href={WEBSITE_ROUTES.serviceDetails(service.slug)}
                              onClick={onClose}
                              tabIndex={servicesExpanded ? 0 : -1}
                              className="flex min-h-[44px] items-start gap-2.5 rounded-lg px-2.5 py-2 transition hover:bg-slate-100/80"
                            >
                              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border)] bg-white shadow-[var(--shadow-xs)]">
                                {getServiceIcon(service.slug)}
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate text-xs font-semibold text-[var(--color-text)]">
                                  {service.title}
                                </span>
                                <span className="block truncate text-[11px] text-[var(--color-text-muted)]">
                                  {service.category}
                                </span>
                              </span>
                            </Link>
                          ))}
                          <Link
                            href={WEBSITE_ROUTES.services}
                            onClick={onClose}
                            tabIndex={servicesExpanded ? 0 : -1}
                            className="flex min-h-[44px] items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary)]/5"
                          >
                            <span>View All Services</span>
                            <ArrowRightIcon className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              }

              return (
                <li
                  key={item.href}
                  style={staggerStyle}
                  className={`transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    open
                      ? 'translate-y-0 opacity-100'
                      : 'translate-y-2 opacity-0'
                  }`}
                >
                  <Link
                    href={item.href}
                    onClick={onClose}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-[15px] font-medium transition ${
                      active
                        ? 'bg-[var(--color-primary)]/10 font-semibold text-[var(--color-primary)]'
                        : 'text-[var(--color-text)] hover:bg-slate-100/80 hover:text-[var(--color-primary)]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Sticky Bottom Quick-Action Bar */}
        <div
          className="shrink-0 border-t border-[var(--color-border)]/80 bg-white/85 px-4 pt-3.5 backdrop-blur-md"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleQuoteClick}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--color-primary-hover)] active:scale-[0.98]"
            >
              <span>Get a Free Quote</span>
              <ArrowRightIcon className="h-4 w-4" />
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 active:scale-[0.98]"
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span>WhatsApp Us</span>
            </a>
          </div>
          <Link
            href="/erp/login"
            onClick={onClose}
            className="mt-2.5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98]"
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
            <span>ERP Staff Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
