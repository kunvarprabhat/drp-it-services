export interface ErpLoadingStateProps {
  rows?: number;
  label?: string;
}

export default function ErpLoadingState({
  rows = 4,
  label = 'Loading...',
}: ErpLoadingStateProps) {
  return (
    <div aria-busy="true" aria-label={label} className="space-y-3">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="h-10 w-full animate-pulse rounded-lg border border-slate-100 bg-slate-100"
        />
      ))}
    </div>
  );
}
