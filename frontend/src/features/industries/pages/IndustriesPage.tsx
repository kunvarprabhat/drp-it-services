import Link from 'next/link';
import WebsiteLayout from '@/layouts/WebsiteLayout';
import CallToAction from '@/components/CallToAction';
import { ArrowRightIcon, CheckIcon } from '@/components/Icons';
import { INDUSTRIES_DATA } from '@/data/websiteData';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function IndustriesPage() {
  return (
    <WebsiteLayout>
      <section className="border-b border-slate-200 bg-slate-50 py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-[#e8533d]">
            Industries We Serve
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Industry-Ready Digital Solutions Across Sectors
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-600">
            Domain-aware engineering for doctors &amp; clinics, schools, retail stores, hotels, NGOs, manufacturing, and startups.
          </p>
        </div>
      </section>

      <section className="bg-white py-12 sm:py-16 lg:py-24">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 lg:px-8">
          {INDUSTRIES_DATA.map((ind) => (
            <div
              key={ind.id}
              className="hover-lift flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  {ind.badge && (
                    <span className="rounded-md bg-[#3b8fd4]/10 px-2.5 py-0.5 text-xs font-semibold text-[#2a7ab8]">
                      {ind.badge}
                    </span>
                  )}
                  {ind.timeline && (
                    <span className="font-mono text-xs font-medium text-slate-500">
                      {ind.timeline}
                    </span>
                  )}
                </div>
                <h2 className="mt-3 text-xl font-bold text-slate-900">{ind.name}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{ind.summary}</p>
                <ul className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-xs font-medium text-slate-700">
                  {ind.solutions.map((sol) => (
                    <li key={sol} className="flex items-center gap-2">
                      <CheckIcon className="h-3.5 w-3.5 shrink-0 text-[#e8533d]" />
                      <span>{sol}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={WEBSITE_ROUTES.contactUs}
                className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:border-[#e8533d] hover:text-[#e8533d]"
              >
                <span>Request {ind.name.split(',')[0]} Quote</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      <CallToAction />
    </WebsiteLayout>
  );
}
