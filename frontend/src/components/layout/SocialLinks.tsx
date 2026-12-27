import { WhatsAppIcon, MailIcon } from '@/components/Icons';
import { COMPANY_INFO } from '@/data/websiteData';

export default function SocialLinks() {
  return (
    <div className="mt-5 flex flex-wrap items-center gap-2.5 text-xs font-medium">
      <a
        href={`https://wa.me/${COMPANY_INFO.whatsapp}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-slate-300 transition hover:border-emerald-700/60 hover:text-white"
      >
        <WhatsAppIcon className="h-3.5 w-3.5 text-emerald-400" />
        <span>WhatsApp</span>
      </a>
      <a
        href={`mailto:${COMPANY_INFO.email}`}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-slate-300 transition hover:border-slate-600 hover:text-white"
      >
        <MailIcon className="h-3.5 w-3.5 text-[#e8533d]" />
        <span>Email Us</span>
      </a>
    </div>
  );
}
