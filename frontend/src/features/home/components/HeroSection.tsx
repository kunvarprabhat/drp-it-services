import Link from 'next/link';
import { ArrowRightIcon, CheckIcon, ShieldIcon } from '@/components/Icons';
import {
  HeroItem,
  HeroStagger,
  InteractiveCard,
  MagneticButton,
} from '@/components/motion/MotionPrimitives';
import StatisticsSection from '@/features/home/components/StatisticsSection';
import HeroBackground from '@/features/home/components/HeroBackground';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-slate-200 bg-white pb-14 pt-8 sm:pb-16 sm:pt-10">
      <HeroBackground />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <HeroStagger className="lg:col-span-7">
            <HeroItem>
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs">
                <span className="h-2 w-2 rounded-full bg-[#e8533d]" />
                <span>DRP IT Services • Engineering &amp; Digital Partner</span>
              </div>
            </HeroItem>

            <HeroItem>
              <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:mt-6 sm:text-5xl lg:text-[3.35rem] lg:leading-[1.12]">
                Reliable Software, Cloud &amp; Digital Systems Built for{' '}
                <span className="text-[#e8533d]">Real Growth</span>
              </h1>
            </HeroItem>

            <HeroItem>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-600">
                We design and engineer custom web applications, business portals, cloud
                infrastructure, and workflow automation—delivered with clean code and predictable
                timelines.
              </p>
            </HeroItem>

            <HeroItem>
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <MagneticButton>
                  <Link
                    href={WEBSITE_ROUTES.contactUs}
                    className="group inline-flex items-center gap-2 rounded-lg bg-[#e8533d] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors duration-200 hover:bg-[#d6432e]"
                  >
                    <span>Let&apos;s Talk</span>
                    <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                </MagneticButton>
                <MagneticButton>
                  <Link
                    href={WEBSITE_ROUTES.services}
                    className="inline-block rounded-lg border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 shadow-xs transition-colors duration-200 hover:border-slate-400 hover:bg-slate-50"
                  >
                    Explore Our Services
                  </Link>
                </MagneticButton>
              </div>
            </HeroItem>

            <HeroItem>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckIcon className="h-3.5 w-3.5 text-[#3b8fd4]" />
                  100% Source Code Ownership
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckIcon className="h-3.5 w-3.5 text-[#3b8fd4]" />
                  Weekly Sprint Demos
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldIcon className="h-3.5 w-3.5 text-[#e8533d]" />
                  Dedicated Post-Launch Support
                </span>
              </div>
            </HeroItem>
          </HeroStagger>

          <HeroStagger className="lg:col-span-5" staggerDelay={0.1}>
            <HeroItem>
              <InteractiveCard className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md sm:p-7">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Core Delivery Capabilities
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      One accountable team from architecture to launch.
                    </p>
                  </div>
                  <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    End-to-End
                  </span>
                </div>

                <div className="mt-5 space-y-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3.5 transition hover:border-[#3b8fd4]/50 hover:bg-white">
                    <div>
                      <div className="font-semibold text-slate-900">Web, Mobile &amp; Portals</div>
                      <div className="text-xs text-slate-500">Custom UI, APIs &amp; Dashboards</div>
                    </div>
                    <span className="rounded-md bg-[#3b8fd4]/10 px-2.5 py-1 text-xs font-semibold text-[#2b7bba]">
                      Next.js / Node
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3.5 transition hover:border-[#e8533d]/50 hover:bg-white">
                    <div>
                      <div className="font-semibold text-slate-900">Workflow Automation</div>
                      <div className="text-xs text-slate-500">Lead Capture &amp; Instant Alerts</div>
                    </div>
                    <span className="rounded-md bg-[#e8533d]/10 px-2.5 py-1 text-xs font-semibold text-[#e8533d]">
                      WhatsApp &amp; CRM
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3.5 transition hover:border-slate-300 hover:bg-white">
                    <div>
                      <div className="font-semibold text-slate-900">Cloud, DevOps &amp; SEO</div>
                      <div className="text-xs text-slate-500">CI/CD, Security &amp; Speed</div>
                    </div>
                    <span className="rounded-md bg-slate-200/70 px-2.5 py-1 text-xs font-semibold text-slate-700">
                      AWS / Managed
                    </span>
                  </div>
                </div>
              </InteractiveCard>
            </HeroItem>
          </HeroStagger>
        </div>

        <StatisticsSection />
      </div>
    </section>
  );
}
