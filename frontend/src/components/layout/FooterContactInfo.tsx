import { MailIcon, MapPinIcon, PhoneIcon } from '@/components/Icons';
import { COMPANY_INFO } from '@/data/websiteData';

export default function FooterContactInfo() {
  return (
    <div className="mt-4 space-y-2 text-xs text-slate-400">
      <div className="flex items-center gap-2">
        <MailIcon className="h-3.5 w-3.5 shrink-0 text-[#e8533d]" />
        <span>{COMPANY_INFO.email}</span>
      </div>
      <div className="flex items-center gap-2">
        <PhoneIcon className="h-3.5 w-3.5 shrink-0 text-[#3b8fd4]" />
        <span>{COMPANY_INFO.phone}</span>
      </div>
      <div className="flex items-center gap-2">
        <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span>{COMPANY_INFO.location}</span>
      </div>
    </div>
  );
}
