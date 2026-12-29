'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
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

function SetupAccountForm() {
  const searchParams = useSearchParams();
  const token = (searchParams.get('token') ?? '').trim();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const strength = useMemo(() => getStrength(password), [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (!token) {
      setError('Invalid or missing account setup token.');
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
      const res = await fetch(`${API_BASE_URL}/auth/setup-account`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, new_password: password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          data?.error?.message || data?.detail || 'Unable to activate your account.';
        setError(msg);
        return;
      }
      setDone(true);
    } catch {
      setError('Network error while activating account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2b7bba]">
            DRP IT Services ERP
          </p>
          <h1 className="mt-1.5 text-xl font-bold text-slate-900">
            Activate Your Account
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Set your own password to complete employee onboarding.
          </p>
        </div>

        {done ? (
          <div className="space-y-4 text-center">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
              Your ERP account is now active. You can sign in using your work email and new password.
            </div>
            <Link
              href={ERP_ROUTES.login}
              className="inline-flex w-full items-center justify-center rounded-lg bg-[#2b7bba] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#236599]"
            >
              Go to ERP Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {!token && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                Setup token is missing. Please open the exact link sent to your email.
              </div>
            )}
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="setup-new-pw" className="block text-xs font-semibold text-slate-700">
                New Password
              </label>
              <div className="relative">
                <input
                  id="setup-new-pw"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 pr-14 text-xs text-slate-900 focus:border-[#2b7bba] focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 px-3 text-[11px] font-medium text-slate-500 hover:text-slate-800"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1 pt-1">
                {[1, 2, 3, 4].map((step) => (
                  <div
                    key={step}
                    className={`h-1.5 rounded-full ${
                      strength.score >= step ? strength.color : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>
              <p className="text-[11px] text-slate-500">Strength: {strength.label}</p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="setup-confirm-pw" className="block text-xs font-semibold text-slate-700">
                Confirm Password
              </label>
              <input
                id="setup-confirm-pw"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-[#2b7bba] focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/15"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !token}
              className="w-full rounded-lg bg-[#2b7bba] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#236599] disabled:opacity-50"
            >
              {submitting ? 'Activating Account...' : 'Set Password & Activate'}
            </button>

            <p className="text-center text-xs text-slate-500">
              Already activated?{' '}
              <Link href={ERP_ROUTES.login} className="font-semibold text-[#2b7bba] hover:underline">
                Sign in
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

export default function SetupAccountPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-xs text-slate-500">
          Loading account setup...
        </div>
      }
    >
      <SetupAccountForm />
    </Suspense>
  );
}
