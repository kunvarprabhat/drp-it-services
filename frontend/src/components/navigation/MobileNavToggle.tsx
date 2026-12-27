'use client';

export interface MobileNavToggleProps {
  open: boolean;
  onToggle: () => void;
  controlsId?: string;
}

export default function MobileNavToggle({
  open,
  onToggle,
  controlsId = 'mobile-menu',
}: MobileNavToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={controlsId}
      aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
      className="focus-ring relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink)] shadow-[var(--shadow-xs)] transition-all duration-200 hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-subtle)] active:scale-95 lg:hidden"
    >
      <span className="relative flex h-4 w-5 flex-col items-center justify-center" aria-hidden="true">
        <span
          className={`absolute h-[2px] w-5 rounded-full bg-current transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open ? 'translate-y-0 rotate-45' : '-translate-y-[6px] rotate-0'
          }`}
        />
        <span
          className={`absolute h-[2px] w-5 rounded-full bg-current transition-all duration-200 ease-out ${
            open ? 'scale-x-0 opacity-0' : 'scale-x-100 opacity-100'
          }`}
        />
        <span
          className={`absolute h-[2px] w-5 rounded-full bg-current transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open ? 'translate-y-0 -rotate-45' : 'translate-y-[6px] rotate-0'
          }`}
        />
      </span>
    </button>
  );
}
