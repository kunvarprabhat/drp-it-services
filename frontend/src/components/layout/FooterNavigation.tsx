import Link from 'next/link';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function FooterNavigation() {
  return (
    <>
      <div>
        <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
          Company
        </h4>
        <ul className="mt-3 space-y-2 text-sm text-slate-400">
          <li>
            <Link href={WEBSITE_ROUTES.aboutUs} className="hover:text-white">
              About Us
            </Link>
          </li>
          <li>
            <Link href={WEBSITE_ROUTES.services} className="hover:text-white">
              Services
            </Link>
          </li>
          <li>
            <Link href={WEBSITE_ROUTES.portfolio} className="hover:text-white">
              Portfolio
            </Link>
          </li>
          <li>
            <Link href={WEBSITE_ROUTES.industries} className="hover:text-white">
              Industries
            </Link>
          </li>
        </ul>
      </div>

      <div>
        <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
          Resources
        </h4>
        <ul className="mt-3 space-y-2 text-sm text-slate-400">
          <li>
            <Link href={WEBSITE_ROUTES.careers} className="hover:text-white">
              Careers
            </Link>
          </li>
          <li>
            <Link href={WEBSITE_ROUTES.blog} className="hover:text-white">
              Blog
            </Link>
          </li>
          <li>
            <Link href={WEBSITE_ROUTES.contactUs} className="hover:text-white">
              Contact Us
            </Link>
          </li>
          <li>
            <Link href={WEBSITE_ROUTES.privacyPolicy} className="hover:text-white">
              Privacy Policy
            </Link>
          </li>
          <li>
            <Link href={WEBSITE_ROUTES.termsAndConditions} className="hover:text-white">
              Terms &amp; Conditions
            </Link>
          </li>
        </ul>
      </div>
    </>
  );
}
