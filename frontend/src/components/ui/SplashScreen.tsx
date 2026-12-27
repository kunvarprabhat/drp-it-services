'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';

const SPLASH_SESSION_KEY = 'drp_splash_shown';
const SHOW_DURATION_MS = 1050;
const EXIT_DURATION_MS = 420;

export default function SplashScreen() {
  const [phase, setPhase] = useState<'visible' | 'exiting' | 'hidden'>('hidden');

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SPLASH_SESSION_KEY)) {
        return;
      }
      sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // Proceed even if storage is unavailable
    }

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (prefersReduced) {
      return;
    }

    // Activate on next frame to keep initial hydration clean
    const startTimer = window.setTimeout(() => {
      setPhase('visible');
    }, 0);

    const exitTimer = window.setTimeout(() => {
      setPhase('exiting');
    }, SHOW_DURATION_MS);

    const hideTimer = window.setTimeout(() => {
      setPhase('hidden');
    }, SHOW_DURATION_MS + EXIT_DURATION_MS);

    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (phase === 'hidden') return null;

  const isExiting = phase === 'exiting';

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white transition-all duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isExiting
          ? 'pointer-events-none scale-[1.02] opacity-0'
          : 'pointer-events-auto scale-100 opacity-100'
      }`}
    >
      {/* Subtle architectural background glow (logo colors only) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(59, 143, 212, 0.08) 0%, rgba(232, 83, 61, 0.05) 36%, transparent 70%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        {/* Animated Logo Mark Container */}
        <div className="relative flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
          <span
            className="splash-ring absolute inset-0 rounded-full border-2 border-[#3b8fd4]/25"
            aria-hidden="true"
          />
          <span
            className="splash-ring-delay absolute inset-2 rounded-full border border-[#e8533d]/30"
            aria-hidden="true"
          />
          <div className="splash-logo-pop relative flex h-20 w-20 items-center justify-center rounded-2xl border border-slate-200/80 bg-white shadow-[0_12px_32px_-8px_rgba(38,50,56,0.14)] sm:h-22 sm:w-22">
            <Image
              src="/drp-logo-mark.png"
              alt="DRP IT Services logo"
              width={56}
              height={56}
              priority
              className="h-12 w-12 object-contain sm:h-14 sm:w-14"
            />
          </div>
        </div>

        {/* Brand Wordmark */}
        <div className="splash-text-up mt-6">
          <div
            className="text-2xl font-extrabold tracking-tight text-[#263238] sm:text-3xl"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            DRP <span className="text-[#e8533d]">IT Services</span>
          </div>
          <p className="mt-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
            Engineering Digital Growth
          </p>
        </div>

        {/* Sleek Hairline Progress Bar */}
        <div className="mt-7 h-[3px] w-44 overflow-hidden rounded-full bg-slate-100 sm:w-52">
          <div
            className="splash-progress-bar h-full origin-left rounded-full"
            style={{
              background:
                'linear-gradient(90deg, #e8533d 0%, #3b8fd4 100%)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
