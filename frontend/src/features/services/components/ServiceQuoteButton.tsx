'use client';

import { useRouter } from 'next/navigation';
import { ArrowRightIcon } from '@/components/Icons';

export default function ServiceQuoteButton({
  serviceTitle,
  label = 'Request Quote',
}: {
  serviceTitle: string;
  label?: string;
}) {
  const router = useRouter();

  function handleClick() {
    const detail = {
      service: serviceTitle,
      message: `I would like to request a quote for: ${serviceTitle}.`,
    };
    try {
      sessionStorage.setItem('drp_prefill_contact', JSON.stringify(detail));
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new CustomEvent('drp:prefill-contact', { detail }));
    router.push('/#contact');
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="group inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--color-primary-hover)] active:scale-[0.98]"
    >
      <span>{label}</span>
      <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
    </button>
  );
}
