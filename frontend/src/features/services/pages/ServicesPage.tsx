import JsonLd from '@/components/JsonLd';
import WebsiteLayout from '@/layouts/WebsiteLayout';
import ServicesOverview from '@/features/services/components/ServicesOverview';
import CallToAction from '@/components/CallToAction';
import { CheckIcon } from '@/components/Icons';
import SpotlightCard from '@/components/ui/SpotlightCard';
import { SERVICES_CATALOG } from '@/lib/services-data';
import { SITE_CONFIG } from '@/lib/site-config';
import { WEBSITE_ROUTES } from '@/routes/routes';

const ENGAGEMENT_MODELS = [
  {
    name: 'Fixed Scope Project',
    badge: 'Best for Defined Deliverables',
    summary:
      'Ideal for company websites, MVPs, e-commerce launches, and well-scoped enterprise portals.',
    points: [
      'Locked milestones, timeline, and budget upfront',
      'Weekly staging demos & GST milestone invoicing',
      '100% source code ownership on final handover',
      'Complimentary post-launch bug-fix warranty',
    ],
  },
  {
    name: 'Dedicated Retainer',
    badge: 'Best for Continuous Growth',
    summary:
      'Ideal for ongoing product engineering, legacy modernization, cloud ops, and institutional SLAs.',
    points: [
      'Direct Slack/WhatsApp access to senior engineers',
      'Flexible monthly sprint planning & priority fixes',
      'Continuous security, uptime, and performance tuning',
      'Transparent velocity & delivery reporting',
    ],
  },
];

export default function ServicesPage() {
  return (
    <WebsiteLayout>
      <JsonLd
        schema={{
          type: 'BreadcrumbList',
          items: [
            { name: 'Home', url: SITE_CONFIG.siteUrl },
            {
              name: 'Services',
              url: `${SITE_CONFIG.siteUrl}${WEBSITE_ROUTES.services}`,
            },
          ],
        }}
      />

      <section className="border-b border-[var(--color-border)] bg-[var(--color-surface)] py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
            Our Services
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl font-extrabold tracking-tight text-[var(--color-text)] sm:text-5xl">
            End-to-End Engineering, Cloud &amp; Digital Capabilities
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--color-text-muted)] sm:text-lg">
            Explore our 6 core service verticals built for startups, growing enterprises, and
            institutional teams across India and worldwide.
          </p>
        </div>
      </section>

      <ServicesOverview services={SERVICES_CATALOG} fromApi={false} />

      <section className="border-t border-[var(--color-border)] bg-[var(--color-surface)] py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-secondary-dark)]">
              Engagement Models
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[var(--color-text)]">
              Fixed Scope vs. Dedicated Retainer
            </h2>
            <p className="mt-2 text-sm text-[var(--color-text-muted)]">
              Choose the collaboration structure that fits your roadmap and procurement process.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {ENGAGEMENT_MODELS.map((model) => (
              <SpotlightCard key={model.name} className="p-7">
                <span className="inline-block rounded-md bg-[#3b8fd4]/10 px-2.5 py-1 text-[11px] font-semibold text-[#2a7ab8]">
                  {model.badge}
                </span>
                <h3 className="mt-3 text-xl font-bold text-[var(--color-text)]">
                  {model.name}
                </h3>
                <p className="mt-2 text-sm text-[var(--color-text-muted)]">
                  {model.summary}
                </p>
                <ul className="mt-5 space-y-2.5 border-t border-[var(--color-border)] pt-5 text-sm text-[var(--color-text)]">
                  {model.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      <CallToAction />
    </WebsiteLayout>
  );
}
