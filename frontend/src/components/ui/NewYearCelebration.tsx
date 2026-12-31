'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { WEBSITE_ROUTES } from '@/routes/routes';

const DISMISS_KEY = 'drp_new_year_banner_dismissed';
const SPLASH_FINISH_DELAY_MS = 1350;
const OVERLAY_DURATION_MS = 5200;
const OVERLAY_EXIT_MS = 450;

const CONFETTI_COLORS = [
  '#fbbf24', // Festive gold
  '#f59e0b', // Amber gold
  '#fde68a', // Warm champagne
  '#e8533d', // DRP primary coral-red
  '#3b8fd4', // DRP secondary blue
  '#ffffff', // Crisp white sparkle
  '#34d399', // Emerald pop
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
  kind: 'confetti' | 'spark';
  shape: 'rect' | 'circle' | 'strip';
  life: number;
  maxLife: number;
}

const subscribeNoop = () => () => {};

function getNewYearSnapshot(): string {
  const now = new Date();
  const active = now.getMonth() === 0 && now.getDate() === 1;
  let bannerDismissed = false;
  try {
    const yearStr = String(now.getFullYear());
    bannerDismissed = window.sessionStorage.getItem(DISMISS_KEY) === yearStr;
  } catch {
    // Ignore storage errors
  }
  return `${active ? '1' : '0'}:${now.getFullYear()}:${bannerDismissed ? '1' : '0'}`;
}

