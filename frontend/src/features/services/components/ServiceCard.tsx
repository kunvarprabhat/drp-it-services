import Link from 'next/link';
import { ArrowRightIcon, CheckIcon } from '@/components/Icons';
import type { ServiceItem } from '@/types/website';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function ServiceCard({
  service,
  featured = false,
}: {
  service: ServiceItem;
  featured?: boolean;
}) {
  return (
    <div
      className={`hover-lift group flex w-full flex-col justify-between rounded-xl bg-white p-6 transition ${
        featured
          ? 'border-2 border-[#e8533d]/30 shadow-sm ring-1 ring-[#e8533d]/10 hover:border-[#e8533d]/60'
          : 'border border-slate-200 shadow-xs'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`inline-block rounded-md px-2.5 py-1 text-xs font-semibold ${
                featured
                  ? 'bg-[#e8533d]/10 text-[#c73c27]'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {featured ? 'Core Service' : service.category}
            </span>
          </div>
          <span className="text-xs font-medium text-slate-400">{service.timeline}</span>
        </div>

        <h3 className="mt-4 text-xl font-bold text-slate-900 transition-colors duration-200 group-hover:text-[#e8533d]">
          {service.title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {service.shortDescription}
        </p>

        <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
          {service.features.map((feat) => (
            <li key={feat} className="flex items-center gap-2">
              <CheckIcon className="h-4 w-4 shrink-0 text-[#3b8fd4]" />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 border-t border-slate-100 pt-4">
        <Link
          href={WEBSITE_ROUTES.serviceDetails(service.slug)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#e8533d] transition-colors duration-200 hover:text-[#d6432e]"
        >
          <span>Explore service</span>
          <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  );
}
