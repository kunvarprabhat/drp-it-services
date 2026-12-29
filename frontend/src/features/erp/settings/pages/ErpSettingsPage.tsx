'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/ToastProvider';
import { API_BASE_URL } from '@/lib/api/httpClient';
import { useAuth } from '../../auth/AuthContext';
import { changePasswordRequest } from '../../auth/authService';
import ErpErrorState from '../../components/ErpErrorState';
import ErpFileUpload from '../../components/ErpFileUpload';
import ErpFormField from '../../components/ErpFormField';
import ErpPageHeader from '../../components/ErpPageHeader';
import ErpSection from '../../components/ErpSection';
import ErpUserAvatar from '../../components/ErpUserAvatar';
import { emailApi, type EmailDashboardMetrics } from '../../emails/api/emailApi';
import { employeeService } from '../../employees/api/employeeService';
import { ERP_ROUTES } from '../../navigation';

type SettingsTab = 'profile' | 'security' | 'system' | 'admin';

interface HealthStatus {
  status: string;
  service: string;
  version: string;
  environment: string;
  databaseConfigured: boolean;
  timestamp: string;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-10 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2b7bba] focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/15';

function computePasswordStrength(password: string): {
  score: number;
  label: string;
  barClass: string;
  textClass: string;
} {
  if (!password) {
    return { score: 0, label: 'Enter a password', barClass: 'bg-slate-200', textClass: 'text-slate-400' };
  }
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) {
    return { score: 1, label: 'Weak', barClass: 'bg-rose-500', textClass: 'text-rose-600' };
  }
  if (score === 2) {
    return { score: 2, label: 'Fair', barClass: 'bg-amber-500', textClass: 'text-amber-600' };
  }
  if (score === 3 || score === 4) {
    return { score: 3, label: 'Good', barClass: 'bg-sky-500', textClass: 'text-sky-700' };
  }
  return { score: 4, label: 'Strong', barClass: 'bg-emerald-500', textClass: 'text-emerald-700' };
}

