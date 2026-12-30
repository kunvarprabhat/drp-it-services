'use client';

import { useState } from 'react';
import type { ServiceItem } from '@/types/website';
import ServicesGrid from '@/features/services/components/ServicesGrid';

const CATEGORIES = [
  'All',
  'IT & Software',
  'Cloud & AI',
  'Digital & Marketing',
  'Business Solutions',
] as const;

const CORE_SERVICE_ORDER = [
  'web-mobile-app-development',
  'ecommerce-payment-platforms',
  'ai-chatbots-workflow-automation',
];

export default function ServicesOverview({
  services,
  fromApi,
}: {
  services: ServiceItem[];
  fromApi: boolean;
}) {
  const [selected, setSelected] = useState<(typeof CATEGORIES)[number]>('All');

  const coreServices = CORE_SERVICE_ORDER.map((slug) =>
    services.find((item) => item.slug === slug)
  ).filter((item): item is ServiceItem => Boolean(item));

  const coreSlugs = new Set(coreServices.map((item) => item.slug));
  const additionalServices = services.filter((item) => !coreSlugs.has(item.slug));

  const filtered =
    selected === 'All'
      ? services
      : services.filter((item) => item.category === selected);

  return (
    <section id="services" className="relative scroll-mt-20 overflow-hidden bg-slate-50/45 py-7 sm:py-8 lg:py-10">
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#e8533d]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#e8533d]">
              All-in-One Capabilities
              <span
                className={`h-2 w-2 rounded-full ${
                  fromApi ? 'bg-emerald-500' : 'bg-[#3b8fd4]'
                }`}
                title={fromApi ? 'Loaded from Express API' : 'Using standalone data'}
              />
            </span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Everything Your Business Needs Under One Roof
            </h2>
            <p className="mt-3 max-w-2xl text-base text-slate-600">
              Focused on high-impact web apps, commerce platforms, and AI automation—backed by
              cloud, marketing, and dedicated engineering support.
            </p>
          </div>
        </div>

        <div
          className="no-scrollbar -mx-4 mt-8 flex flex-nowrap gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          role="group"
          aria-label="Filter services by category"
        >
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelected(category)}
              className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
                selected === category
                  ? 'bg-[#e8533d] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-[#3b8fd4] hover:text-[#3b8fd4]'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {selected === 'All' && coreServices.length > 0 ? (
          <div className="mt-10 space-y-10">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                  Core Services
                </h3>
                <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />
              </div>
              <ServicesGrid services={coreServices} featured />
            </div>

            {additionalServices.length > 0 && (
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600">
                    Additional Capabilities
                  </h3>
                  <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />
                </div>
                <ServicesGrid services={additionalServices} />
              </div>
            )}
          </div>
        ) : (
          <ServicesGrid services={filtered} />
        )}
      </div>
    </section>
  );
}
