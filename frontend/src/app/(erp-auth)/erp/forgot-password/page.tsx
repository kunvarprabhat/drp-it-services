'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import WebsiteLogo from '@/components/layout/WebsiteLogo';
import { API_BASE_URL } from '@/lib/api/httpClient';
import { ERP_ROUTES } from '@/features/erp/navigation';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const cleaned = email.trim();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setError('Please enter a valid work email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleaned }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          data?.error?.message ||
            data?.detail ||
            'Unable to send reset link right now. Please try again.'
        );
        return;
      }
      setSent(true);
    } catch {
      setError('Network error while sending request. Please try again.');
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
            Forgot your password?
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Enter your registered work email and we will send you a secure single-use link to reset your password.
          </p>
        </div>

        {sent ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs leading-relaxed text-emerald-800">
              If an active account matches <strong>{email.trim()}</strong>, a password reset link has been sent. Please check your inbox and spam folder.
            </div>
            <Link
              href={ERP_ROUTES.login}
              className="inline-flex min-h-[42px] w-full items-center justify-center rounded-lg bg-[#263238] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="erp-forgot-email"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Work Email
              </label>
              <input
                id="erp-forgot-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@drpits.com"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#3b8fd4] focus:ring-2 focus:ring-[#3b8fd4]/15"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[42px] w-full items-center justify-center rounded-lg bg-[#2b7bba] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#236599] disabled:opacity-60"
            >
              {submitting ? 'Sending link...' : 'Send Reset Link'}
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
