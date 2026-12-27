import WebsiteLayout from '@/layouts/WebsiteLayout';
import { COMPANY_INFO } from '@/data/websiteData';

export default function TermsAndConditionsPage() {
  return (
    <WebsiteLayout>
      <section className="bg-white py-16">
        <div className="mx-auto max-w-3xl space-y-6 px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Terms &amp; Conditions
          </h1>
          <p className="text-sm text-slate-500">Last updated: December 2026</p>
          <p className="text-base leading-relaxed text-slate-700">
            By accessing this website operated by {COMPANY_INFO.name} (drpits.com), you agree to use
            the site for lawful informational and business inquiry purposes.
          </p>
          <p className="text-base leading-relaxed text-slate-700">
            Project timelines, deliverables, intellectual property ownership, and payment milestones
            for client engagements are governed by the formal Statement of Work (SOW) executed
            between {COMPANY_INFO.name} and the client.
          </p>
        </div>
      </section>
    </WebsiteLayout>
  );
}
