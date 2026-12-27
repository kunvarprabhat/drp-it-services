import type { ArchitectureNode } from '@/types/website';

export default function ArchitectureDiagram({
  nodes,
  title,
}: {
  nodes: ArchitectureNode[];
  title: string;
}) {
  return (
    <div className="min-w-0 max-w-full overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-ink)]">
          Architecture Flow
        </span>
        <span className="text-[10px] font-medium text-[var(--color-text-muted)]">
          Client → API → DB → Sync
        </span>
      </div>

      <svg
        viewBox="0 0 420 68"
        className="h-auto w-full max-w-full"
        role="img"
        aria-label={`Architecture flow diagram for ${title}`}
      >
        <defs>
          <marker
            id="drp-flow-arrow"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--color-secondary)" />
          </marker>
        </defs>

        {nodes.map((node, idx) => {
          const x = 4 + idx * 107;
          const isLast = idx === nodes.length - 1;
          const accentColor =
            idx === 0
              ? 'var(--color-secondary)'
              : idx === 1
                ? 'var(--color-primary)'
                : idx === 2
                  ? 'var(--color-ink)'
                  : '#059669';

          return (
            <g key={node.stage}>
              <rect
                x={x}
                y={10}
                width={90}
                height={48}
                rx={8}
                fill="#ffffff"
                stroke="#cbd5e1"
                strokeWidth="1"
              />
              <rect x={x} y={10} width={90} height={4} rx={2} fill={accentColor} />
              <text
                x={x + 45}
                y={28}
                textAnchor="middle"
                fontSize="8"
                fontWeight="700"
                fill="#64748b"
              >
                {node.stage.toUpperCase()}
              </text>
              <text
                x={x + 45}
                y={44}
                textAnchor="middle"
                fontSize="7.2"
                fontWeight="600"
                fill="#0f172a"
              >
                {node.label.length > 16 ? `${node.label.slice(0, 15)}…` : node.label}
              </text>

              {!isLast && (
                <line
                  x1={x + 90}
                  y1={34}
                  x2={x + 104}
                  y2={34}
                  stroke="var(--color-secondary)"
                  strokeWidth="1.5"
                  strokeDasharray="3 2"
                  markerEnd="url(#drp-flow-arrow)"
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
