import WebsiteLayout from '@/layouts/WebsiteLayout';
import CallToAction from '@/components/CallToAction';
import { COMPANY_INFO } from '@/data/websiteData';

const VALUES = [
  {
    title: 'Engineering First',
    desc: 'Every website, app, and enterprise portal we ship is built on clean TypeScript, modern frameworks, and automated security checks.',
  },
  {
    title: 'Business Outcomes',
    desc: 'We focus on measurable ROI—faster billing, higher conversion rates, and automated workflows that save real team hours.',
  },
  {
    title: 'Long-Term Partnership',
    desc: 'From Day 1 architecture to 24/7 SLA monitoring, DRP IT Services stays with you as your dedicated technology partner.',
  },
];

const TECH_STACK = [
  'Next.js & React',
  'Node.js & Express',
  'TypeScript',
  'PostgreSQL & Redis',
  'AWS / Azure / GCP',
  'Docker & CI/CD',
  'WhatsApp & CRM APIs',
  'Razorpay & Stripe',
];

export default function AboutUsPage() {
  return (
    <WebsiteLayout>
      <section className="border-b border-slate-200 bg-slate-50 py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-[#e8533d]">
            About DRP IT Services
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            One Unified Technology Partner for Modern Businesses
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-600">
            DRP IT Services (drpits.com) was founded to eliminate the chaos of managing multiple
            agencies. We bring full-stack software engineering, cloud DevOps, automation, and
            digital growth together under one roof.
          </p>
        </div>
      </section>

      <section className="bg-white py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            {VALUES.map((item, idx) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-6"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e8533d] text-sm font-bold text-white">
                  0{idx + 1}
                </div>
                <h2 className="mt-4 text-xl font-bold text-slate-900">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-16 rounded-xl border border-slate-200 bg-slate-900 p-8 text-white sm:p-10">
            <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
              <div>
                <h2 className="text-2xl font-bold sm:text-3xl">Our Core Technology Stack</h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  Battle-tested tools and cloud platforms we use to deliver fast, secure, and
                  maintainable software for clients in {COMPANY_INFO.location}.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {TECH_STACK.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-semibold text-[#7cc4f5]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <CallToAction />
    </WebsiteLayout>
  );
}
