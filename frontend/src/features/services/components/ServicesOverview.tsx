'use client';

import { useState } from 'react';
import type { ServiceItem } from '@/types/website';
import SectionGridBackdrop from '@/components/ui/SectionGridBackdrop';
import ServicesGrid from '@/features/services/components/ServicesGrid';

const CATEGORIES = [
  'All',
  'IT & Software',
  'Cloud & AI',
  'Digital & Marketing',
  'Business Solutions',
] as const;

export default function ServicesOverview({
  services,
  fromApi,
}: {
  services: ServiceItem[];
  fromApi: boolean;
}) {
  const [selected, setSelected] = useState<(typeof CATEGORIES)[number]>('All');

  const filtered =
    selected === 'All'
      ? services
      : services.filter((item) => item.category === selected);

  return (
    <section id="services" className="relative scroll-mt-20 overflow-hidden bg-slate-50 py-12 sm:py-16 lg:py-24">
      <SectionGridBackdrop subtle />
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
              From custom software and workflow automation to cloud infrastructure and digital
              growth, DRP IT Services delivers end-to-end execution.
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

        <ServicesGrid services={filtered} />
      </div>
    </section>
  );
}
