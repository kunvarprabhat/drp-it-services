import Link from 'next/link';
import { SERVICES_DATA } from '@/data/websiteData';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function FooterNavigation() {
  return (
    <>
      <div className="lg:col-span-2">
        <h4 className="text-xs font-bold uppercase tracking-wider text-white">
          Company
        </h4>
        <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
          <li>
            <Link href={WEBSITE_ROUTES.aboutUs} className="transition hover:text-white">
              About Us
            </Link>
          </li>
          <li>
            <Link href={WEBSITE_ROUTES.portfolio} className="transition hover:text-white">
              Portfolio
            </Link>
          </li>
          <li>
            <Link href={WEBSITE_ROUTES.industries} className="transition hover:text-white">
              Industries
            </Link>
          </li>
          <li>
            <Link href={WEBSITE_ROUTES.careers} className="transition hover:text-white">
              Careers
            </Link>
          </li>
          <li>
            <Link href={WEBSITE_ROUTES.blog} className="transition hover:text-white">
              Blog
            </Link>
          </li>
          <li>
            <Link href={WEBSITE_ROUTES.contactUs} className="transition hover:text-white">
              Contact Us
            </Link>
          </li>
          <li>
            <Link href="/erp/login" className="transition hover:text-white">
              ERP Staff Login
            </Link>
          </li>
        </ul>
      </div>

      <div className="lg:col-span-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-white">
          Services
        </h4>
        <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
          {SERVICES_DATA.slice(0, 5).map((service) => (
            <li key={service.id}>
              <Link
                href={WEBSITE_ROUTES.serviceDetails(service.slug)}
                className="transition hover:text-white"
              >
                {service.title}
              </Link>
            </li>
          ))}
          <li>
            <Link
              href={WEBSITE_ROUTES.services}
              className="inline-flex items-center font-semibold text-[#e8533d] transition hover:text-[#f06e5a]"
            >
              All Services →
            </Link>
          </li>
        </ul>
      </div>
    </>
  );
}
