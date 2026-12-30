'use client';

import { useEffect, useRef } from 'react';

interface ParticlePoint {
  lat: number;
  lon: number;
  phase: number;
}

export default function ParticleWaveSphere() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    // Build lighter grid on mobile (<768px) for consistent 60fps
    const isMobile = window.innerWidth < 768;
    const points: ParticlePoint[] = [];
    const latSteps = isMobile ? 16 : 22;
    const lonSteps = isMobile ? 32 : 44;

    for (let i = 1; i < latSteps; i++) {
      const lat = (i / latSteps) * Math.PI - Math.PI / 2;
      const ringCount = Math.max(
        8,
        Math.round(lonSteps * Math.cos(lat))
      );
      for (let j = 0; j < ringCount; j++) {
        const lon = (j / ringCount) * Math.PI * 2;
        points.push({
          lat,
          lon,
          phase: lat * 3.2 + lon * 2.1,
        });
      }
    }

    let width = 0;
    let height = 0;
    let rafId = 0;
    let rotation = 0;
    let time = 0;

    function resize() {
      if (!canvas || !ctx) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener('resize', resize);

    function drawFrame() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const baseRadius = Math.min(width, height) * 0.42;
      const fov = baseRadius * 3.4;

      const projected: {
        x: number;
        y: number;
        z: number;
        r: number;
        g: number;
        b: number;
        alpha: number;
        size: number;
      }[] = [];

      const cosTilt = Math.cos(0.32);
      const sinTilt = Math.sin(0.32);

      for (const p of points) {
        // Subtle 3D wave displacement across the sphere surface
        const wave =
          Math.sin(p.phase + time * 1.6) * 0.065 +
          Math.cos(p.lon * 3 - time * 1.1) * 0.035;
        const radius = baseRadius * (1 + wave);

        const cosLat = Math.cos(p.lat);
        const sinLat = Math.sin(p.lat);
        const lon = p.lon + rotation;

        const x0 = radius * cosLat * Math.cos(lon);
        const y0 = radius * sinLat;
        const z0 = radius * cosLat * Math.sin(lon);

        // Tilt sphere forward slightly
        const y1 = y0 * cosTilt - z0 * sinTilt;
        const z1 = y0 * sinTilt + z0 * cosTilt;

        const scale = fov / (fov + z1 + baseRadius * 0.6);
        const sx = cx + x0 * scale;
        const sy = cy + y1 * scale;

        // Depth normalization: 0 (back) -> 1 (front)
        const depth = Math.max(
          0,
          Math.min(1, (z1 + baseRadius) / (baseRadius * 2))
        );

        // Smooth cyan-blue (#06b6d4 / #3b8fd4) -> violet (#8b5cf6) gradient mix
        const mix = (Math.sin(p.lat * 2 + p.lon + time * 0.5) + 1) * 0.5;
        const r = Math.round(14 + mix * (139 - 14));
        const g = Math.round(165 + mix * (92 - 165));
        const b = Math.round(233 + mix * (246 - 233));

        projected.push({
          x: sx,
          y: sy,
          z: z1,
          r,
          g,
          b,
          alpha: 0.18 + depth * 0.78,
          size: 1.1 + depth * 2.1,
        });
      }

      // Draw back-to-front for clean 3D layering
      projected.sort((a, b) => a.z - b.z);

      for (const dot of projected) {
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${dot.r}, ${dot.g}, ${dot.b}, ${dot.alpha.toFixed(3)})`;
        ctx.fill();
      }

      if (!prefersReduced) {
        rotation += 0.0045;
        time += 0.016;
        rafId = window.requestAnimationFrame(drawFrame);
      }
    }

    drawFrame();

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="relative mx-auto flex aspect-square w-full max-w-[220px] items-center justify-center sm:max-w-[310px] lg:max-w-[390px]">
      {/* Subtle transparent ambient halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[14%] rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(59,143,212,0.16) 0%, rgba(139,92,246,0.1) 55%, transparent 75%)',
        }}
      />
      <canvas
        ref={canvasRef}
        aria-label="Interactive 3D digital engineering sphere illustration"
        role="img"
        className="relative z-10 h-full w-full"
      />
    </div>
  );
}
