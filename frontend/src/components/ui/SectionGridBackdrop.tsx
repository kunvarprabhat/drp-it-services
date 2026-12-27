export default function SectionGridBackdrop({
  subtle = false,
}: {
  subtle?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <div
        className="absolute inset-0"
        style={{
          maskImage:
            'radial-gradient(ellipse 75% 65% at 50% 50%, #000 30%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 75% 65% at 50% 50%, #000 30%, transparent 100%)',
        }}
      >
        <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern
              id={subtle ? 'drp-section-dots-subtle' : 'drp-section-dots'}
              width="32"
              height="32"
              patternUnits="userSpaceOnUse"
            >
              <circle
                cx="1"
                cy="1"
                r="1"
                fill="#94a3b8"
                fillOpacity={subtle ? '0.28' : '0.35'}
              />
            </pattern>
          </defs>
          <rect
            width="100%"
            height="100%"
            fill={`url(#${subtle ? 'drp-section-dots-subtle' : 'drp-section-dots'})`}
          />
        </svg>
      </div>
    </div>
  );
}
