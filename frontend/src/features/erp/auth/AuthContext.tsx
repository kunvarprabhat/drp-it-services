'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useToast } from '@/components/ui/ToastProvider';
import {
  refreshSessionSilent,
  setErpApiErrorHandler,
  setErpAuthFailureHandler,
} from '@/features/erp/api/erpClient';
import {
  fetchAuthorizedBranches,
  fetchMeRequest,
  loginRequest,
  logoutRequest,
} from '@/features/erp/auth/authService';
import { tokenStore } from '@/features/erp/auth/tokenStore';
import type { AuthMe, LoginCredentials } from '@/features/erp/auth/types';
import type { ErpBranchOption } from '@/features/erp/types';

export interface AuthContextValue {
  user: AuthMe | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  branches: ErpBranchOption[];
  activeBranchId: string | null;
  setActiveBranchId: (branchId: string | null) => void;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions?: readonly string[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function deriveFallbackBranches(me: AuthMe): ErpBranchOption[] {
  const list: ErpBranchOption[] = me.branch_ids.map((id, index) => ({
    id,
    code: id === me.default_branch_id ? 'DEFAULT' : `BR-${index + 1}`,
    name: id === me.default_branch_id ? 'Default Assigned Branch' : `Branch (${id.slice(0, 8)})`,
    isHeadOffice: id === me.default_branch_id,
  }));
  if (me.is_company_wide) {
    return [{ id: 'ALL', code: 'ALL', name: 'All Branches (Company-Wide)' }, ...list];
  }
  return list;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { showToast } = useToast();
  const [user, setUser] = useState<AuthMe | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [branches, setBranches] = useState<ErpBranchOption[]>([]);
  const [activeBranchId, setActiveBranchId] = useState<string | null>(null);

  const clearSessionState = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setBranches([]);
    setActiveBranchId(null);
  }, []);

  const hydrateBranches = useCallback(async (me: AuthMe) => {
    const canReadBranches = me.is_company_admin || me.permissions.includes('branches:read');
    let options: ErpBranchOption[];
    if (canReadBranches) {
      try {
        const fetched = await fetchAuthorizedBranches();
        const allowedSet = new Set(me.branch_ids);
        const filtered = me.is_company_wide
          ? fetched
          : fetched.filter((b) => allowedSet.has(b.id));
        options = me.is_company_wide
          ? [{ id: 'ALL', code: 'ALL', name: 'All Branches (Company-Wide)' }, ...filtered]
          : filtered;
      } catch {
        options = deriveFallbackBranches(me);
      }
    } else {
      options = deriveFallbackBranches(me);
    }

    setBranches(options);
    setActiveBranchId((prev) => {
      if (prev && options.some((o) => o.id === prev)) return prev;
      if (me.default_branch_id && options.some((o) => o.id === me.default_branch_id)) {
        return me.default_branch_id;
      }
      if (me.is_company_wide) return 'ALL';
      return options[0]?.id ?? null;
    });
  }, []);

  useEffect(() => {
    setErpAuthFailureHandler(() => {
      clearSessionState();
      showToast('Session expired. Please sign in again.', 'error');
    });
    setErpApiErrorHandler((msg) => showToast(msg, 'error'));
    return () => {
      setErpAuthFailureHandler(null);
      setErpApiErrorHandler(null);
    };
  }, [clearSessionState, showToast]);

  useEffect(() => {
    let mounted = true;
    async function init() {
      if (!tokenStore.getAccessToken()) {
        const restored = await refreshSessionSilent();
        if (!restored) {
          if (mounted) setIsLoading(false);
          return;
        }
      }
      try {
        const me = await fetchMeRequest();
        if (!mounted) return;
        setUser(me);
        await hydrateBranches(me);
      } catch {
        if (mounted) clearSessionState();
      } finally {
        if (mounted) setIsLoading(false);
      }
    }
    void init();
    return () => {
      mounted = false;
    };
  }, [clearSessionState, hydrateBranches]);

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      const me = await loginRequest(credentials);
      setUser(me);
      await hydrateBranches(me);
      showToast('Signed in to DRP IT Services ERP.', 'success');
    },
    [hydrateBranches, showToast]
  );

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      clearSessionState();
      showToast('Signed out successfully.', 'info');
    }
  }, [clearSessionState, showToast]);

  const handleSetActiveBranchId = useCallback(
    (branchId: string | null) => {
      setActiveBranchId(branchId);
      const found = branches.find((b) => b.id === branchId);
      if (found) {
        showToast(`Active branch: ${found.code} — ${found.name}`, 'info');
      }
    },
    [branches, showToast]
  );

  const refreshUser = useCallback(async () => {
    const me = await fetchMeRequest();
    setUser(me);
    await hydrateBranches(me);
  }, [hydrateBranches]);

  const hasPermission = useCallback(
    (permission: string) => {
      if (!user) return false;
      if (user.is_company_admin) return true;
      return user.permissions.includes(permission);
    },
    [user]
  );

  const hasAnyPermission = useCallback(
    (permissions?: readonly string[]) => {
      if (!user) return false;
      if (!permissions || permissions.length === 0) return true;
      if (user.is_company_admin) return true;
      return permissions.some((p) => user.permissions.includes(p));
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      branches,
      activeBranchId,
      setActiveBranchId: handleSetActiveBranchId,
      login,
      logout,
      refreshUser,
      hasPermission,
      hasAnyPermission,
    }),
    [
      user,
      isLoading,
      branches,
      activeBranchId,
      handleSetActiveBranchId,
      login,
      logout,
      refreshUser,
      hasPermission,
      hasAnyPermission,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
