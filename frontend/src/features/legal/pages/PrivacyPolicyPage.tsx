import WebsiteLayout from '@/layouts/WebsiteLayout';
import { COMPANY_INFO } from '@/data/websiteData';

export default function PrivacyPolicyPage() {
  return (
    <WebsiteLayout>
      <section className="bg-white py-16">
        <div className="mx-auto max-w-3xl space-y-6 px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="text-sm text-slate-500">Last updated: December 2026</p>
          <p className="text-base leading-relaxed text-slate-700">
            {COMPANY_INFO.name} respects your privacy. Information submitted through our contact or
            newsletter forms (such as your name, email address, phone number, and project details)
            is used solely to respond to your inquiry and deliver requested services.
          </p>
          <p className="text-base leading-relaxed text-slate-700">
            We do not sell or rent client contact information to third parties. For privacy
            inquiries or data removal requests, email us at {COMPANY_INFO.email}.
          </p>
        </div>
      </section>
    </WebsiteLayout>
  );
}
