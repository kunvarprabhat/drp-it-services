import {
  BadgeCheckIcon,
  BuildingIcon,
  LayersIcon,
  ShieldIcon,
} from '@/components/Icons';
import {
  SectionReveal,
  StaggerGroup,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';

const TRUST_CREDENTIALS = [
  {
    title: 'Registered Private Limited IT & Software Partner',
    detail: 'Structured corporate entity built for long-term delivery.',
    icon: <BuildingIcon className="h-4 w-4 text-[var(--color-primary)]" />,
  },
  {
    title: 'MSME / Udyam & Startup India Ecosystem Ready',
    detail: 'Aligned with Indian institutional and startup standards.',
    icon: <BadgeCheckIcon className="h-4 w-4 text-[var(--color-secondary-dark)]" />,
  },
  {
    title: 'GeM & Enterprise Procurement Compliant',
    detail: 'Documentation, invoicing, and SLA-ready execution.',
    icon: <LayersIcon className="h-4 w-4 text-[var(--color-ink)]" />,
  },
  {
    title: 'Security-First Architecture',
    detail: 'OWASP best practices, SSL/TLS, and Role-Based Access.',
    icon: <ShieldIcon className="h-4 w-4 text-[var(--color-primary)]" />,
  },
];

export default function TrustComplianceStrip() {
  return (
    <section
      aria-label="Enterprise and Institutional Readiness"
      className="relative overflow-hidden border-b border-[var(--color-border)] bg-slate-50/45 py-7 sm:py-8"
    >
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink)]">
            Enterprise &amp; Institutional Readiness
          </p>
          <p className="text-xs text-[var(--color-text-muted)]">
            Built for corporate, institutional, and regulated workloads
          </p>
        </SectionReveal>

        <StaggerGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST_CREDENTIALS.map((item) => (
            <StaggerItem key={item.title} className="flex">
              <div className="hover-lift flex w-full items-start gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)]">
                  {item.icon}
                </span>
                <div>
                  <h3 className="text-xs font-bold leading-snug text-[var(--color-text)]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--color-text-muted)]">
                    {item.detail}
                  </p>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}
