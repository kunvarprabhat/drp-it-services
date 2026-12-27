import Link from 'next/link';
import SectionGridBackdrop from '@/components/ui/SectionGridBackdrop';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function CallToAction({
  title = 'Ready to Launch or Upgrade Your Platform?',
  description = 'Talk to the DRP IT Services engineering team for a clear roadmap, timeline, and estimate.',
  primaryLabel = 'Start a Project',
  primaryHref = WEBSITE_ROUTES.contactUs,
}: {
  title?: string;
  description?: string;
  primaryLabel?: string;
  primaryHref?: string;
}) {
  return (
    <section className="relative overflow-hidden border-t border-slate-200 bg-slate-50 py-12 sm:py-16 lg:py-24">
      <SectionGridBackdrop subtle />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-slate-200 bg-white p-8 sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {title}
            </h2>
            <p className="mt-2 text-base text-slate-600">{description}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              href={primaryHref}
              className="rounded-lg bg-[#e8533d] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#d6432e]"
            >
              {primaryLabel}
            </Link>
            <Link
              href={WEBSITE_ROUTES.services}
              className="rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50"
            >
              Explore Services
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
