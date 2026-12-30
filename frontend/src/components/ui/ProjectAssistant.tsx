'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { CloseIcon, SendIcon, WhatsAppIcon } from '@/components/Icons';
import { SITE_CONFIG } from '@/lib/site-config';
import { WEBSITE_ROUTES } from '@/routes/routes';

const NEED_OPTIONS = [
  { label: 'Custom Web/Mobile App', formService: 'Web & Mobile App Development' },
  { label: 'Enterprise ERP/CRM', formService: 'Web & Mobile App Development' },
  { label: 'AI & WhatsApp Automation', formService: 'AI Chatbots & Workflow Automation' },
  { label: 'Cloud & DevOps', formService: 'Cloud, DevOps & Cybersecurity' },
  { label: 'Government/Institutional Portal', formService: 'Dedicated Tech Teams & Consulting' },
] as const;

const TIMELINE_OPTIONS = [
  'Urgent < 1 Month',
  '1–3 Months',
  'Long-Term Partner',
] as const;

const BUDGET_OPTIONS = [
  '₹25k – ₹50k',
  '₹50k – ₹1.5L',
  '₹1.5L – ₹3L',
  '₹3L+ / Enterprise',
] as const;

export default function ProjectAssistant() {
  const [open, setOpen] = useState(false);
  const [needIndex, setNeedIndex] = useState(0);
  const [timeline, setTimeline] = useState<string>(TIMELINE_OPTIONS[1]);
  const [budget, setBudget] = useState<string>(BUDGET_OPTIONS[0]);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const router = useRouter();

  const selectedNeed = NEED_OPTIONS[needIndex];

  const briefSummary = `Hi ${SITE_CONFIG.name}! Project Brief:\n• Need: ${selectedNeed.label}\n• Timeline: ${timeline}\n• Budget: ${budget}\nPlease share the next steps for a consultation.`;

  const whatsappUrl = `https://wa.me/${SITE_CONFIG.whatsapp}?text=${encodeURIComponent(
    briefSummary
  )}`;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggleButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  function handleAutoFillForm() {
    const detail = {
      service: selectedNeed.formService,
      budget,
      message: `Looking for: ${selectedNeed.label}\nTarget Timeline: ${timeline}\nEstimated Budget: ${budget}`,
    };

    try {
      sessionStorage.setItem('drp_prefill_contact', JSON.stringify(detail));
    } catch {
      // Ignore storage errors
    }

    window.dispatchEvent(new CustomEvent('drp:prefill-contact', { detail }));
    setOpen(false);

    const contactSection = document.getElementById('contact');
    if (contactSection) {
      contactSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (pathname !== WEBSITE_ROUTES.contactUs) {
      router.push(WEBSITE_ROUTES.contactUs);
    }
  }

  return (
    <div className="fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 flex flex-col items-end gap-3 sm:right-5 md:bottom-5">
      {open && (
        <div
          id="drp-project-assistant"
          role="dialog"
          aria-modal="false"
          aria-label="DRP Project Assistant"
          className="popover-enter max-h-[calc(100dvh-6rem)] w-[calc(100vw-2rem)] max-w-sm overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-lg)]"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] pb-3.5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                DRP Project Assistant
              </p>
              <h3 className="mt-0.5 text-sm font-bold text-[var(--color-text)]">
                Quick Project Scope &amp; Handoff
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Project Assistant"
              className="focus-ring inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[var(--color-text-muted)] transition hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-text)]"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <p className="text-xs font-semibold text-[var(--color-text)]">
                1. What do you need?
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {NEED_OPTIONS.map((opt, idx) => (
                  <button
                    key={opt.label}
                    type="button"
                    aria-pressed={needIndex === idx}
                    onClick={() => setNeedIndex(idx)}
                    className={`inline-flex min-h-[36px] items-center rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                      needIndex === idx
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 font-semibold text-[var(--color-primary)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-[var(--color-border-strong)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[var(--color-text)]">
                2. Target Timeline
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TIMELINE_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={timeline === opt}
                    onClick={() => setTimeline(opt)}
                    className={`inline-flex min-h-[36px] items-center rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                      timeline === opt
                        ? 'border-[var(--color-secondary)] bg-[var(--color-secondary)]/10 font-semibold text-[var(--color-secondary-dark)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-[var(--color-border-strong)]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[var(--color-text)]">
                3. Approximate Budget
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {BUDGET_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={budget === opt}
                    onClick={() => setBudget(opt)}
                    className={`inline-flex min-h-[36px] items-center rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                      budget === opt
                        ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-white font-semibold'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-[var(--color-border-strong)]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-3 text-[11px] leading-relaxed text-[var(--color-text-muted)]">
              <span className="font-semibold text-[var(--color-text)]">Summary:</span>{' '}
              {selectedNeed.label} • {timeline} • {budget}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span>Send via WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={handleAutoFillForm}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--color-text)] transition hover:bg-[var(--color-surface-subtle)]"
            >
              <SendIcon className="h-3.5 w-3.5 text-[var(--color-primary)]" />
              <span>Auto-Fill Quote Form</span>
            </button>
          </div>
        </div>
      )}

      <button
        ref={toggleButtonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="drp-project-assistant"
        aria-label={open ? 'Close DRP Project Assistant' : 'Open DRP Project Assistant'}
        className="focus-ring inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full bg-[var(--color-ink)] px-3.5 py-2.5 text-sm font-semibold text-white shadow-[var(--shadow-lg)] transition-transform duration-200 hover:bg-slate-800 active:scale-[0.98] sm:px-4 sm:py-3"
      >
        <WhatsAppIcon className="h-5 w-5 text-emerald-400" />
        <span className="hidden sm:inline">
          {open ? 'Close Assistant' : 'DRP Project Assistant'}
        </span>
      </button>
    </div>
  );
}
