import {
  SectionReveal,
  StaggerGroup,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';

const TECH_GROUPS = [
  {
    group: 'Frontend',
    items: ['Next.js & React', 'Angular', 'TypeScript', 'Tailwind CSS'],
  },
  {
    group: 'Backend & Enterprise',
    items: ['.NET Web API', 'Node.js & Express', 'MS SQL Server', 'PostgreSQL'],
  },
  {
    group: 'Cloud & DevOps',
    items: ['AWS & Docker', 'CI/CD Pipelines', 'Linux & Nginx'],
  },
  {
    group: 'Integrations',
    items: ['WhatsApp API', 'CRM & Webhooks', 'Razorpay & Stripe'],
  },
];

export default function TechnologyStack() {
  return (
    <section className="relative overflow-hidden border-y border-[var(--color-border)] py-7 sm:py-8 lg:py-10">
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-secondary-dark)]">
            Technology Stack
          </p>
          <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-[var(--color-text)]">
            Proven Tools We Build With
          </h2>
          <p className="mt-2 text-sm text-[var(--color-text-muted)]">
            Modern web frameworks paired with enterprise-grade .NET, SQL, and cloud infrastructure.
          </p>
        </SectionReveal>

        <StaggerGroup className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {TECH_GROUPS.map((category) => (
            <StaggerItem key={category.group} className="flex">
              <div className="hover-lift w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink)]">
                  {category.group}
                </h3>
                <div className="mt-4 flex flex-wrap gap-2">
                  {category.items.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] transition-colors duration-200 hover:border-[var(--color-secondary)]/60 hover:text-[var(--color-secondary-dark)]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}
