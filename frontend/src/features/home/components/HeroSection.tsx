import Link from 'next/link';
import { ArrowRightIcon, CheckIcon, ShieldIcon } from '@/components/Icons';
import {
  HeroItem,
  HeroStagger,
  MagneticButton,
} from '@/components/motion/MotionPrimitives';
import StatisticsSection from '@/features/home/components/StatisticsSection';
import HeroBackground from '@/features/home/components/HeroBackground';
import ParticleWaveSphere from '@/features/home/components/ParticleWaveSphere';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-slate-200 bg-white pb-12 pt-8 sm:pb-16 sm:pt-10">
      <HeroBackground />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-8">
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
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                We design and engineer custom web applications, business portals, cloud
                infrastructure, and workflow automation—delivered with clean code and predictable
                timelines.
              </p>
            </HeroItem>

            <HeroItem>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
                <MagneticButton className="w-full sm:w-auto">
                  <Link
                    href="/#contact"
                    className="group inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#e8533d] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors duration-200 hover:bg-[#d6432e] sm:w-auto"
                  >
                    <span>Let&apos;s Talk</span>
                    <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                </MagneticButton>
                <MagneticButton className="w-full sm:w-auto">
                  <Link
                    href={WEBSITE_ROUTES.services}
                    className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 shadow-xs transition-colors duration-200 hover:border-slate-400 hover:bg-slate-50 sm:w-auto"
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
              <ParticleWaveSphere />
            </HeroItem>
          </HeroStagger>
        </div>

        <StatisticsSection />
      </div>
    </section>
  );
}
