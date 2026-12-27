import SectionGridBackdrop from '@/components/ui/SectionGridBackdrop';
import {
  SectionReveal,
  StaggerGroup,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Discovery',
    desc: 'We understand your business goals, user workflows, and technical constraints before writing a single line of code.',
  },
  {
    step: '02',
    title: 'Planning',
    desc: 'Clear system architecture, milestone roadmap, and sprint deliverables with transparent timelines.',
  },
  {
    step: '03',
    title: 'UI/UX Design',
    desc: 'Clean, accessible wireframes and brand-aligned interfaces focused on clarity and conversion.',
  },
  {
    step: '04',
    title: 'Development',
    desc: 'Modular TypeScript, React, Next.js, and Node.js engineering with weekly progress demos.',
  },
  {
    step: '05',
    title: 'Testing',
    desc: 'Automated unit checks, responsive verification, security review, and performance optimization.',
  },
  {
    step: '06',
    title: 'Deployment & Support',
    desc: 'Zero-downtime cloud launch, monitoring, documentation handover, and ongoing SLA support.',
  },
];

export default function WorkProcess() {
  return (
    <section id="process" className="relative scroll-mt-20 overflow-hidden border-t border-slate-200 bg-slate-50 py-12 sm:py-16 lg:py-24">
      <SectionGridBackdrop subtle />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#2b7bba]">
            Our Work Process
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            From Idea to Production in 6 Structured Steps
          </h2>
          <p className="mt-3 text-base text-slate-600">
            A predictable engineering workflow designed to eliminate surprises and deliver on schedule.
          </p>
        </SectionReveal>

        <StaggerGroup className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PROCESS_STEPS.map((item) => (
            <StaggerItem key={item.step} className="flex">
              <div className="hover-lift w-full rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#263238] text-xs font-bold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}
