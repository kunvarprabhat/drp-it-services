import Link from 'next/link';
import { notFound } from 'next/navigation';
import WebsiteLayout from '@/layouts/WebsiteLayout';
import CallToAction from '@/components/CallToAction';
import { SERVICES_DATA } from '@/data/websiteData';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function ServiceDetailsPage({ slug }: { slug: string }) {
  const service = SERVICES_DATA.find((item) => item.slug === slug);
  if (!service) notFound();

  return (
    <WebsiteLayout>
      <section className="border-b border-slate-200 bg-slate-50 py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Link
            href={WEBSITE_ROUTES.services}
            className="text-sm font-semibold text-[#2b7bba] hover:underline"
          >
            ← Back to Services
          </Link>
          <div className="mt-4">
            <span className="rounded-md bg-[#e8533d]/10 px-3 py-1 text-xs font-semibold text-[#e8533d]">
              {service.category}
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            {service.title}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-slate-600">
            {service.fullDescription}
          </p>
          <p className="mt-4 text-sm font-semibold text-slate-700">
            Typical Delivery Timeline: <span className="text-[#e8533d]">{service.timeline}</span>
          </p>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-slate-200 p-6">
            <h2 className="text-lg font-bold text-slate-900">Key Capabilities</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
              {service.features.map((feat) => (
                <li key={feat} className="flex items-center gap-2">
                  <span className="font-bold text-[#3b8fd4]">✓</span>
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-slate-200 p-6">
            <h2 className="text-lg font-bold text-slate-900">What You Receive</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
              {service.deliverables.map((del) => (
                <li key={del} className="flex items-center gap-2">
                  <span className="font-bold text-[#e8533d]">✓</span>
                  <span>{del}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <CallToAction />
    </WebsiteLayout>
  );
}
