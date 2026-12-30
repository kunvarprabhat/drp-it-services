import Link from 'next/link';
import { ArrowRightIcon, CheckIcon, ClockIcon, CloseIcon } from '@/components/Icons';
import { SectionReveal } from '@/components/motion/MotionPrimitives';

const COMPARISON_ROWS = [
  {
    feature: '100% Source Code & IP Ownership',
    drp: 'Yes, Full Repo Access',
    typical: 'Often Locked / Extra Fee',
  },
  {
    feature: 'Architecture & Tech Stack',
    drp: 'Next.js, React, .NET, AWS',
    typical: 'Bloated Page Builders',
  },
  {
    feature: 'Weekly Live Staging Demos',
    drp: 'Every Sprint Milestone',
    typical: 'Surprise at Final Delivery',
  },
  {
    feature: 'GST Invoicing & Transparent Scope',
    drp: '100% Compliant & Upfront',
    typical: 'Hidden Add-On Costs',
  },
  {
    feature: 'Post-Launch Support & SLA',
    drp: 'Dedicated Team & Warranty',
    typical: 'Slow / Unresponsive',
  },
] as const;

const PILLARS = [
  {
    title: 'Single Partner, Zero Friction',
    desc: 'Engineering, cloud, automation, and growth aligned in one accountable team.',
  },
  {
    title: 'Modern Scalable Stack',
    desc: 'Next.js, React, Node.js, .NET, TypeScript, and cloud-native infrastructure.',
  },
  {
    title: 'Transparent Execution',
    desc: 'Clear milestones, weekly demos, full code ownership, and post-launch SLA.',
  },
] as const;

const RAPID_TRACK = [
  {
    days: 'Day 1 – 2',
    title: 'Brand UI & Content Structure',
    detail: 'Logo-matched design tokens, sitemap, and mobile-first wireframe approval.',
  },
  {
    days: 'Day 3 – 6',
    title: 'Engineering & SEO Setup',
    detail: 'Responsive pages, WhatsApp lead capture, schema markup, and speed tuning.',
  },
  {
    days: 'Day 7 – 10',
    title: 'QA, SSL & Live Launch',
    detail: 'Cross-device testing, domain DNS/SSL setup, and handover with training.',
  },
] as const;

export default function ComparisonSection() {
  return (
    <section id="solutions" className="relative scroll-mt-20 overflow-hidden border-t border-[var(--color-border)] bg-slate-50/45 py-7 sm:py-8 lg:py-10">
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Comparison Table */}
          <SectionReveal className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#e8533d]">
              Why Businesses Switch to Us
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              DRP IT Services vs. Typical Agencies
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Built for founders and institutions that want reliable engineering instead of template shortcuts.
            </p>

            <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
              <table className="w-full min-w-[480px] border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="px-4 py-3 font-semibold text-slate-700">Standard</th>
                    <th className="px-4 py-3 font-bold text-[#e8533d]">DRP IT Services</th>
                    <th className="px-4 py-3 font-semibold text-slate-500">Typical Freelancer / Agency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-medium text-slate-900">{row.feature}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        <span className="inline-flex items-center gap-1.5">
                          <CheckIcon className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span>{row.drp}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <CloseIcon className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                          <span>{row.typical}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {PILLARS.map((pillar) => (
                <div
                  key={pillar.title}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="text-xs font-bold text-slate-900">{pillar.title}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{pillar.desc}</p>
                </div>
              ))}
            </div>
          </SectionReveal>

          {/* Right: Starter Launch Sprint Track */}
          <SectionReveal className="lg:col-span-5">
            <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-6 shadow-xs">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#3b8fd4]/10 px-3 py-1 text-xs font-semibold text-[#2a7ab8]">
                  <ClockIcon className="h-3.5 w-3.5" />
                  <span>7–10 Day Starter Launch Track</span>
                </div>
                <h3 className="mt-3 text-xl font-bold text-slate-900">
                  Go Live in 7–10 Days (₹24,999)
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Need a fast, credible Starter Launch Website without sacrificing code quality or SEO? Custom Company Websites with deeper integrations take 2–3 weeks (₹35,000+).
                </p>

                <div className="mt-5 space-y-3">
                  {RAPID_TRACK.map((item) => (
                    <div
                      key={item.days}
                      className="rounded-xl border border-slate-200 bg-white p-3.5"
                    >
                      <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#e8533d]">
                        {item.days}
                      </span>
                      <div className="mt-0.5 text-sm font-bold text-slate-900">
                        {item.title}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <Link
                href="/#contact"
                className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#e8533d] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#d6432e]"
              >
                <span>Book a Free 15-Min Call</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
          </SectionReveal>
        </div>
      </div>
    </section>
  );
}
