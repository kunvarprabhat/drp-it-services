export default function HeroBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Subtle Brand Ambient Glows (tokens.css colors at low opacity for WCAG AA+ contrast) */}
      <div
        className="absolute -top-24 left-[8%] h-72 w-72 rounded-full blur-3xl sm:h-96 sm:w-96"
        style={{ backgroundColor: 'color-mix(in srgb, var(--color-primary) 7%, transparent)' }}
      />
      <div
        className="absolute top-12 right-[6%] h-72 w-72 rounded-full blur-3xl sm:h-96 sm:w-96"
        style={{ backgroundColor: 'color-mix(in srgb, var(--color-secondary) 8%, transparent)' }}
      />

      {/* Architectural SVG Grid + Dot Matrix with Radial Edge Fade */}
      <div
        className="absolute inset-0"
        style={{
          maskImage:
            'radial-gradient(ellipse 80% 70% at 50% 38%, #000 35%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 80% 70% at 50% 38%, #000 35%, transparent 100%)',
        }}
      >
        <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern
              id="drp-arch-grid"
              width="48"
              height="48"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 48 0 L 0 0 0 48"
                fill="none"
                stroke="#cbd5e1"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <circle cx="0" cy="0" r="1.25" fill="#94a3b8" fillOpacity="0.55" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#drp-arch-grid)" />
        </svg>

        {/* Ultra-thin Animated Grid Light Beams */}
        <div
          className="hero-beam-x absolute left-0 top-[24%] h-px w-44"
          style={{
            background:
              'linear-gradient(90deg, transparent, var(--color-primary), transparent)',
          }}
        />
        <div
          className="hero-beam-x absolute left-0 top-[68%] h-px w-56"
          style={{
            animationDelay: '3.2s',
            background:
              'linear-gradient(90deg, transparent, var(--color-secondary), transparent)',
          }}
        />
        <div
          className="hero-beam-y absolute left-[32%] top-0 h-40 w-px"
          style={{
            animationDelay: '1.5s',
            background:
              'linear-gradient(180deg, transparent, var(--color-secondary), transparent)',
          }}
        />
      </div>
    </div>
  );
}
