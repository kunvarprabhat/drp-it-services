import { MailIcon, MapPinIcon, PhoneIcon } from '@/components/Icons';
import { COMPANY_INFO } from '@/data/websiteData';

export default function FooterContactInfo() {
  return (
    <div className="mt-5 space-y-2.5 text-xs text-slate-300">
      <a
        href={`mailto:${COMPANY_INFO.email}`}
        className="flex items-center gap-2.5 transition hover:text-white"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 text-[#e8533d]">
          <MailIcon className="h-3.5 w-3.5" />
        </span>
        <span>{COMPANY_INFO.email}</span>
      </a>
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
