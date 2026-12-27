import type { ReactNode } from 'react';

export default function SpotlightCard({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`hover-lift rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs ${className}`}
    >
      {children}
    </div>
  );
}
