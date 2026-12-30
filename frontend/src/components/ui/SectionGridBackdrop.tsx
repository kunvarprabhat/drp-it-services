import { useId } from 'react';

export default function SectionGridBackdrop({
  subtle = false,
}: {
  subtle?: boolean;
}) {
  const patternId = useId();
  const strokeOpacity = subtle ? '0.35' : '0.5';
  const tickOpacity = subtle ? '0.35' : '0.55';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Barely-there editorial top warmth (no neon blobs) */}
      <div
        className="absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(248, 250, 252, 0.9), transparent 75%)',
        }}
      />

      {/* Crisp Architectural Drafting Grid (hairlines + subtle intersection dots) */}
      <div
        className="absolute inset-0"
        style={{
          maskImage:
            'radial-gradient(ellipse 88% 75% at 50% 35%, #000 30%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 88% 75% at 50% 35%, #000 30%, transparent 100%)',
        }}
      >
        <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern
              id={patternId}
              width="56"
              height="56"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 56 0 L 0 0 0 56"
                fill="none"
                stroke="#e2e8f0"
                strokeOpacity={strokeOpacity}
                strokeWidth="1"
              />
              <circle
                cx="0"
                cy="0"
                r="0.9"
                fill="#94a3b8"
                fillOpacity={tickOpacity}
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </svg>
      </div>

      {/* Subtle bottom dissolve above footer */}
      <div
        className="absolute inset-x-0 bottom-0 h-32"
        style={{
          background:
            'linear-gradient(to top, rgba(255, 255, 255, 0.85), transparent)',
        }}
      />
    </div>
  );
}
