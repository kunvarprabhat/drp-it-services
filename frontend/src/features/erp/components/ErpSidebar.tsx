'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CloseIcon } from '@/components/Icons';
import WebsiteLogo from '@/components/layout/WebsiteLogo';
import { useAuth } from '@/features/erp/auth/AuthContext';
import {
  ERP_NAV_ITEMS,
  ERP_ROUTES,
  filterNavItemsForUser,
} from '@/features/erp/navigation';
import type { ErpNavItem } from '@/features/erp/types';
import {
  ErpAuditIcon,
  ErpBuildingIcon,
  ErpDashboardIcon,
  ErpSettingsIcon,
  ErpShieldIcon,
  ErpUserCogIcon,
  ErpUsersIcon,
} from '@/features/erp/components/ErpIcons';

function NavIcon({ icon }: { icon: ErpNavItem['icon'] }) {
  switch (icon) {
    case 'dashboard':
      return <ErpDashboardIcon className="h-4 w-4 shrink-0" />;
    case 'organization':
      return <ErpBuildingIcon className="h-4 w-4 shrink-0" />;
    case 'employees':
      return <ErpUsersIcon className="h-4 w-4 shrink-0" />;
    case 'users':
      return <ErpUserCogIcon className="h-4 w-4 shrink-0" />;
    case 'roles':
      return <ErpShieldIcon className="h-4 w-4 shrink-0" />;
    case 'audit':
      return <ErpAuditIcon className="h-4 w-4 shrink-0" />;
    case 'email':
      return (
        <svg
          className="h-4 w-4 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.8}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
      );
    case 'settings':
      return <ErpSettingsIcon className="h-4 w-4 shrink-0" />;
  }
}

export interface ErpSidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function ErpSidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
}: ErpSidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const visibleNavItems = filterNavItemsForUser(ERP_NAV_ITEMS, user);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const isExactActive = (href: string) => pathname === href;
  const isActive = (href: string) =>
    href === ERP_ROUTES.dashboard ? pathname === ERP_ROUTES.dashboard : pathname.startsWith(href);

  const toggleGroup = (id: string, currentlyOpen: boolean) => {
    setExpandedGroups((prev) => ({ ...prev, [id]: !currentlyOpen }));
  };

  const renderNavLinks = (isMobile: boolean) => (
    <nav aria-label="ERP Navigation" className="flex-1 space-y-1 px-2.5 py-4">
      {visibleNavItems.map((item) => {
        const hasChildren = Boolean(item.children && item.children.length > 0);
        const childActive = hasChildren && item.children!.some((c) => isActive(c.href));
        const active = hasChildren ? isExactActive(item.href) : isActive(item.href);
        const groupOpen =
          hasChildren && (expandedGroups[item.id] ?? (active || childActive));
        const showText = isMobile || !collapsed;

        return (
          <div key={item.id} className="space-y-1">
            <div className="flex items-center">
              <Link
                href={item.href}
                onClick={() => {
                  if (hasChildren) {
                    setExpandedGroups((prev) => ({ ...prev, [item.id]: true }));
                  }
                  if (isMobile) onCloseMobile();
                }}
                title={!showText ? item.label : undefined}
                className={`group relative flex flex-1 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#263238] text-white'
                    : childActive
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                } ${!showText ? 'justify-center px-2' : ''}`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-[#e8533d]"
                  />
                )}
                <NavIcon icon={item.icon} />
                {showText && <span className="truncate">{item.label}</span>}

                {!showText && (
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-full z-50 ml-2.5 hidden whitespace-nowrap rounded-md border border-slate-200 bg-slate-900 px-2.5 py-1 text-xs font-medium text-white shadow-md group-hover:block"
                  >
                    {item.label}
                  </span>
                )}
              </Link>
              {hasChildren && showText && (
                <button
                  type="button"
                  onClick={() => toggleGroup(item.id, groupOpen)}
                  aria-label={groupOpen ? `Collapse ${item.label}` : `Expand ${item.label}`}
                  aria-expanded={groupOpen}
                  className="ml-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                >
                  <svg
                    className={`h-3.5 w-3.5 transition-transform duration-150 ${
                      groupOpen ? 'rotate-180' : ''
                    }`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
                  </svg>
                </button>
              )}
            </div>

            {hasChildren && showText && groupOpen && (
              <div className="ml-4 space-y-0.5 border-l border-slate-200 pl-3">
                {item.children!.map((child) => {
                  const subActive = isActive(child.href);
                  return (
                    <Link
                      key={child.id}
                      href={child.href}
                      onClick={isMobile ? onCloseMobile : undefined}
                      className={`relative flex items-center rounded-md px-2.5 py-2 text-xs font-medium transition-colors ${
                        subActive
                          ? 'bg-[#263238] text-white'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      {subActive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-[#e8533d]"
                        />
                      )}
                      <span className="truncate">{child.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-slate-200 bg-white transition-[width] duration-200 lg:flex ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div
          className={`flex h-16 items-center border-b border-slate-200 px-4 ${
            collapsed ? 'justify-center px-2' : 'justify-between'
          }`}
        >
          {collapsed ? (
            <Link
              href={ERP_ROUTES.dashboard}
              title="DRP IT Services ERP"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-[#e8533d]"
            >
              DRP
            </Link>
          ) : (
            <div className="flex items-center gap-2.5">
              <WebsiteLogo />
              <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                ERP
              </span>
            </div>
          )}
        </div>

        {renderNavLinks(false)}

        <div className="border-t border-slate-200 p-3">
          {!collapsed ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Organization
              </p>
              <p className="mt-0.5 truncate text-xs font-semibold text-slate-800">
                DRP IT Services
              </p>
            </div>
          ) : (
            <div
              title="DRP IT Services"
              className="mx-auto flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-[10px] font-bold text-slate-700"
            >
              HO
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            aria-hidden="true"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-900/40"
          />
          <aside className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
              <div className="flex items-center gap-2">
                <WebsiteLogo />
                <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                  ERP
                </span>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close ERP menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(true)}
          </aside>
        </div>
      )}
    </>
  );
}
