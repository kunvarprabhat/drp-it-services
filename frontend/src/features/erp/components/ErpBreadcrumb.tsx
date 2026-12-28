import Link from 'next/link';
import type { ErpBreadcrumbItem } from '@/features/erp/types';

export default function ErpBreadcrumb({ items }: { items: readonly ErpBreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="flex items-center gap-1.5">
            {idx > 0 && <span aria-hidden="true" className="text-slate-300">/</span>}
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="font-medium text-slate-500 transition hover:text-slate-900"
              >
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? 'font-semibold text-slate-800' : 'font-medium'}>
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