export default function NewYearCelebration() {
  const snapshot = useSyncExternalStore(
    subscribeNoop,
    getNewYearSnapshot,
    () => ''
  );
  const [bannerManuallyDismissed, setBannerManuallyDismissed] = useState(false);
  const [overlayPhase, setOverlayPhase] = useState<
    'idle' | 'visible' | 'exiting' | 'done'
  >('idle');

  const mounted = snapshot !== '';
  const [activeFlag, yearStr, dismissedFlag] = snapshot
    ? snapshot.split(':')
    : ['0', '2027', '0'];
  const isNewYear = activeFlag === '1';
  const year = Number(yearStr) || 2027;
  const bannerDismissed = bannerManuallyDismissed || dismissedFlag === '1';

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const timersRef = useRef<number[]>([]);
  const hasAutoShownRef = useRef(false);

  const clearScheduledTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const ensureAnimationLoop = useCallback(() => {
    if (rafRef.current !== null) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const animate = () => {
      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const active: Particle[] = [];
      for (const p of particlesRef.current) {
        p.life += 1;
        if (p.life >= p.maxLife || p.y > canvas.height + 30) continue;

        if (p.kind === 'spark') {
          p.vy += 0.045;
          p.vx *= 0.968;
          p.vy *= 0.968;
        } else {
          p.vy += 0.095;
          p.vx *= 0.992;
          p.x += Math.sin(p.life * 0.08) * 0.4;
        }

        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;

        const fadeStart = p.maxLife * (p.kind === 'spark' ? 0.35 : 0.65);
        p.opacity =
          p.life > fadeStart
            ? Math.max(0, 1 - (p.life - fadeStart) / (p.maxLife - fadeStart))
            : 1;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;

        if (p.kind === 'spark') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'strip') {
          ctx.fillRect(-p.size * 0.85, -p.size * 0.2, p.size * 1.7, p.size * 0.4);
        } else {
          ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size * 0.7);
        }

        ctx.restore();
        active.push(p);
      }

      particlesRef.current = active;

      if (active.length > 0) {
        rafRef.current = window.requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(animate);
  }, []);

  const spawnFireworkBurst = useCallback(
    (xRatio: number, yRatio: number, sparkCount = 46) => {
      if (typeof window === 'undefined') return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }

      const cx = canvas.width * xRatio;
      const cy = canvas.height * yRatio;
      const primaryColor =
        CONFETTI_COLORS[Math.floor(Math.random() * 5)]; // Gold/brand palette

      for (let i = 0; i < sparkCount; i++) {
        const angle = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.2;
        const speed = 1.6 + Math.random() * 4.8;
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 1.6 + Math.random() * 2.4,
          color: i % 3 === 0 ? '#ffffff' : primaryColor,
          rotation: 0,
          rotationSpeed: 0,
          opacity: 1,
          kind: 'spark',
          shape: 'circle',
          life: 0,
          maxLife: 55 + Math.random() * 35,
        });
      }

      ensureAnimationLoop();
    },
    [ensureAnimationLoop]
  );

  const launchConfetti = useCallback(
    (burstCount = 75) => {
      if (typeof window === 'undefined') return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;

      const width = canvas.width;
      const origins = [
        { x: width * 0.18, y: 0 },
        { x: width * 0.5, y: 0 },
        { x: width * 0.82, y: 0 },
      ];
      const shapes: Particle['shape'][] = ['rect', 'circle', 'strip'];

      for (let i = 0; i < burstCount; i++) {
        const origin = origins[i % origins.length];
        const angle = Math.PI * (0.25 + Math.random() * 0.5);
        const speed = 2.8 + Math.random() * 6.5;
        particlesRef.current.push({
          x: origin.x + (Math.random() - 0.5) * 140,
          y: origin.y - Math.random() * 25,
          vx: Math.cos(angle) * speed * (Math.random() > 0.5 ? 1 : -1) * 0.72,
          vy: Math.sin(angle) * speed + 1.2,
          size: 5 + Math.random() * 5.5,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.2,
          opacity: 1,
          kind: 'confetti',
          shape: shapes[i % shapes.length],
          life: 0,
          maxLife: 130 + Math.random() * 80,
        });
      }

      ensureAnimationLoop();
    },
    [ensureAnimationLoop]
  );

  const playFireworksShow = useCallback(() => {
    launchConfetti(70);
    spawnFireworkBurst(0.22, 0.28, 42);
    timersRef.current.push(
      window.setTimeout(() => spawnFireworkBurst(0.78, 0.24, 46), 450),
      window.setTimeout(() => spawnFireworkBurst(0.5, 0.18, 52), 1150),
      window.setTimeout(() => spawnFireworkBurst(0.3, 0.34, 38), 2100),
      window.setTimeout(() => spawnFireworkBurst(0.72, 0.32, 42), 2850),
      window.setTimeout(() => launchConfetti(55), 3400)
    );
  }, [launchConfetti, spawnFireworkBurst]);

  const closeOverlay = useCallback(() => {
    clearScheduledTimers();
    setOverlayPhase('exiting');
    timersRef.current.push(
      window.setTimeout(() => {
        setOverlayPhase('done');
      }, OVERLAY_EXIT_MS)
    );
  }, [clearScheduledTimers]);

  const startOverlay = useCallback(() => {
    clearScheduledTimers();
    setOverlayPhase('visible');

    // Wait a tick for the canvas to be ready, then run fireworks
    timersRef.current.push(
      window.setTimeout(() => playFireworksShow(), 80),
      window.setTimeout(() => {
        closeOverlay();
      }, OVERLAY_DURATION_MS)
    );
  }, [clearScheduledTimers, playFireworksShow, closeOverlay]);

  // Auto-open overlay once on every website load right after the SplashScreen finishes
  useEffect(() => {
    if (!mounted || !isNewYear || hasAutoShownRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const showTimer = window.setTimeout(() => {
      if (hasAutoShownRef.current) return;
      hasAutoShownRef.current = true;
      startOverlay();
    }, SPLASH_FINISH_DELAY_MS);
    timersRef.current.push(showTimer);

    return () => {
      window.clearTimeout(showTimer);
    };
  }, [mounted, isNewYear, startOverlay]);

  // Allow Escape key to dismiss overlay immediately
  useEffect(() => {
    if (overlayPhase !== 'visible') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeOverlay();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [overlayPhase, closeOverlay]);

  // Clean up animation frame on unmount
  useEffect(() => {
    return () => {
      clearScheduledTimers();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [clearScheduledTimers]);

  const handleDismissBanner = () => {
    setBannerManuallyDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, String(year));
    } catch {
      // Ignore storage errors
    }
  };

  if (!mounted || !isNewYear) return null;

  const isOverlayOpen = overlayPhase === 'visible' || overlayPhase === 'exiting';
  const isExiting = overlayPhase === 'exiting';

  return (
    <>
      {/* Full-screen pointer-events-none fireworks + confetti canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[120] h-full w-full"
      />

      {/* Temporary Auto-Dismissing New Year Welcome Overlay */}
      {isOverlayOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Happy New Year ${year} greeting from DRP IT Services`}
          onClick={closeOverlay}
          className={`fixed inset-0 z-[110] flex items-center justify-center p-4 transition-all duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isExiting
              ? 'pointer-events-none bg-slate-950/0 opacity-0 backdrop-blur-none'
              : 'pointer-events-auto bg-slate-950/45 opacity-100 backdrop-blur-[2px]'
          }`}
        >
          {/* Ambient radial glow behind the card */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 45%, rgba(251, 191, 36, 0.16) 0%, rgba(59, 143, 212, 0.1) 35%, transparent 68%)',
            }}
          />

          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-lg overflow-hidden rounded-3xl border border-amber-300/35 bg-gradient-to-b from-[#0f172a] via-[#131f3a] to-[#0b1224] px-6 py-8 text-center text-white shadow-[0_24px_80px_-12px_rgba(0,0,0,0.65)] transition-all duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-10 sm:py-10 ${
              isExiting ? 'scale-95 opacity-0' : 'scale-100 opacity-100'
            }`}
          >
            {/* Subtle shimmer overlay */}
            <div
              aria-hidden="true"
              className="new-year-shimmer pointer-events-none absolute inset-0"
            />

            {/* Close button */}
            <button
              type="button"
              onClick={closeOverlay}
              aria-label="Skip New Year greeting"
              className="absolute top-4 right-4 z-10 cursor-pointer rounded-full border border-white/15 bg-white/5 p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>

            <div className="relative z-10 flex flex-col items-center">
              {/* Official DRP Logo Mark badge */}
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/95 shadow-[0_8px_24px_rgba(251,191,36,0.2)]">
                <Image
                  src="/drp-logo-mark.png"
                  alt="DRP IT Services logo"
                  width={36}
                  height={36}
                  priority
                  className="h-9 w-9 object-contain"
                />
              </div>

              {/* Eyebrow pill */}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/15 px-3.5 py-1 text-[11px] font-bold tracking-[0.2em] text-amber-300 uppercase">
                <svg
                  className="h-3.5 w-3.5 text-amber-300"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2zm7.5 13.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9.9-2.6zM4.5 3.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8L2 6l1.8-.7.7-1.8z" />
                </svg>
                Happy New Year
              </span>

              {/* Hero Year Display */}
              <div
                className="new-year-pop mt-2 bg-gradient-to-b from-[#fef3c7] via-[#fbbf24] to-[#f59e0b] bg-clip-text text-6xl font-extrabold tracking-tight text-transparent drop-shadow-[0_4px_24px_rgba(251,191,36,0.35)] sm:text-7xl"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {year}
              </div>

              {/* Greeting Copy */}
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-200 sm:text-base">
                Wishing you a year filled with innovation, growth, and remarkable
                digital success.
              </p>

              <p className="mt-2 font-mono text-[11px] tracking-[0.16em] text-amber-200/80 uppercase">
                — Team DRP IT Services —
              </p>

              {/* Action buttons */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={closeOverlay}
                  className="cursor-pointer rounded-full bg-gradient-to-r from-[#e8533d] to-[#f59e0b] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#e8533d]/25 transition hover:brightness-110 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                >
                  Explore Website
                </button>
              </div>
            </div>

            {/* Auto-dismiss countdown bar */}
            <div className="absolute right-0 bottom-0 left-0 h-1 bg-white/10">
              <div
                className="new-year-countdown h-full origin-left"
                style={{
                  background:
                    'linear-gradient(90deg, #fbbf24 0%, #e8533d 55%, #3b8fd4 100%)',
                  animationDuration: `${OVERLAY_DURATION_MS}ms`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Subtle Top Ribbon with Replay Button */}
      {!bannerDismissed && (
        <div
          role="region"
          aria-label={`Happy New Year ${year} celebration`}
          className="relative z-[60] overflow-hidden border-b border-amber-400/30 bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#172554] text-white"
        >
          <div
            aria-hidden="true"
            className="new-year-shimmer pointer-events-none absolute inset-0"
          />

          <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-10 py-2 text-center text-xs sm:flex-nowrap sm:justify-between sm:px-6 sm:text-left sm:text-sm lg:px-8">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:flex-nowrap sm:justify-start">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-amber-300 uppercase sm:text-xs">
                <span aria-hidden="true">✨</span>
                Happy New Year {year}!
              </span>

              <span className="font-medium text-slate-100">
                Wishing you a year of innovation, growth &amp; digital success.
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={startOverlay}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200 transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 sm:text-xs"
              >
                <span aria-hidden="true">🎉</span>
                <span>Celebrate</span>
              </button>

              <Link
                href={WEBSITE_ROUTES.contactUs}
                className="hidden items-center rounded-full bg-[#e8533d] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#d6432e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8533d] md:inline-flex"
              >
                Start a {year} Project
              </Link>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismissBanner}
            aria-label="Close New Year greeting"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-full p-1 text-slate-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 sm:right-3"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>
      )}
    </>
  );
}
