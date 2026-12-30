import { ClockIcon, MailIcon, MapPinIcon, PhoneIcon } from '@/components/Icons';
import { COMPANY_INFO } from '@/data/websiteData';

export default function ContactInformation() {
  return (
    <div className="space-y-3.5 text-sm text-slate-700">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e8533d]/10 text-[#e8533d]">
          <MailIcon className="h-4 w-4" />
        </span>
        <div className="space-y-1">
          <div className="font-semibold text-slate-900">Email:</div>
          <div className="flex flex-col gap-0.5">
            <a
              href={`mailto:${COMPANY_INFO.emails.contact}`}
              className="text-slate-700 transition hover:text-[#2b7bba] hover:underline"
            >
              Contact: {COMPANY_INFO.emails.contact}
            </a>
            <a
              href={`mailto:${COMPANY_INFO.emails.info}`}
              className="text-slate-700 transition hover:text-[#2b7bba] hover:underline"
            >
              Info: {COMPANY_INFO.emails.info}
            </a>
            {COMPANY_INFO.emails.ceo && (
              <a
                href={`mailto:${COMPANY_INFO.emails.ceo}`}
                className="text-slate-700 transition hover:text-[#2b7bba] hover:underline"
              >
                CEO: {COMPANY_INFO.emails.ceo}
              </a>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#3b8fd4]/10 text-[#2b7bba]">
          <PhoneIcon className="h-4 w-4" />
        </span>
        <div>
          <span className="font-semibold text-slate-900">Phone / WhatsApp:</span>{' '}
          {COMPANY_INFO.phone}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
          <MapPinIcon className="h-4 w-4" />
        </span>
        <div>
          <span className="font-semibold text-slate-900">Location:</span> {COMPANY_INFO.location}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
          <ClockIcon className="h-4 w-4" />
        </span>
        <div>
          <span className="font-semibold text-slate-900">Hours:</span> {COMPANY_INFO.hours}
        </div>
      </div>
    </div>
  );
}
