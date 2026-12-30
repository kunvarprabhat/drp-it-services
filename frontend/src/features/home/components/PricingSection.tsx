'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRightIcon, CheckIcon, ShieldIcon, WhatsAppIcon } from '@/components/Icons';
import { SITE_CONFIG } from '@/lib/site-config';
import {
  InteractiveCard,
  SectionReveal,
  StaggerGroup,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';
import type { PricingTier } from '@/types/website';

const INCLUDED_IN_ALL = [
  'SSL & Cloud Deployment Setup',
  '100% Source Code Ownership',
  'Mobile-First Responsive UI',
  'Post-Launch Support & Warranty',
] as const;

const INDUSTRY_PACKAGES = [
  {
    id: 'pkg-business',
    name: 'Business Profile Website',
    badge: 'Corporate & SME',
    timeline: '7 – 10 Days',
    price: '₹24,999',
    summary: 'High-converting 6–10 page company website with technical SEO and WhatsApp lead capture.',
    features: [
      'Custom Brand UI (No Generic Templates)',
      'On-Page SEO, Sitemap & Schema Markup',
      'Contact Form + WhatsApp Lead Alerts',
      'Google Analytics & Speed Optimization',
    ],
  },
  {
    id: 'pkg-doctors',
    name: 'Doctors & Clinic Pro',
    badge: 'Healthcare',
    timeline: '2 – 4 Weeks',
    price: '₹39,999',
    summary: 'Online appointment booking, doctor profiles, patient portal, and WhatsApp reminders.',
    features: [
      'Slot-Based Appointment Booking',
      'Doctor & Department Directory',
      'Lab Report / Prescription Upload',
      'Automated WhatsApp Confirmations',
    ],
  },
  {
    id: 'pkg-school',
    name: 'School & Institute Pro',
    badge: 'Education',
    timeline: '2 – 5 Weeks',
    price: '₹49,999',
    summary: 'Online admission inquiries, notice board, fee payment links, and student portal.',
    features: [
      'Online Admission & Inquiry Forms',
      'Notice Board, Gallery & Event Calendar',
      'Fee Payment & Receipt Workflow',
      'Role-Based Admin Dashboard',
    ],
  },
  {
    id: 'pkg-ecommerce',
    name: 'E-Commerce Storefront',
    badge: 'Retail & D2C',
    timeline: '3 – 5 Weeks',
    price: '₹59,999',
    summary: 'Fast online store with product catalog, cart, Razorpay/UPI checkout, and GST invoicing.',
    features: [
      'Product Catalog, Filters & Variants',
      'Razorpay / UPI / Card Checkout',
      'Order Tracking & GST Invoice PDFs',
      'Admin Inventory & Coupon Control',
    ],
  },
  {
    id: 'pkg-ngo',
    name: 'Trust & NGO Portal',
    badge: 'Non-Profit',
    timeline: '1 – 3 Weeks',
    price: '₹24,999',
    summary: 'Impact-focused website with online donation gateway, 80G receipts, and volunteer forms.',
    features: [
      'Online Donation Gateway (UPI/Cards)',
      'Automated Donor Receipt Generation',
      'Volunteer & Cause Registration Forms',
      'Impact Stories & Annual Report Hub',
    ],
  },
  {
    id: 'pkg-hospitality',
    name: 'Hotels & Travel Booking',
    badge: 'Hospitality',
    timeline: '2 – 4 Weeks',
    price: '₹34,999',
    summary: 'Room & tour package showcase with direct booking inquiries and zero OTA commission.',
    features: [
      'Room / Tour Package Showcase',
      'Direct Booking & Date Inquiry Flow',
      'WhatsApp Instant Quote Handoff',
      'Local SEO & Google Maps Integration',
    ],
  },
] as const;

export default function PricingSection({ tiers }: { tiers: PricingTier[] }) {
  const [activeTab, setActiveTab] = useState<'core' | 'industry'>('core');
  const router = useRouter();

  function handleSelectPackage(packageName: string, price: string) {
    const detail = {
      service: 'Web & Mobile App Development',
      message: `Interested in package: ${packageName} (Starting ${price}). Please share scope and timeline details.`,
    };
    try {
      sessionStorage.setItem('drp_prefill_contact', JSON.stringify(detail));
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new CustomEvent('drp:prefill-contact', { detail }));
    const contactEl = document.getElementById('contact');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      router.push('/#contact');
    }
  }

  return (
    <section
      id="packages"
      className="relative scroll-mt-20 overflow-hidden bg-slate-50/45 py-7 sm:py-8 lg:py-10"
    >
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#e8533d]">
            Transparent Packages
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Choose Your Perfect Package
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Start lean with an industry-ready website or scale with custom software, automation, and dedicated engineering.
          </p>
        </SectionReveal>

        {/* Included in Every Package Bar */}
        <div className="mx-auto mt-6 flex max-w-4xl flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-700 shadow-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
            <ShieldIcon className="h-4 w-4 text-[#e8533d]" />
            Included in every package:
          </span>
          {INCLUDED_IN_ALL.map((item) => (
            <span key={item} className="inline-flex items-center gap-1.5">
              <CheckIcon className="h-3.5 w-3.5 text-[#3b8fd4]" />
              {item}
            </span>
          ))}
        </div>

        {/* Package Mode Toggle */}
        <div className="mt-7 flex justify-center">
          <div
            role="group"
            aria-label="Package view selector"
            className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs"
          >
            <button
              type="button"
              aria-pressed={activeTab === 'core'}
              onClick={() => setActiveTab('core')}
              className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === 'core'
                  ? 'bg-[#e8533d] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Core Engineering Plans
            </button>
            <button
              type="button"
              aria-pressed={activeTab === 'industry'}
              onClick={() => setActiveTab('industry')}
              className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === 'industry'
                  ? 'bg-[#e8533d] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Industry-Ready Packages (6)
            </button>
          </div>
        </div>

        {activeTab === 'core' ? (
          <StaggerGroup className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {tiers.map((tier) => (
              <StaggerItem key={tier.id} className="flex">
                <InteractiveCard
                  className={`relative flex w-full flex-col justify-between rounded-2xl p-6 transition lg:p-8 ${
                    tier.popular
                      ? 'border-2 border-[#e8533d] bg-white text-slate-900 shadow-xl'
                      : 'border border-slate-200 bg-white text-slate-900 shadow-xs hover:shadow-md'
                  }`}
                >
                  {tier.popular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#e8533d] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-xs md:left-auto md:right-6 md:translate-x-0">
                      Most Popular
                    </span>
                  )}

                  <div>
                    <h3 className="text-xl font-bold text-slate-900">{tier.name}</h3>
                    <p className="mt-1.5 text-sm text-slate-600">{tier.tagline}</p>

                    <div className="mt-6 flex items-baseline gap-2">
                      <span className="font-mono text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                        {tier.price}
                      </span>
                      <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                        / {tier.period}
                      </span>
                    </div>

                    <ul className="mt-6 space-y-3 border-t border-slate-100 pt-6 text-sm text-slate-700">
                      {tier.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <CheckIcon
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              tier.popular ? 'text-[#e8533d]' : 'text-[#2b7bba]'
                            }`}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectPackage(tier.name, tier.price)}
                    className={`mt-8 flex min-h-[44px] w-full items-center justify-center rounded-lg px-5 py-3 text-center text-sm font-semibold transition-transform duration-200 active:scale-[0.98] ${
                      tier.popular
                        ? 'bg-[#e8533d] text-white shadow-sm hover:bg-[#d6432e]'
                        : 'border border-slate-300 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-50'
                    }`}
                  >
                    {tier.cta}
                  </button>
                </InteractiveCard>
              </StaggerItem>
            ))}
          </StaggerGroup>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {INDUSTRY_PACKAGES.map((pkg) => (
              <div
                key={pkg.id}
                className="hover-lift flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-[#3b8fd4]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2a7ab8]">
                      {pkg.badge}
                    </span>
                    <span className="font-mono text-[11px] font-medium text-slate-500">
                      {pkg.timeline}
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-slate-900">{pkg.name}</h3>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="text-xs text-slate-500">Starting</span>
                    <span className="font-mono text-2xl font-extrabold text-slate-900">
                      {pkg.price}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {pkg.summary}
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-700">
                    {pkg.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#e8533d]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectPackage(pkg.name, pkg.price)}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#e8533d] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#d6432e]"
                  >
                    <span>Select {pkg.name}</span>
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </button>
                  <a
                    href={`https://wa.me/${SITE_CONFIG.whatsapp}?text=${encodeURIComponent(
                      `Hi ${SITE_CONFIG.name}! Please share a live demo & details for: ${pkg.name}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5" />
                    <span>Chat on WhatsApp</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pricing Fine Print */}
        <div className="mx-auto mt-8 max-w-3xl rounded-xl border border-slate-200/80 bg-white/80 px-5 py-3.5 text-center text-xs leading-relaxed text-slate-500">
          <p>* All prices are exclusive of 18% GST.</p>
          <p className="mt-0.5">
            * Domain renewal, cloud hosting (AWS/VPS), and third-party APIs (WhatsApp/SMS) are
            billed at actuals.
          </p>
        </div>
      </div>
    </section>
  );
}
