'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '../../auth/AuthContext';
import { changePasswordRequest } from '../../auth/authService';
import ErpErrorState from '../../components/ErpErrorState';
import ErpFormField from '../../components/ErpFormField';
import ErpPageHeader from '../../components/ErpPageHeader';
import ErpSection from '../../components/ErpSection';
import { ERP_ROUTES } from '../../navigation';

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2b7bba] focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/15';

export default function ErpSettingsPage() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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

  return (
    <div className="space-y-6">
      <ErpPageHeader
        title="ERP Settings"
        description="Manage your DRP IT Services ERP account security and password."
        badge={user?.email ?? 'Account'}
      />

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
            <input
              id="settings-current-pw"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>

          <ErpFormField
            id="settings-new-pw"
            label="New Password"
            required
            hint="Use at least 8 characters."
          >
            <input
              id="settings-new-pw"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={INPUT_CLASS}
            />
          </ErpFormField>

          <ErpFormField
            id="settings-confirm-pw"
            label="Confirm New Password"
            required
          >
            <input
              id="settings-confirm-pw"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={INPUT_CLASS}
            />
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
    </div>
  );
}
