import Link from 'next/link';
import { CalendarIcon, WhatsAppIcon } from '@/components/Icons';
import { SITE_CONFIG } from '@/lib/site-config';

export default function MobileStickyCta() {
  const isExternalBooking = SITE_CONFIG.bookingUrl.startsWith('http');
  const whatsappHref = `https://wa.me/${SITE_CONFIG.whatsapp}?text=${encodeURIComponent(
    `Hi ${SITE_CONFIG.name}! I would like to discuss a project.`
  )}`;

  const bookingClasses =
    'inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#e8533d] px-3 py-2 text-xs font-semibold text-white transition active:scale-[0.98] hover:bg-[#d6432e]';

  return (
    <div
      aria-label="Quick contact actions"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(15,23,42,0.06)] backdrop-blur-sm md:hidden"
    >
      <div className="mx-auto flex max-w-md items-center gap-2">
        {isExternalBooking ? (
          <a
            href={SITE_CONFIG.bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={bookingClasses}
          >
            <CalendarIcon className="h-3.5 w-3.5 shrink-0" />
            <span>Book a Free Call</span>
          </a>
        ) : (
          <Link href={SITE_CONFIG.bookingUrl} className={bookingClasses}>
            <CalendarIcon className="h-3.5 w-3.5 shrink-0" />
            <span>Book a Free Call</span>
          </Link>
        )}

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition active:scale-[0.98] hover:bg-emerald-100"
        >
          <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
          <span>WhatsApp</span>
        </a>
      </div>
    </div>
  );
}
