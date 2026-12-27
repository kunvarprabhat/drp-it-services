import WebsiteLayout from '@/layouts/WebsiteLayout';
import CallToAction from '@/components/CallToAction';
import CareersList from '@/features/careers/components/CareersList';
import { CAREERS_DATA } from '@/data/websiteData';

export default function CareersPage() {
  return (
    <WebsiteLayout>
      <section className="border-b border-slate-200 bg-slate-50 py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-[#e8533d]">
            Careers at DRP IT Services
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Build Production Software That Businesses Rely On
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-600">
            Join an engineering-first team working on modern web apps, cloud infrastructure, and automation.
          </p>
        </div>
      </section>

      <section className="bg-white py-12 sm:py-16 lg:py-24">
        <CareersList jobs={CAREERS_DATA} />
      </section>

      <CallToAction
        title="Don't see your exact role?"
        description="Send us your portfolio or GitHub profile—we are always looking for sharp engineers."
        primaryLabel="Get in Touch"
      />
    </WebsiteLayout>
  );
}
