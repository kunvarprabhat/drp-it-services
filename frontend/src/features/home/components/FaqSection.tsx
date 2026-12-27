import JsonLd from '@/components/JsonLd';
import Accordion, { type AccordionItem } from '@/components/ui/Accordion';
import SectionGridBackdrop from '@/components/ui/SectionGridBackdrop';
import { SectionReveal } from '@/components/motion/MotionPrimitives';

const FAQ_ITEMS: AccordionItem[] = [
  {
    id: 'source-code-ownership',
    question: 'Do we get 100% source code ownership and IP rights?',
    answer:
      'Yes. Upon completion of the agreed milestones and final payment, 100% of the custom source code, repository access, documentation, and intellectual property rights are transferred directly to your organization.',
  },
  {
    id: 'payment-milestones-gst',
    question: 'How do payment milestones and GST invoicing work?',
    answer:
      'Every project is split into transparent milestone-based stages (typically Discovery/Design, Core Development, Testing, and Final Handover). We provide formal Statements of Work (SOW) and compliant GST invoices for every payment tranche.',
  },
  {
    id: 'post-launch-support-sla',
    question: 'What post-launch support and SLA coverage do you provide?',
    answer:
      'Every launch includes a complimentary warranty window for bug fixes and stabilization (30–90 days depending on plan). For ongoing operations, we offer dedicated monthly SLA retainers covering security updates, uptime monitoring, backups, and feature enhancements.',
  },
  {
    id: 'timeline-sprint-demos',
    question: 'What is your typical delivery timeline and demo process?',
    answer:
      'Company websites typically launch in 2–3 weeks, while custom web apps and enterprise portals range from 4–10 weeks. You receive weekly sprint demos on a staging link so you can review progress, request feedback, and track delivery continuously.',
  },
];

export default function FaqSection() {
  return (
    <section
      id="faq"
      className="relative overflow-hidden border-t border-[var(--color-border)] bg-[var(--color-surface)] py-10 sm:py-12 lg:py-14"
    >
      <SectionGridBackdrop />
      <JsonLd
        schema={{
          type: 'FAQPage',
          items: FAQ_ITEMS.map(({ question, answer }) => ({ question, answer })),
        }}
      />
      <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <SectionReveal className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-secondary-dark)]">
            Frequently Asked Questions
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[var(--color-text)] sm:text-4xl">
            Clear Answers Before We Start
          </h2>
          <p className="mt-3 text-sm text-[var(--color-text-muted)] sm:text-base">
            Everything you need to know about ownership, billing, support, and delivery.
          </p>
        </SectionReveal>

        <SectionReveal delay={0.08} className="mt-10">
          <Accordion items={FAQ_ITEMS} />
        </SectionReveal>
      </div>
    </section>
  );
}
