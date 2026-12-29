'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { MenuIcon } from '@/components/Icons';
import { useAuth } from '@/features/erp/auth/AuthContext';
import ErpBreadcrumb from '@/features/erp/components/ErpBreadcrumb';
import {
  ErpBellIcon,
  ErpBuildingIcon,
  ErpChevronDownIcon,
  ErpLogOutIcon,
  ErpPanelLeftIcon,
  ErpSettingsIcon,
} from '@/features/erp/components/ErpIcons';
import ErpUserAvatar from '@/features/erp/components/ErpUserAvatar';
import { ERP_NAV_ITEMS, ERP_ROUTES } from '@/features/erp/navigation';
import type { ErpBreadcrumbItem } from '@/features/erp/types';

export interface ErpTopbarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenMobile: () => void;
}

function buildBreadcrumbs(pathname: string): ErpBreadcrumbItem[] {
  const base: ErpBreadcrumbItem[] = [{ label: 'ERP', href: ERP_ROUTES.dashboard }];
  if (pathname === ERP_ROUTES.dashboard) {
    return [...base, { label: 'Dashboard' }];
  }
  const match = ERP_NAV_ITEMS.find(
    (item) => item.href !== ERP_ROUTES.dashboard && pathname.startsWith(item.href)
  );
  if (match) {
    return [...base, { label: match.label }];
  }
  return base;
}

export default function ErpTopbar({
  collapsed,
  onToggleCollapse,
  onOpenMobile,
}: ErpTopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, branches, activeBranchId, setActiveBranchId, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const breadcrumbs = buildBreadcrumbs(pathname);
  const displayName = user?.full_name || null;
  const roleLabel = user?.is_company_admin
    ? 'Company Admin'
    : user?.roles[0] ?? 'ERP Staff';

  async function handleLogout() {
    setLoggingOut(true);
    setProfileOpen(false);
    await logout();
    router.replace(ERP_ROUTES.login);
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open ERP navigation"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 lg:hidden"
        >
          <MenuIcon className="h-4 w-4" />
        </button>

        {/* Desktop Sidebar Collapse Toggle */}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 lg:inline-flex"
        >
          <ErpPanelLeftIcon className="h-4 w-4" />
        </button>

        <div className="hidden sm:block">
          <ErpBreadcrumb items={breadcrumbs} />
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Branch Selector wired to AuthContext */}
        <div className="relative flex items-center">
          <ErpBuildingIcon className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
          <select
            aria-label="Active Branch"
            value={activeBranchId ?? ''}
            onChange={(e) => setActiveBranchId(e.target.value || null)}
            disabled={branches.length === 0}
            className="h-9 max-w-[175px] appearance-none rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-7 text-xs font-medium text-slate-700 outline-none transition hover:border-slate-300 focus:border-[#3b8fd4] disabled:opacity-60 sm:max-w-[230px]"
          >
            {branches.length === 0 ? (
              <option value="">No Branch Assigned</option>
            ) : (
              branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </option>
              ))
            )}
          </select>
          <ErpChevronDownIcon className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-slate-400" />
        </div>

        {/* Notifications (UI-only) */}
        <button
          type="button"
          aria-label="Notifications"
          title="Notifications"
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
        >
          <ErpBellIcon className="h-4 w-4" />
        </button>

        {/* User Avatar & Dropdown */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            aria-expanded={profileOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-left transition hover:bg-slate-50"
          >
            <ErpUserAvatar
              photoUrl={user?.profile_photo_url}
              name={displayName}
              email={user?.email}
              size="sm"
            />
            <span className="hidden text-xs font-medium text-slate-700 md:inline">
              {displayName || roleLabel}
            </span>
            <ErpChevronDownIcon className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {profileOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
            >
              <div className="flex items-center gap-2.5 border-b border-slate-100 px-3 py-2">
                <ErpUserAvatar
                  photoUrl={user?.profile_photo_url}
                  name={displayName}
                  email={user?.email}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900">
                    {displayName || roleLabel}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
                </div>
              </div>
              <Link
                href={ERP_ROUTES.settings}
                role="menuitem"
                onClick={() => setProfileOpen(false)}
                className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <ErpSettingsIcon className="h-3.5 w-3.5 text-slate-500" />
                Settings
              </Link>
              <button
                type="button"
                role="menuitem"
                disabled={loggingOut}
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-60"
              >
                <ErpLogOutIcon className="h-3.5 w-3.5" />
                {loggingOut ? 'Signing out...' : 'Logout'}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
