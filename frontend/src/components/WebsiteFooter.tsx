import WebsiteLogo from '@/components/layout/WebsiteLogo';
import FooterNavigation from '@/components/layout/FooterNavigation';
import FooterContactInfo from '@/components/layout/FooterContactInfo';
import SocialLinks from '@/components/layout/SocialLinks';
import NewsletterForm from '@/components/NewsletterForm';

export default function WebsiteFooter() {
  return (
    <footer className="border-t border-slate-800 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <WebsiteLogo dark />
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              DRP IT Services — Technology, Cloud, and Digital Growth partner for modern
              businesses.
            </p>
            <FooterContactInfo />
            <SocialLinks />
          </div>

          <FooterNavigation />

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
              Newsletter
            </h4>
            <p className="mt-3 text-sm text-slate-400">
              Get updates on technology, cloud, and business solutions.
            </p>
            <NewsletterForm />
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 text-center text-xs text-slate-500">
          © 2026 DRP IT Services (drpits.com). All rights reserved.
        </div>
      </div>
    </footer>
  );
}
