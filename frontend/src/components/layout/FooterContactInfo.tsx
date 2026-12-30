import { MailIcon, MapPinIcon, PhoneIcon } from '@/components/Icons';
import { COMPANY_INFO } from '@/data/websiteData';

export default function FooterContactInfo() {
  return (
    <div className="mt-5 space-y-2.5 text-xs text-slate-300">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 text-[#e8533d]">
          <MailIcon className="h-3.5 w-3.5" />
        </span>
        <div className="flex flex-col gap-1">
          <a
            href={`mailto:${COMPANY_INFO.emails.contact}`}
            className="transition hover:text-white"
          >
            {COMPANY_INFO.emails.contact}
          </a>
          <a
            href={`mailto:${COMPANY_INFO.emails.info}`}
            className="transition hover:text-white"
          >
            {COMPANY_INFO.emails.info}
          </a>
          {COMPANY_INFO.emails.ceo && (
            <a
              href={`mailto:${COMPANY_INFO.emails.ceo}`}
              className="transition hover:text-white"
            >
              {COMPANY_INFO.emails.ceo}
            </a>
          )}
        </div>
      </div>
      <a
        href={`tel:${COMPANY_INFO.phone.replace(/\s+/g, '')}`}
        className="flex items-center gap-2.5 transition hover:text-white"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 text-[#3b8fd4]">
          <PhoneIcon className="h-3.5 w-3.5" />
        </span>
        <span>{COMPANY_INFO.phone}</span>
      </a>
      <div className="flex items-center gap-2.5 text-slate-400">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 text-slate-300">
          <MapPinIcon className="h-3.5 w-3.5" />
        </span>
        <span>{COMPANY_INFO.location}</span>
      </div>
    </div>
  );
}
