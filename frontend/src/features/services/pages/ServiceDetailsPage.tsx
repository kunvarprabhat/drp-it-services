import Link from 'next/link';
import { notFound } from 'next/navigation';
import JsonLd from '@/components/JsonLd';
import WebsiteLayout from '@/layouts/WebsiteLayout';
import CallToAction from '@/components/CallToAction';
import Accordion from '@/components/ui/Accordion';
import SpotlightCard from '@/components/ui/SpotlightCard';
import ServiceQuoteButton from '@/features/services/components/ServiceQuoteButton';
import { ArrowRightIcon, CheckIcon } from '@/components/Icons';
import { SERVICES_CATALOG } from '@/lib/services-data';
import { SITE_CONFIG } from '@/lib/site-config';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function ServiceDetailsPage({ slug }: { slug: string }) {
  const service = SERVICES_CATALOG.find((item) => item.slug === slug);
  if (!service) notFound();

  const related = SERVICES_CATALOG.filter((item) => item.slug !== slug).slice(0, 3);
  const canonicalUrl = `${SITE_CONFIG.siteUrl}${WEBSITE_ROUTES.serviceDetails(service.slug)}`;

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
            { name: service.title, url: canonicalUrl },
          ],
        }}
      />
      <JsonLd
        schema={{
          type: 'Service',
          name: service.title,
          description: service.overview,
          serviceType: service.category,
          providerName: SITE_CONFIG.name,
          providerUrl: SITE_CONFIG.siteUrl,
          url: canonicalUrl,
        }}
      />
      <JsonLd
        schema={{
          type: 'FAQPage',
          items: service.faqs.map(({ question, answer }) => ({ question, answer })),
        }}
      />

      {/* Breadcrumb + Split Hero */}
      <section className="border-b border-[var(--color-border)] bg-[var(--color-surface-subtle)] py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="text-xs font-medium text-[var(--color-text-muted)]">
            <Link href={WEBSITE_ROUTES.home} className="hover:text-[var(--color-text)]">
              Home
            </Link>
            <span className="mx-2">/</span>
            <Link href={WEBSITE_ROUTES.services} className="hover:text-[var(--color-text)]">
              Services
            </Link>
            <span className="mx-2">/</span>
            <span className="font-semibold text-[var(--color-text)]">{service.title}</span>
          </nav>

          <div className="mt-6 grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#e8533d]/10 px-2.5 py-1 text-xs font-semibold text-[#e8533d]">
                  {service.category}
                </span>
                <span className="rounded-md border border-[var(--color-border)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--color-text)]">
                  Timeline: {service.timeline}
                </span>
              </div>

              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[var(--color-text)] sm:text-5xl">
                {service.title}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--color-text-muted)] sm:text-lg">
                {service.overview}
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                <ServiceQuoteButton serviceTitle={service.title} />
                <Link
                  href={WEBSITE_ROUTES.portfolio}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[var(--color-border-strong)] bg-white px-5 py-3 text-sm font-semibold text-[var(--color-text)] transition hover:bg-slate-50 sm:w-auto"
                >
                  View Blueprints
                </Link>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-2xl border border-[var(--color-border)] bg-white p-6 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                  Starting Investment
                </p>
                <div className="mt-2 text-3xl font-extrabold text-[var(--color-text)]">
                  {service.startingPrice}
                </div>
                <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                  Typical delivery: {service.timeline}
                </p>
                <ul className="mt-5 space-y-2 border-t border-[var(--color-border)] pt-4 text-xs text-[var(--color-text)]">
                  {service.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2">
                      <CheckIcon className="h-3.5 w-3.5 text-[var(--color-secondary-dark)]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Deliverables Bento Grid */}
      <section className="bg-[var(--color-surface)] py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-secondary-dark)]">
              Key Deliverables
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[var(--color-text)]">
              What You Receive in Every Engagement
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {service.deliverables.map((item, idx) => (
              <SpotlightCard key={item}>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-ink)] text-xs font-bold text-white">
                  0{idx + 1}
                </span>
                <p className="mt-3 text-sm font-semibold leading-snug text-[var(--color-text)]">
                  {item}
                </p>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      {/* Real-World Use Cases & Tech Stack Strip */}
      <section className="border-y border-[var(--color-border)] bg-[var(--color-surface-subtle)] py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
              Real-World Scenarios
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[var(--color-text)]">
              Where This Service Delivers Impact
            </h2>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {service.useCases.map((uc) => (
              <div
                key={uc.title}
                className="rounded-xl border border-[var(--color-border)] bg-white p-6"
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-secondary-dark)]">
                  {uc.industry}
                </span>
                <h3 className="mt-2 text-base font-bold text-[var(--color-text)]">
                  {uc.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
                  {uc.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 rounded-xl border border-[var(--color-border)] bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
              Primary Technologies Used
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {service.techStack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)]"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Delivery Process */}
      <section className="bg-[var(--color-surface)] py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold tracking-tight text-[var(--color-text)] sm:text-3xl">
            How We Deliver {service.title}
          </h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {service.processSteps.map((ps) => (
              <div
                key={ps.step}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-5"
              >
                <span className="text-xs font-bold text-[var(--color-primary)]">
                  STEP {ps.step}
                </span>
                <h3 className="mt-1 text-base font-bold text-[var(--color-text)]">
                  {ps.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-text-muted)]">
                  {ps.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Service-Specific FAQs */}
      <section className="border-t border-[var(--color-border)] bg-[var(--color-surface-subtle)] py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-2xl font-bold tracking-tight text-[var(--color-text)] sm:text-3xl">
            Frequently Asked Questions
          </h2>
          <div className="mt-8">
            <Accordion items={service.faqs} />
          </div>
        </div>
      </section>

      {/* Related Services */}
      <section className="border-t border-[var(--color-border)] bg-[var(--color-surface)] py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-[var(--color-text)] sm:text-2xl">
              Related Services
            </h2>
            <Link
              href={WEBSITE_ROUTES.services}
              className="text-sm font-semibold text-[var(--color-secondary-dark)] hover:underline"
            >
              View all →
            </Link>
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {related.map((rel) => (
              <Link
                key={rel.id}
                href={WEBSITE_ROUTES.serviceDetails(rel.slug)}
                className="hover-lift group rounded-xl border border-[var(--color-border)] bg-white p-5"
              >
                <span className="text-[11px] font-semibold text-[var(--color-secondary-dark)]">
                  {rel.category}
                </span>
                <h3 className="mt-1.5 text-base font-bold text-[var(--color-text)] group-hover:text-[var(--color-primary)]">
                  {rel.title}
                </h3>
                <p className="mt-1.5 text-xs text-[var(--color-text-muted)]">
                  {rel.shortDescription}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)]">
                  Learn more <ArrowRightIcon className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <CallToAction />
    </WebsiteLayout>
  );
}
