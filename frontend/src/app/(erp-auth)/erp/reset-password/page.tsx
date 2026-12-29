'use client';

import { Suspense, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import WebsiteLogo from '@/components/layout/WebsiteLogo';
import { API_BASE_URL } from '@/lib/api/httpClient';
import { ERP_ROUTES } from '@/features/erp/navigation';

function getStrength(password: string): { score: number; label: string; color: string } {
  if (!password) return { score: 0, label: 'Enter a password', color: 'bg-slate-200' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-rose-500' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-sky-500' };
  return { score: 4, label: 'Strong', color: 'bg-emerald-500' };
}

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = (searchParams.get('token') ?? '').trim();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const strength = useMemo(() => getStrength(password), [password]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (!token) {
      setError('Invalid or missing password reset token.');
      return;
    }
    if (password.length < 8 || password.length > 128) {
      setError('Password must be between 8 and 128 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, new_password: password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          data?.error?.message || data?.detail || 'Unable to reset your password.'
        );
        return;
      }
      setDone(true);
    } catch {
      setError('Network error while resetting password. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between border-b border-slate-100 pb-5">
          <WebsiteLogo />
          <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-700">
            Internal ERP
          </span>
        </div>

        <div className="mt-6">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Reset your password
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Choose a strong new password for your DRP IT Services ERP account.
          </p>
        </div>

        {done ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
              Your password has been reset successfully. You can now sign in with your new password.
            </div>
            <Link
              href={ERP_ROUTES.login}
              className="inline-flex min-h-[42px] w-full items-center justify-center rounded-lg bg-[#2b7bba] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#236599]"
            >
              Go to ERP Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {!token && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                Reset token is missing. Please open the exact link sent to your email or{' '}
                <Link href={ERP_ROUTES.forgotPassword} className="font-semibold underline">
                  request a new one
                </Link>
                .
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              >
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="reset-new-pw"
                className="block text-xs font-semibold text-slate-700"
              >
                New Password
              </label>
              <div className="relative">
                <input
                  id="reset-new-pw"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3.5 pr-16 text-sm text-slate-900 outline-none transition focus:border-[#3b8fd4] focus:ring-2 focus:ring-[#3b8fd4]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <div className="flex flex-1 gap-1">
                  {[1, 2, 3, 4].map((level) => (
                    <span
                      key={level}
                      className={`h-1.5 flex-1 rounded-full ${
                        strength.score >= level ? strength.color : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-medium text-slate-500">{strength.label}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reset-confirm-pw"
                className="block text-xs font-semibold text-slate-700"
              >
                Confirm New Password
              </label>
              <input
                id="reset-confirm-pw"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#3b8fd4] focus:ring-2 focus:ring-[#3b8fd4]/15"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !token}
              className="inline-flex min-h-[42px] w-full items-center justify-center rounded-lg bg-[#2b7bba] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#236599] disabled:opacity-60"
            >
              {submitting ? 'Resetting password...' : 'Reset Password'}
            </button>

            <div className="pt-1 text-center">
              <Link
                href={ERP_ROUTES.login}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 hover:underline"
              >
                ← Back to Sign In
              </Link>
            </div>
          </form>
        )}

        <p className="mt-6 border-t border-slate-100 pt-4 text-center text-[11px] text-slate-500">
          DRP IT Services • Single-Company Multi-Branch ERP
        </p>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-xs text-slate-500">
          Loading...
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
