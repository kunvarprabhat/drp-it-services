import WebsiteLayout from '@/layouts/WebsiteLayout';
import ContactForm from '@/features/contact-us/components/ContactForm';
import ContactInformation from '@/features/contact-us/components/ContactInformation';
import ContactMap from '@/features/contact-us/components/ContactMap';
import DiscoveryCallCard from '@/features/contact-us/components/DiscoveryCallCard';

export default function ContactUsPage() {
  return (
    <WebsiteLayout>
      <section className="border-b border-slate-200 bg-slate-50 py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-[#e8533d]">
            Contact Us
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Let&apos;s Discuss Your Next Project
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-600">
            Share your requirements with DRP IT Services and receive a tailored technical plan within 24 hours.
          </p>
        </div>
      </section>

      <section className="bg-white py-12 sm:py-16 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900">Direct Contact Channels</h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Prefer a quick call or WhatsApp chat? Reach our team directly during business hours.
            </p>
            <ContactInformation />
            <DiscoveryCallCard />
            <ContactMap />
          </div>

          <ContactForm />
        </div>
      </section>
    </WebsiteLayout>
  );
}
