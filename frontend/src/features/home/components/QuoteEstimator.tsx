'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRightIcon, WhatsAppIcon } from '@/components/Icons';
import { SITE_CONFIG } from '@/lib/site-config';
import { WEBSITE_ROUTES } from '@/routes/routes';

const PROJECT_TYPES = [
  { id: 'website', label: 'Company Website', basePrice: 25000, weeks: '2–3 Weeks' },
  { id: 'webapp', label: 'Custom Web App / Portal', basePrice: 65000, weeks: '4–8 Weeks' },
  { id: 'ecommerce', label: 'E-Commerce Platform', basePrice: 55000, weeks: '4–6 Weeks' },
  { id: 'automation', label: 'Workflow & WhatsApp Automation', basePrice: 35000, weeks: '2–4 Weeks' },
] as const;

const ADDON_FEATURES = [
  { id: 'seo', label: 'Technical SEO & Analytics', cost: 10000 },
  { id: 'payments', label: 'Payment Gateway (Razorpay/Stripe)', cost: 12000 },
  { id: 'whatsapp', label: 'WhatsApp Lead & Alert Integration', cost: 15000 },
  { id: 'cloud', label: 'AWS / Cloud CI/CD Setup', cost: 18000 },
] as const;

export default function QuoteEstimator() {
  const [selectedType, setSelectedType] = useState<string>(PROJECT_TYPES[0].id);
  const [selectedAddons, setSelectedAddons] = useState<string[]>(['seo']);

  const currentType =
    PROJECT_TYPES.find((t) => t.id === selectedType) || PROJECT_TYPES[0];

  const addonsTotal = ADDON_FEATURES.filter((a) =>
    selectedAddons.includes(a.id)
  ).reduce((sum, a) => sum + a.cost, 0);

  const minEstimate = currentType.basePrice + addonsTotal;
  const maxEstimate = Math.round(minEstimate * 1.25);

  function toggleAddon(id: string) {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  return (
    <section id="estimator" className="relative scroll-mt-20 overflow-hidden border-t border-slate-200 bg-slate-50/45 py-7 sm:py-8 lg:py-10">
      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#e8533d]">
            Instant Estimator
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Estimate Your Project Scope &amp; Budget
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Select your project type and optional capabilities for an indicative range.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:gap-8 sm:p-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div>
              <h3 className="text-sm font-bold text-slate-900">1. Project Type</h3>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {PROJECT_TYPES.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    aria-pressed={selectedType === type.id}
                    onClick={() => setSelectedType(type.id)}
                    className={`min-h-[48px] rounded-lg border p-3 text-left text-sm transition ${
                      selectedType === type.id
                        ? 'border-[#e8533d] bg-[#e8533d]/5 font-semibold text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div>{type.label}</div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      Est. {type.weeks}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-900">
                2. Optional Add-Ons
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {ADDON_FEATURES.map((addon) => {
                  const active = selectedAddons.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleAddon(addon.id)}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 py-2 text-left text-xs font-medium transition ${
                        active
                          ? 'border-[#3b8fd4] bg-[#3b8fd4]/10 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span>{addon.label}</span>
                      <span className="shrink-0 font-bold text-[#2b7bba]">
                        {active ? '✓' : '+'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-5 sm:p-6 lg:col-span-5">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Estimated Investment
              </div>
              <div className="mt-2 break-words text-2xl font-bold leading-tight text-slate-900 tabular-nums sm:text-3xl">
                ₹{minEstimate.toLocaleString('en-IN')} – ₹
                {maxEstimate.toLocaleString('en-IN')}
              </div>
              <p className="mt-2 text-xs text-slate-600">
                Typical timeline: <span className="font-semibold">{currentType.weeks}</span>
              </p>
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                Final quote depends on exact integrations, custom UI screens, and third-party APIs.
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <Link
                href={WEBSITE_ROUTES.contactUs}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#e8533d] px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#d6432e]"
              >
                <span>Get a Free Quote</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <a
                href={`https://wa.me/${SITE_CONFIG.whatsapp}?text=${encodeURIComponent(
                  `Hi ${SITE_CONFIG.name}! My estimated scope is ${currentType.label} (₹${minEstimate.toLocaleString('en-IN')} – ₹${maxEstimate.toLocaleString('en-IN')}). Please share next steps.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-5 py-2.5 text-center text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
              >
                <WhatsAppIcon className="h-4 w-4" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
