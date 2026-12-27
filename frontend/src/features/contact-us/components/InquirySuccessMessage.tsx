import { CheckIcon } from '@/components/Icons';

export default function InquirySuccessMessage({
  message,
  referenceId,
  onReset,
}: {
  message: string;
  referenceId?: string;
  onReset?: () => void;
}) {
  return (
    <div
      role="status"
      className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
          <CheckIcon className="h-4 w-4" />
        </span>
        <div>
          <h4 className="text-sm font-bold">Inquiry Confirmed</h4>
          <p className="mt-1 text-sm text-emerald-800">
            {message}
            {referenceId ? ` (Ref: ${referenceId})` : ''}
          </p>
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="mt-3 text-xs font-semibold text-emerald-900 underline hover:no-underline"
            >
              Send another inquiry
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
