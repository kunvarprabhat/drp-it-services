export default function Loading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading page content"
      className="mx-auto max-w-7xl space-y-8 px-4 py-16 sm:px-6 lg:px-8"
    >
      <div className="space-y-4">
        <div className="h-5 w-44 animate-pulse rounded-md bg-[var(--color-surface-subtle)] border border-[var(--color-border)]" />
        <div className="h-12 w-3/4 animate-pulse rounded-lg bg-[var(--color-surface-subtle)] border border-[var(--color-border)]" />
        <div className="h-6 w-1/2 animate-pulse rounded-md bg-[var(--color-surface-subtle)] border border-[var(--color-border)]" />
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-56 animate-pulse rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)]"
          />
        ))}
      </div>
    </div>
  );
}
