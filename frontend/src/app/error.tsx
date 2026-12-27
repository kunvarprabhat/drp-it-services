'use client';

import Link from 'next/link';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-white px-4 py-20 text-center">
      <div className="max-w-md rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
          Something went wrong
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[var(--color-text)]">
          Unable to load this page
        </h1>
        <p className="mt-2 text-sm text-[var(--color-text-muted)]">
          {error.message || 'An unexpected error occurred. Please try again.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-lg bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-primary-hover)]"
          >
            Try Again
          </button>
          <Link
            href={WEBSITE_ROUTES.home}
            className="rounded-lg border border-[var(--color-border-strong)] bg-white px-5 py-2.5 text-sm font-semibold text-[var(--color-text)] hover:bg-slate-50"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
