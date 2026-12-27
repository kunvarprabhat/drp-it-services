import Link from 'next/link';
import { SectionReveal } from '@/components/motion/MotionPrimitives';
import WebsiteLogo from '@/components/layout/WebsiteLogo';
import FooterNavigation from '@/components/layout/FooterNavigation';
import FooterContactInfo from '@/components/layout/FooterContactInfo';
import SocialLinks from '@/components/layout/SocialLinks';
import NewsletterForm from '@/components/NewsletterForm';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function WebsiteFooter() {
  return (
    <footer className="border-t-2 border-t-[#e8533d] bg-[#161e26] text-slate-300">
      <SectionReveal className="mx-auto max-w-7xl px-4 pb-24 pt-14 sm:px-6 sm:pb-10 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <WebsiteLogo dark />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              DRP IT Services — Custom software engineering, cloud infrastructure, and digital
              growth solutions built for reliability.
            </p>
            <FooterContactInfo />
            <SocialLinks />
          </div>

          {/* Company & Services Columns */}
          <FooterNavigation />

          {/* Newsletter Card Column */}
          <div className="lg:col-span-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                Stay Updated
              </h4>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Receive practical updates on software engineering, cloud, and automation.
              </p>
              <NewsletterForm />
            </div>
          </div>
        </div>

        {/* Bottom Legal & Domain Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800/90 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© 2026 DRP IT Services (drpits.com). All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href={WEBSITE_ROUTES.privacyPolicy} className="transition hover:text-slate-300">
              Privacy Policy
            </Link>
            <Link
              href={WEBSITE_ROUTES.termsAndConditions}
              className="transition hover:text-slate-300"
            >
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </SectionReveal>
    </footer>
  );
}
