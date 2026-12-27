import { MapPinIcon } from '@/components/Icons';
import { SITE_CONFIG } from '@/lib/site-config';

export default function ContactMap() {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
      <div className="flex items-center gap-2.5 text-sm font-bold text-slate-900">
        <MapPinIcon className="h-4 w-4 text-[#e8533d]" />
        <span>Service Coverage</span>
      </div>
      <p className="mt-2 text-sm text-slate-600">
        Based in Noida / Delhi NCR — delivering remote &amp; on-site software engineering across
        India and worldwide.
      </p>
      <p className="mt-2 text-xs font-medium text-slate-500">{SITE_CONFIG.location}</p>
    </div>
  );
}
