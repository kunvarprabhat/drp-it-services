import WebsiteLayout from '@/layouts/WebsiteLayout';
import ServicesOverview from '@/features/services/components/ServicesOverview';
import CallToAction from '@/components/CallToAction';
import { SERVICES_DATA } from '@/data/websiteData';

export default function ServicesPage() {
  return (
    <WebsiteLayout>
      <section className="border-b border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-[#e8533d]">
            Our Services
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            End-to-End Engineering, Cloud &amp; Digital Capabilities
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-600">
            Explore how DRP IT Services helps businesses launch, automate, and scale reliably.
          </p>
        </div>
      </section>

      <ServicesOverview services={SERVICES_DATA} fromApi={false} />
      <CallToAction />
    </WebsiteLayout>
  );
}
