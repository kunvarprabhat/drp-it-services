import Link from 'next/link';
import { CheckIcon } from '@/components/Icons';
import {
  SectionReveal,
  StaggerGroup,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';
import { INDUSTRIES_DATA } from '@/data/websiteData';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function IndustriesOverview() {
  return (
    <section className="relative overflow-hidden bg-slate-50/45 py-7 sm:py-8 lg:py-10">
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#e8533d]">
              Industry-Ready Solutions
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Tailored Digital Systems for Your Sector
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Pre-architected workflows for clinics, schools, retail stores, hospitality, NGOs, and B2B enterprises.
            </p>
          </div>
          <Link
            href={WEBSITE_ROUTES.industries}
            className="text-sm font-semibold text-[#2b7bba] hover:underline"
          >
            Explore all 8 sectors →
          </Link>
        </SectionReveal>

        <StaggerGroup className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {INDUSTRIES_DATA.slice(0, 6).map((ind) => (
            <StaggerItem key={ind.id} className="flex">
              <div className="hover-lift flex w-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    {ind.badge && (
                      <span className="rounded-md bg-[#3b8fd4]/10 px-2 py-0.5 text-[11px] font-semibold text-[#2a7ab8]">
                        {ind.badge}
                      </span>
                    )}
                    {ind.timeline && (
                      <span className="font-mono text-[11px] font-medium text-slate-500">
                        {ind.timeline}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 text-base font-bold text-slate-900">{ind.name}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{ind.summary}</p>
                </div>

                <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs font-medium text-slate-700">
                  {ind.solutions.map((sol) => (
                    <li key={sol} className="flex items-center gap-2">
                      <CheckIcon className="h-3.5 w-3.5 shrink-0 text-[#e8533d]" />
                      <span>{sol}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}
