import WebsiteLayout from '@/layouts/WebsiteLayout';
import CallToAction from '@/components/CallToAction';
import { INDUSTRIES_DATA } from '@/data/websiteData';

export default function IndustriesPage() {
  return (
    <WebsiteLayout>
      <section className="border-b border-slate-200 bg-slate-50 py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-[#e8533d]">
            Industries We Serve
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Tailored Digital Solutions Across Sectors
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-600">
            Domain-aware engineering for healthcare, retail, finance, education, manufacturing, and startups.
          </p>
        </div>
      </section>

      <section className="bg-white py-12 sm:py-16 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 lg:px-8">
          {INDUSTRIES_DATA.map((ind) => (
            <div
              key={ind.id}
              className="rounded-xl border border-slate-200 bg-slate-50/50 p-6"
            >
              <h2 className="text-xl font-bold text-slate-900">{ind.name}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{ind.summary}</p>
              <ul className="mt-4 space-y-1.5 border-t border-slate-200 pt-4 text-xs font-medium text-slate-700">
                {ind.solutions.map((sol) => (
                  <li key={sol} className="flex items-center gap-2">
                    <span className="text-[#3b8fd4]">✓</span>
                    <span>{sol}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <CallToAction />
    </WebsiteLayout>
  );
}
