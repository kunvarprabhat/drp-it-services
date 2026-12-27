import Link from 'next/link';
import { CheckIcon } from '@/components/Icons';
import SectionGridBackdrop from '@/components/ui/SectionGridBackdrop';
import {
  InteractiveCard,
  SectionReveal,
  StaggerGroup,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';
import type { PricingTier } from '@/types/website';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function PricingSection({ tiers }: { tiers: PricingTier[] }) {
  return (
    <section id="packages" className="relative scroll-mt-20 overflow-hidden bg-slate-50 py-12 sm:py-16 lg:py-24">
      <SectionGridBackdrop subtle />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#e8533d]">
            Transparent Packages
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Flexible Plans Built for Every Stage
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Start lean with a launch website or scale with custom software, automation, and dedicated engineering.
          </p>
        </SectionReveal>

        <StaggerGroup className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {tiers.map((tier) => (
            <StaggerItem key={tier.id} className="flex">
              <InteractiveCard
                className={`relative flex w-full flex-col justify-between rounded-2xl p-6 transition lg:p-8 ${
                  tier.popular
                    ? 'border-2 border-[#e8533d] bg-white text-slate-900 shadow-xl'
                    : 'border border-slate-200 bg-white text-slate-900 shadow-xs hover:shadow-md'
                }`}
              >
                {tier.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#e8533d] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-xs md:left-auto md:right-6 md:translate-x-0">
                    Most Popular
                  </span>
                )}

                <div>
                  <h3 className="text-xl font-bold text-slate-900">{tier.name}</h3>
                  <p className="mt-1.5 text-sm text-slate-600">{tier.tagline}</p>

                  <div className="mt-6 flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold tracking-tight text-slate-900">
                      {tier.price}
                    </span>
                    <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                      / {tier.period}
                    </span>
                  </div>

                  <ul className="mt-6 space-y-3 border-t border-slate-100 pt-6 text-sm text-slate-700">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <CheckIcon
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            tier.popular ? 'text-[#e8533d]' : 'text-[#2b7bba]'
                          }`}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={WEBSITE_ROUTES.contactUs}
                  className={`mt-8 flex min-h-[44px] w-full items-center justify-center rounded-lg px-5 py-3 text-center text-sm font-semibold transition-transform duration-200 active:scale-[0.98] ${
                    tier.popular
                      ? 'bg-[#e8533d] text-white shadow-sm hover:bg-[#d6432e]'
                      : 'border border-slate-300 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-50'
                  }`}
                >
                  {tier.cta}
                </Link>
              </InteractiveCard>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}
