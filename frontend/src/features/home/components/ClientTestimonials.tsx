import type { TestimonialItem } from '@/types/website';
import TestimonialCard from '@/features/home/components/TestimonialCard';

export default function ClientTestimonials({
  testimonials,
}: {
  testimonials: TestimonialItem[];
}) {
  return (
    <section id="testimonials" className="relative overflow-hidden border-t border-slate-200 bg-slate-50/45 py-7 sm:py-8 lg:py-10">
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            Client Testimonials
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            What Our Clients Say
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Feedback from founders and operations leaders partnering with DRP IT Services.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {testimonials.map((item) => (
            <TestimonialCard key={item.id} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}
