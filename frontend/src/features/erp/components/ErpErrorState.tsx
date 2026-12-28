'use client';

export interface ErpErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export default function ErpErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
}: ErpErrorStateProps) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-xs text-rose-800"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold text-rose-900">{title}</p>
          <p className="mt-0.5 text-rose-700">{message}</p>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="shrink-0 rounded-lg border border-rose-300 bg-white px-3 py-1.5 font-semibold text-rose-800 hover:bg-rose-100"
          >
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
