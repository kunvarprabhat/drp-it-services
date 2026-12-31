'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  FESTIVAL_THEMES,
  getTodayFestival,
} from '@/data/festivals2027';
import { WEBSITE_ROUTES } from '@/routes/routes';

const DISMISS_KEY_PREFIX = 'drp_festival_banner_dismissed_';
const SPLASH_FINISH_DELAY_MS = 1350;
const OVERLAY_DURATION_MS = 5200;
const OVERLAY_EXIT_MS = 450;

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

function getFestivalSnapshot(): string {
  const festival = getTodayFestival();
  if (!festival) return 'none';

  let bannerDismissed = false;
  try {
    bannerDismissed =
      window.sessionStorage.getItem(`${DISMISS_KEY_PREFIX}${festival.date}`) === '1';
  } catch {
    // Ignore storage access errors
  }
  return `${festival.date}:${bannerDismissed ? '1' : '0'}`;
}

export default function FestivalCelebration() {
  const snapshot = useSyncExternalStore(
    subscribeNoop,
    getFestivalSnapshot,
    () => ''
  );
  const [bannerManuallyDismissed, setBannerManuallyDismissed] = useState(false);
  const [overlayPhase, setOverlayPhase] = useState<
    'idle' | 'visible' | 'exiting' | 'done'
  >('idle');

  const mounted = snapshot !== '';
  const hasFestival = mounted && snapshot !== 'none';
  const [dateKey, dismissedFlag] = hasFestival ? snapshot.split(':') : ['', '0'];
  const festival = hasFestival ? getTodayFestival(new Date(`${dateKey}T12:00:00`)) : null;
  const theme = festival ? FESTIVAL_THEMES[festival.theme] : null;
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
    (colors: string[], xRatio: number, yRatio: number, sparkCount = 46) => {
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
      const primaryColor = colors[Math.floor(Math.random() * colors.length)];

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
    (colors: string[], burstCount = 70) => {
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
          color: colors[i % colors.length],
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

  const playCelebrationShow = useCallback(() => {
    if (!theme || !festival) return;
    const colors = theme.particles;

    launchConfetti(colors, festival.fireworks ? 70 : 55);

    if (festival.fireworks) {
      spawnFireworkBurst(colors, 0.22, 0.28, 42);
      timersRef.current.push(
        window.setTimeout(() => spawnFireworkBurst(colors, 0.78, 0.24, 46), 450),
        window.setTimeout(() => spawnFireworkBurst(colors, 0.5, 0.18, 52), 1150),
        window.setTimeout(() => spawnFireworkBurst(colors, 0.3, 0.34, 38), 2100),
        window.setTimeout(() => spawnFireworkBurst(colors, 0.72, 0.32, 42), 2850),
        window.setTimeout(() => launchConfetti(colors, 55), 3400)
      );
    } else {
      timersRef.current.push(
        window.setTimeout(() => launchConfetti(colors, 40), 1600)
      );
    }
  }, [theme, festival, launchConfetti, spawnFireworkBurst]);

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

    timersRef.current.push(
      window.setTimeout(() => playCelebrationShow(), 80),
      window.setTimeout(() => {
        closeOverlay();
      }, OVERLAY_DURATION_MS)
    );
  }, [clearScheduledTimers, playCelebrationShow, closeOverlay]);

  // Auto-open overlay once on every website open/refresh right after SplashScreen finishes
  useEffect(() => {
    if (!mounted || !festival || hasAutoShownRef.current) return;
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
  }, [mounted, festival, startOverlay]);

  // Allow Escape key to dismiss overlay immediately
  useEffect(() => {
    if (overlayPhase !== 'visible') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeOverlay();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [overlayPhase, closeOverlay]);

  // Clean up timers and animation frame on unmount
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
    if (!festival) return;
    try {
      window.sessionStorage.setItem(`${DISMISS_KEY_PREFIX}${festival.date}`, '1');
    } catch {
      // Ignore storage errors
    }
  };

  if (!mounted || !festival || !theme) return null;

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

      {/* Temporary Auto-Dismissing Festival Welcome Overlay */}
      {isOverlayOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${festival.badgeLabel} greeting from DRP IT Services`}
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
            style={{ background: theme.glow }}
          />

          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-lg overflow-hidden rounded-3xl border ${theme.cardBorder} bg-gradient-to-b ${theme.cardGradient} px-6 py-8 text-center text-white shadow-[0_24px_80px_-12px_rgba(0,0,0,0.65)] transition-all duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-10 sm:py-10 ${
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
              aria-label="Skip festival greeting"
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
              <div
                className={`mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/95 ${theme.logoShadow}`}
              >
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
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[11px] font-bold tracking-[0.2em] uppercase ${theme.badgeClasses}`}
              >
                <span aria-hidden="true">{festival.emoji}</span>
                {festival.eyebrow}
              </span>

              {/* Hero Festival Title */}
              <div
                className={`new-year-pop mt-3 bg-gradient-to-b ${theme.titleGradient} bg-clip-text text-4xl font-extrabold tracking-tight text-transparent drop-shadow-[0_4px_24px_rgba(251,191,36,0.28)] sm:text-6xl`}
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {festival.title}
              </div>

              {/* Greeting Copy */}
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-200 sm:text-base">
                {festival.message}
              </p>

              <p
                className={`mt-2 font-mono text-[11px] tracking-[0.16em] uppercase ${theme.signatureColor}`}
              >
                — Team DRP IT Services —
              </p>

              {/* Action button */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={closeOverlay}
                  className={`cursor-pointer rounded-full bg-gradient-to-r ${theme.buttonGradient} px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:brightness-110 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300`}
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
                  background: theme.progressGradient,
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
          aria-label={`${festival.badgeLabel} celebration`}
          className={`relative z-[60] overflow-hidden border-b ${theme.ribbonBorder} bg-gradient-to-r ${theme.ribbonGradient} text-white`}
        >
          <div
            aria-hidden="true"
            className="new-year-shimmer pointer-events-none absolute inset-0"
          />

          <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-10 py-2 text-center text-xs sm:flex-nowrap sm:justify-between sm:px-6 sm:text-left sm:text-sm lg:px-8">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:flex-nowrap sm:justify-start">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide uppercase sm:text-xs ${theme.badgeClasses}`}
              >
                <span aria-hidden="true">{festival.emoji}</span>
                {festival.badgeLabel}
              </span>

              <span className="font-medium text-slate-100">
                {festival.bannerText}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={startOverlay}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200 transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 sm:text-xs"
              >
                <span aria-hidden="true">{festival.emoji}</span>
                <span>Celebrate</span>
              </button>

              <Link
                href={WEBSITE_ROUTES.contactUs}
                className="hidden items-center rounded-full bg-[#e8533d] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#d6432e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8533d] md:inline-flex"
              >
                Contact Us
              </Link>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismissBanner}
            aria-label="Close festival greeting"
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
