import Link from 'next/link';
import {
  SectionReveal,
  StaggerGroup,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';
import { INDUSTRIES_DATA } from '@/data/websiteData';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function IndustriesOverview() {
  return (
    <section className="bg-slate-50 py-10 sm:py-12 lg:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#e8533d]">
              Industries
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Solutions Tailored to Your Sector
            </h2>
          </div>
          <Link
            href={WEBSITE_ROUTES.industries}
            className="text-sm font-semibold text-[#2b7bba] hover:underline"
          >
            Explore all industries →
          </Link>
        </SectionReveal>

        <StaggerGroup className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {INDUSTRIES_DATA.slice(0, 6).map((ind) => (
            <StaggerItem key={ind.id} className="flex">
              <div className="hover-lift w-full rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="text-base font-bold text-slate-900">{ind.name}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{ind.summary}</p>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}
