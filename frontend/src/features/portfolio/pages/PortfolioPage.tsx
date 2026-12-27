import JsonLd from '@/components/JsonLd';
import WebsiteLayout from '@/layouts/WebsiteLayout';
import PortfolioGrid from '@/features/portfolio/components/PortfolioGrid';
import CallToAction from '@/components/CallToAction';
import { PORTFOLIO_DATA } from '@/data/websiteData';
import { SITE_CONFIG } from '@/lib/site-config';
import { WEBSITE_ROUTES } from '@/routes/routes';

const DELIVERY_METRICS = [
  { label: 'Source Code Ownership', value: '100%' },
  { label: 'Core Web Vitals Target', value: '< 1.5s' },
  { label: 'Architecture Standard', value: 'Enterprise & Institutional' },
];

export default function PortfolioPage() {
  return (
    <WebsiteLayout>
      <JsonLd
        schema={{
          type: 'BreadcrumbList',
          items: [
            { name: 'Home', url: SITE_CONFIG.siteUrl },
            {
              name: 'Portfolio',
              url: `${SITE_CONFIG.siteUrl}${WEBSITE_ROUTES.portfolio}`,
            },
          ],
        }}
      />
      <JsonLd
        schema={{
          type: 'ItemList',
          name: 'DRP IT Services Engineering Blueprints & Delivered Systems',
          items: PORTFOLIO_DATA.map((project) => ({
            name: project.title,
            url: `${SITE_CONFIG.siteUrl}${WEBSITE_ROUTES.projectDetails(project.slug)}`,
            description: project.summary,
          })),
        }}
      />

      <section className="border-b border-[var(--color-border)] bg-[var(--color-surface-subtle)] py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-secondary-dark)]">
            Portfolio &amp; Case Studies
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl font-extrabold tracking-tight text-[var(--color-text)] sm:text-5xl">
            Engineering Blueprints &amp; Delivered Systems
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--color-text-muted)] sm:text-lg">
            Explore our reference architectures across enterprise ERPs, healthcare portals,
            e-commerce, and automated WhatsApp workflows.
          </p>

          <div className="mt-10 grid gap-4 border-t border-[var(--color-border)] pt-8 sm:grid-cols-3">
            {DELIVERY_METRICS.map((metric) => (
              <div
                key={metric.label}
                className="rounded-xl border border-[var(--color-border)] bg-white px-5 py-4"
              >
                <div className="text-2xl font-extrabold text-[var(--color-text)]">
                  {metric.value}
                </div>
                <div className="mt-0.5 text-xs font-medium text-[var(--color-text-muted)]">
                  {metric.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <PortfolioGrid projects={PORTFOLIO_DATA} />
      <CallToAction />
    </WebsiteLayout>
  );
}
