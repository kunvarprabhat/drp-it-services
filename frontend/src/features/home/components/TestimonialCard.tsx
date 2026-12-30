import type { TestimonialItem } from '@/types/website';
import { StarIcon } from '@/components/Icons';

export default function TestimonialCard({ item }: { item: TestimonialItem }) {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-6 shadow-sm">
      <div>
        <div
          className="flex items-center gap-1 text-amber-400"
          aria-label={`${item.rating} out of 5 stars`}
        >
          {Array.from({ length: item.rating }).map((_, idx) => (
            <StarIcon key={idx} className="h-4 w-4" />
          ))}
        </div>
        <p className="mt-4 text-sm leading-relaxed text-slate-700">
          &ldquo;{item.quote}&rdquo;
        </p>
      </div>

      <div className="mt-6 flex items-center gap-3 border-t border-slate-200/80 pt-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#3b8fd4] text-xs font-bold text-white">
          {item.name
            .replace(/[\[\]]/g, '')
            .split(' ')
            .filter(Boolean)
            .map((n) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()}
        </div>
        <div>
          <div className="text-sm font-bold text-slate-900">{item.name}</div>
          <div className="text-xs text-slate-500">
            {item.role}, {item.company}
          </div>
        </div>
      </div>
    </div>
  );
}
