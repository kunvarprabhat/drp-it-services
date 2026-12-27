import { COMPANY_INFO } from '@/data/websiteData';

export default function SocialLinks() {
  return (
    <div className="mt-4 flex items-center gap-3 text-xs font-medium text-slate-400">
      <a
        href={`https://wa.me/${COMPANY_INFO.whatsapp}`}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-md border border-slate-800 px-2.5 py-1 transition hover:border-slate-600 hover:text-white"
      >
        WhatsApp
      </a>
      <a
        href={`mailto:${COMPANY_INFO.email}`}
        className="rounded-md border border-slate-800 px-2.5 py-1 transition hover:border-slate-600 hover:text-white"
      >
        Email
      </a>
    </div>
  );
}