function EyeToggleButton({
  visible,
  onToggle,
  label,
}: {
  visible: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700"
    >
      {visible ? (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18M10.58 10.58a2 2 0 102.83 2.83" />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.88 5.09A9.77 9.77 0 0112 5c5 0 9.27 3.11 11 7a11.77 11.77 0 01-4.29 4.94M6.61 6.61A11.74 11.74 0 001 12c1.73 3.89 6 7 11 7 1.38 0 2.7-.24 3.9-.68"
          />
        </svg>
      ) : (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"
          />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
    </button>
  );
}

export default function ErpSettingsPage() {
  const { user, branches, logout, refreshUser, hasAnyPermission } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();

  const [tab, setTab] = useState<SettingsTab>('profile');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoVersion, setPhotoVersion] = useState(0);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // System status state
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [emailMetrics, setEmailMetrics] = useState<EmailDashboardMetrics | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const canViewEmailStatus = Boolean(
    user?.is_company_admin || hasAnyPermission(['emails:read', 'emails:manage'])
  );

  const strength = useMemo(() => computePasswordStrength(newPassword), [newPassword]);

  const adminLinks = useMemo(() => {
    const items = [
      {
        title: 'Organization & Company Profile',
        description: 'Company details, branches, departments, and designations.',
        href: ERP_ROUTES.organization,
        visible: Boolean(
          user?.is_company_admin ||
            hasAnyPermission(['company:read', 'branches:read', 'departments:read', 'designations:read'])
        ),
      },
      {
        title: 'Users Management',
        description: 'Manage ERP user accounts, role assignments, and branch access.',
        href: ERP_ROUTES.users,
        visible: Boolean(user?.is_company_admin || hasAnyPermission(['users:read', 'users:manage'])),
      },
      {
        title: 'Roles & Permissions',
        description: 'Review system roles and fine-grained RBAC permissions.',
        href: ERP_ROUTES.roles,
        visible: Boolean(user?.is_company_admin || hasAnyPermission(['roles:read', 'roles:manage'])),
      },
      {
        title: 'Audit Logs',
        description: 'Inspect tracked ERP mutations, user actions, and branch activity.',
        href: ERP_ROUTES.auditLogs,
        visible: Boolean(user?.is_company_admin || hasAnyPermission(['audit:read'])),
      },
      {
        title: 'Email Providers & SMTP',
        description: 'Configure Gmail SMTP or generic SMTP credentials securely.',
        href: ERP_ROUTES.emailProviders,
        visible: canViewEmailStatus,
      },
      {
        title: 'Email Templates & Brand Settings',
        description: 'Design templates, seed default templates, and configure brand settings.',
        href: ERP_ROUTES.emailTemplates,
        visible: canViewEmailStatus,
      },
    ];
    return items.filter((item) => item.visible);
  }, [canViewEmailStatus, hasAnyPermission, user?.is_company_admin]);

  const assignedBranches = useMemo(() => {
    if (!user) return [];
    if (user.is_company_admin || user.is_company_wide) return branches;
    const allowed = new Set(user.branch_ids);
    return branches.filter((b) => allowed.has(b.id));
  }, [branches, user]);

  const loadSystemStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError(null);
    try {
      const healthRes = await fetch(`${API_BASE_URL}/health`, { cache: 'no-store' });
      if (!healthRes.ok) {
        throw new Error(`Health check returned HTTP ${healthRes.status}`);
      }
      const healthJson = (await healthRes.json()) as HealthStatus;
      setHealth(healthJson);

      if (canViewEmailStatus) {
        try {
          const metrics = await emailApi.getDashboard();
          setEmailMetrics(metrics);
        } catch {
          setEmailMetrics(null);
        }
      }
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Unable to fetch system status.');
    } finally {
      setStatusLoading(false);
    }
  }, [canViewEmailStatus]);

  const handleTabChange = (nextTab: SettingsTab) => {
    setTab(nextTab);
    if (nextTab === 'system' && !health && !statusLoading) {
      void loadSystemStatus();
    }
  };

  const handleCopyUserId = async () => {
    if (!user?.user_id) return;
    try {
      await navigator.clipboard.writeText(user.user_id);
      showToast('User ID copied.', 'success');
    } catch {
      showToast('Unable to copy User ID.', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSuccess(null);

    if (!currentPassword) {
      setError('Current password is required.');
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      setError('New password must be between 8 and 128 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('New password must be different from your current password.');
      return;
    }

    setSubmitting(true);
    try {
      await changePasswordRequest({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Password changed successfully. Please sign in again.');
      showToast('Password changed. Please sign in again.', 'success');
      await logout();
      router.replace(ERP_ROUTES.login);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to change password.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const tabs: { id: SettingsTab; label: string; hidden?: boolean }[] = [
    { id: 'profile', label: 'My Profile' },
    { id: 'security', label: 'Security' },
    { id: 'system', label: 'System Status' },
    { id: 'admin', label: 'Admin Controls', hidden: adminLinks.length === 0 },
  ];

  return (
    <div className="space-y-6">
      <ErpPageHeader
        title="ERP Settings"
        description="Manage your profile, account security, live system status, and admin shortcuts."
        badge={user?.email ?? 'Account'}
      />

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {tabs
          .filter((item) => !item.hidden)
          .map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTabChange(item.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                tab === item.id
                  ? 'bg-[#2b7bba] text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
      </div>

      {tab === 'profile' && (
        <div className="space-y-6">
          <ErpSection
            title="Profile Photo"
            description="This photo appears in your ERP top header and profile menu. Allowed: JPG, PNG, or WEBP (max 5 MB)."
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <ErpUserAvatar
                photoUrl={
                  user?.profile_photo_url
                    ? `${user.profile_photo_url}?v=${photoVersion}`
                    : null
                }
                name={user?.full_name}
                email={user?.email}
                size="lg"
              />
              <div className="flex-1 space-y-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {user?.full_name || user?.email || 'ERP User'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {user?.employee_id
                      ? 'Stored privately in Supabase Storage (never in Git).'
                      : 'Link this login account to an Employee record to upload a profile photo.'}
                  </p>
                </div>
                {photoError && <ErpErrorState message={photoError} />}
                {user?.employee_id && (
                  <div className="flex flex-wrap items-center gap-2">
                    <ErpFileUpload
                      acceptPreset="image"
                      compact
                      uploading={photoBusy}
                      buttonLabel={user.profile_photo_url ? 'Change Photo' : 'Upload Photo'}
                      onError={(msg) => setPhotoError(msg)}
                      onFileSelect={(file) => {
                        if (!user.employee_id) return;
                        setPhotoBusy(true);
                        setPhotoError(null);
                        void employeeService
                          .uploadEmployeePhoto(user.employee_id, file)
                          .then(async () => {
                            await refreshUser();
                            setPhotoVersion((v) => v + 1);
                            showToast('Profile photo updated.', 'success');
                          })
                          .catch((err) => {
                            setPhotoError(
                              err instanceof Error
                                ? err.message
                                : 'Failed to upload profile photo.'
                            );
                          })
                          .finally(() => setPhotoBusy(false));
                      }}
                    />
                    {user.profile_photo_url && (
                      <button
                        type="button"
                        disabled={photoBusy}
                        onClick={() => {
                          if (!user.employee_id) return;
                          setPhotoBusy(true);
                          setPhotoError(null);
                          void employeeService
                            .deleteEmployeePhoto(user.employee_id)
                            .then(async () => {
                              await refreshUser();
                              setPhotoVersion((v) => v + 1);
                              showToast('Profile photo removed.', 'success');
                            })
                            .catch((err) => {
                              setPhotoError(
                                err instanceof Error
                                  ? err.message
                                  : 'Failed to remove profile photo.'
                              );
                            })
                            .finally(() => setPhotoBusy(false));
                        }}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                      >
                        Remove Photo
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </ErpSection>

          <div className="grid gap-6 lg:grid-cols-2">
          <ErpSection
            title="Account Details"
            description="Verified account information loaded from your active ERP session."
          >
            <dl className="divide-y divide-slate-100 text-xs">
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="font-medium text-slate-500">Email</dt>
                <dd className="font-semibold text-slate-900">{user?.email ?? '—'}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="font-medium text-slate-500">User ID</dt>
                <dd className="flex items-center gap-2 font-mono text-[11px] text-slate-700">
                  <span className="truncate">{user?.user_id ?? '—'}</span>
                  {user?.user_id && (
                    <button
                      type="button"
                      onClick={() => void handleCopyUserId()}
                      className="rounded border border-slate-200 px-2 py-0.5 font-sans text-[10px] font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Copy
                    </button>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="font-medium text-slate-500">Access Scope</dt>
                <dd>
                  <span className="rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
                    {user?.is_company_admin
                      ? 'Company Admin'
                      : user?.is_company_wide
                        ? 'Company-Wide'
                        : 'Branch-Scoped'}
                  </span>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="font-medium text-slate-500">Assigned Roles</dt>
                <dd className="flex flex-wrap justify-end gap-1.5">
                  {user?.roles?.length ? (
                    user.roles.map((role) => (
                      <span
                        key={role}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {role}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-400">None</span>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="font-medium text-slate-500">Permissions</dt>
                <dd className="font-semibold text-slate-900">
                  {user?.is_company_admin
                    ? 'Full Administrative Access'
                    : `${user?.permissions.length ?? 0} assigned`}
                </dd>
              </div>
            </dl>
          </ErpSection>

          <ErpSection
            title="Branch Access"
            description="Branches your account is authorized to access in this ERP."
          >
            {assignedBranches.length === 0 ? (
              <p className="text-xs text-slate-500">No branches assigned to this account.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {assignedBranches.map((branch) => {
                  const isDefault = branch.id === user?.default_branch_id;
                  return (
                    <li
                      key={branch.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">{branch.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">{branch.code}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {isDefault && (
                          <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            DEFAULT
                          </span>
                        )}
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                          Authorized
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="mt-5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.replace(ERP_ROUTES.login);
                }}
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
              >
                Sign Out of This Session
              </button>
            </div>
          </ErpSection>
          </div>
        </div>
      )}

      {tab === 'security' && (
        <ErpSection
          title="Change Password"
          description="Changing your password revokes active refresh sessions and requires signing in again."
        >
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="max-w-lg space-y-4"
          >
            {error && <ErpErrorState title="Password update failed" message={error} />}
            {success && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
                {success}
              </div>
            )}

            <ErpFormField id="settings-current-pw" label="Current Password" required>
              <div className="relative">
                <input
                  id="settings-current-pw"
                  type={showCurrentPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className={INPUT_CLASS}
                />
                <EyeToggleButton
                  visible={showCurrentPw}
                  onToggle={() => setShowCurrentPw((v) => !v)}
                  label={showCurrentPw ? 'Hide current password' : 'Show current password'}
                />
              </div>
            </ErpFormField>

            <ErpFormField
              id="settings-new-pw"
              label="New Password"
              required
              hint="Use 8+ characters with mixed case, numbers, and symbols."
            >
              <div className="space-y-2">
                <div className="relative">
                  <input
                    id="settings-new-pw"
                    type={showNewPw ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={INPUT_CLASS}
                  />
                  <EyeToggleButton
                    visible={showNewPw}
                    onToggle={() => setShowNewPw((v) => !v)}
                    label={showNewPw ? 'Hide new password' : 'Show new password'}
                  />
                </div>
                <div className="space-y-1">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-1.5 rounded-full ${
                          strength.score >= step ? strength.barClass : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className={`text-[11px] font-medium ${strength.textClass}`}>
                    Strength: {strength.label}
                  </p>
                </div>
              </div>
            </ErpFormField>

            <ErpFormField
              id="settings-confirm-pw"
              label="Confirm New Password"
              required
            >
              <div className="relative">
                <input
                  id="settings-confirm-pw"
                  type={showConfirmPw ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={INPUT_CLASS}
                />
                <EyeToggleButton
                  visible={showConfirmPw}
                  onToggle={() => setShowConfirmPw((v) => !v)}
                  label={showConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
                />
              </div>
            </ErpFormField>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#2b7bba] px-4 py-2 text-xs font-semibold text-white hover:bg-[#236599] disabled:opacity-50"
              >
                {submitting ? 'Updating Password...' : 'Update Password'}
              </button>
            </div>
          </form>
        </ErpSection>
      )}

      {tab === 'system' && (
        <div className="space-y-6">
          <ErpSection
            title="Live System Health"
            description="Real-time status reported by the FastAPI backend. No secrets or credentials are displayed."
          >
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={() => void loadSystemStatus()}
                disabled={statusLoading}
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                {statusLoading ? 'Refreshing...' : 'Refresh Status'}
              </button>
            </div>

            {statusError && (
              <ErpErrorState
                title="Status check failed"
                message={statusError}
                onRetry={() => void loadSystemStatus()}
              />
            )}

            {health && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">API Status</p>
                  <p className="mt-1 text-sm font-bold uppercase text-emerald-700">
                    {health.status}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Environment</p>
                  <p className="mt-1 text-sm font-bold capitalize text-slate-900">
                    {health.environment}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">API Version</p>
                  <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                    v{health.version}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Database Configured</p>
                  <p
                    className={`mt-1 text-sm font-bold ${
                      health.databaseConfigured ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {health.databaseConfigured ? 'Connected' : 'Missing'}
                  </p>
                </div>
              </div>
            )}
          </ErpSection>

          {canViewEmailStatus && emailMetrics && (
            <ErpSection
              title="Email Subsystem Overview"
              description="Live metrics from the Dynamic Email Management module."
            >
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Active Provider</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {emailMetrics.active_provider ?? 'None configured'}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Email Templates</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {emailMetrics.total_templates} total ({emailMetrics.published_templates} published)
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Queued / Sent</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {emailMetrics.queued_emails} / {emailMetrics.sent_emails}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Failed / Suppressed</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {emailMetrics.failed_emails} / {emailMetrics.suppressed_emails}
                  </p>
                </div>
              </div>
            </ErpSection>
          )}
        </div>
      )}

      {tab === 'admin' && (
        <ErpSection
          title="Admin Configuration Modules"
          description="Quick access to organization, RBAC, audit logs, and email configuration."
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {adminLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-colors hover:border-[#2b7bba]/50 hover:bg-sky-50/30"
              >
                <p className="text-sm font-semibold text-slate-900 group-hover:text-[#2b7bba]">
                  {item.title}
                </p>
                <p className="mt-1 text-xs text-slate-500">{item.description}</p>
              </Link>
            ))}
          </div>
        </ErpSection>
      )}
    </div>
  );
}
