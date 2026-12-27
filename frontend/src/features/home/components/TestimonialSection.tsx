import type { TestimonialItem } from '@/types/website';
import { StarIcon } from '@/components/Icons';

export default function TestimonialSection({
  testimonials,
}: {
  testimonials: TestimonialItem[];
}) {
  return (
    <section id="testimonials" className="bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            Client Trust
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Trusted by Growing Businesses
          </h2>
          <p className="mt-3 text-base text-slate-600">
            See what founders and operations leaders say about partnering with DRP IT Services.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {testimonials.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-6 shadow-sm"
            >
              <div>
                <div className="flex items-center gap-1 text-amber-400" aria-label={`${item.rating} out of 5 stars`}>
                  {Array.from({ length: item.rating }).map((_, idx) => (
                    <StarIcon key={idx} className="h-4 w-4" />
                  ))}
                </div>
                <p className="mt-4 text-sm leading-relaxed text-slate-700">
                  &ldquo;{item.quote}&rdquo;
                </p>
              </div>

              <div className="mt-6 flex items-center gap-3 border-t border-slate-200/80 pt-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#3b8fd4] text-xs font-bold text-white">
                  {item.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">{item.name}</div>
                  <div className="text-xs text-slate-500">
                    {item.role}, {item.company}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
