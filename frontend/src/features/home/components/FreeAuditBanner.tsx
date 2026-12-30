'use client';

import { useState } from 'react';
import { ArrowRightIcon, ShieldIcon, WhatsAppIcon } from '@/components/Icons';
import { SITE_CONFIG } from '@/lib/site-config';

export default function FreeAuditBanner() {
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  function normalizeTarget(): string | null {
    const trimmed = websiteUrl.trim();
    if (!trimmed || trimmed.length < 4 || !trimmed.includes('.')) {
      setError('Please enter a valid website URL (e.g. yourcompany.com).');
      return null;
    }
    setError(null);
    return trimmed;
  }

  function handleWhatsAppAudit() {
    const target = normalizeTarget();
    if (!target) return;
    const text = `Hi ${SITE_CONFIG.name}! Please run a Free Speed, Security & SEO Audit for my website: ${target}`;
    window.open(
      `https://wa.me/${SITE_CONFIG.whatsapp}?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  }

  function handleFormAudit() {
    const target = normalizeTarget();
    if (!target) return;
    const detail = {
      service: 'Cloud, DevOps & Cybersecurity',
      message: `Requesting a Free Speed, Security & SEO Audit for: ${target}`,
    };
    try {
      sessionStorage.setItem('drp_prefill_contact', JSON.stringify(detail));
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new CustomEvent('drp:prefill-contact', { detail }));
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <section className="relative overflow-hidden border-t border-[var(--color-border)] bg-slate-50/45 py-8 sm:py-10">
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#e8533d]/10 px-3 py-1 text-xs font-semibold text-[#e8533d]">
              <ShieldIcon className="h-3.5 w-3.5" />
              <span>Free Website Audit</span>
            </div>
            <h2 className="mt-2.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Already Have a Website? Get a Free Speed, Security &amp; SEO Audit
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Share your current site URL and our engineers will send actionable Core Web Vitals, mobile UX, and security findings.
            </p>
          </div>

          <div className="w-full lg:max-w-md">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <label htmlFor="audit-url-input" className="sr-only">
                Your website URL
              </label>
              <input
                id="audit-url-input"
                type="url"
                value={websiteUrl}
                onChange={(e) => {
                  setWebsiteUrl(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="https://yourcompany.com"
                className="min-h-[44px] flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-[#3b8fd4] focus:ring-2 focus:ring-[#3b8fd4]/15 sm:text-sm"
              />
            </div>

            {error && (
              <p role="alert" className="mt-2 text-xs font-medium text-rose-600">
                {error}
              </p>
            )}

            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={handleFormAudit}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#e8533d] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#d6432e]"
              >
                <span>Get a Free Quote</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleWhatsAppAudit}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
              >
                <WhatsAppIcon className="h-4 w-4" />
                <span>Chat on WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
