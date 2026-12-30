'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowRightIcon, CheckIcon, ShieldIcon } from '@/components/Icons';
import Dialog from '@/components/ui/Dialog';
import ArchitectureDiagram from '@/features/portfolio/components/ArchitectureDiagram';
import type { PortfolioItem } from '@/types/website';

export default function CaseStudyModal({
  project,
  onClose,
}: {
  project: PortfolioItem | null;
  onClose: () => void;
}) {
  const router = useRouter();

  function handleRequestSimilar() {
    if (!project) return;
    const detail = {
      service: project.formService,
      message: `Interested in a similar solution to: ${project.title}\nCategory: ${project.filterCategory}\nPreferred Stack: ${project.stack.join(', ')}`,
    };
    try {
      sessionStorage.setItem('drp_prefill_contact', JSON.stringify(detail));
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new CustomEvent('drp:prefill-contact', { detail }));
    onClose();
    router.push('/#contact');
  }

  return (
    <Dialog
      open={Boolean(project)}
      onClose={onClose}
      title={project?.title ?? ''}
      subtitle={project?.filterCategory}
      maxWidthClass="max-w-2xl"
    >
      {project && (
        <div className="max-h-[calc(92dvh-7rem)] space-y-5 overflow-y-auto pr-1">
          {project.logo && (
            <div className="flex items-center gap-3 rounded-xl border border-[var(--color-border)] bg-white p-3">
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white p-1">
                <Image
                  src={project.logo}
                  alt={project.client}
                  fill
                  sizes="48px"
                  className="object-contain p-0.5"
                />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">{project.client}</div>
                {project.impactMetric && (
                  <div className="text-xs font-semibold text-[#e8533d]">{project.impactMetric}</div>
                )}
              </div>
            </div>
          )}
          <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">
            {project.summary}
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink)]">
                Business Challenge
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-text-muted)]">
                {project.challenge}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink)]">
                Solution Architecture
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-text-muted)]">
                {project.solution}
              </p>
            </div>
          </div>

          <ArchitectureDiagram nodes={project.architecture} title={project.title} />

          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--color-ink)]">
              <ShieldIcon className="h-4 w-4 text-[var(--color-primary)]" />
              <span>Security &amp; Performance Highlights</span>
            </div>
            <ul className="mt-3 space-y-2 text-xs text-[var(--color-text-muted)]">
              {project.securityHighlights.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-secondary-dark)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
              Technology Stack
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {project.stack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text)]"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-[var(--color-border)] pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:gap-3">
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[#3b8fd4]/40 bg-[#3b8fd4]/10 px-4 py-2.5 text-xs font-semibold text-[#2a7ab8] transition hover:bg-[#3b8fd4]/15 sm:mr-auto sm:w-auto"
              >
                Visit Live Site ↗
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] w-full rounded-lg border border-[var(--color-border-strong)] px-4 py-2.5 text-xs font-semibold text-[var(--color-text)] transition hover:bg-[var(--color-surface-subtle)] sm:w-auto"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleRequestSimilar}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--color-primary)] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[var(--color-primary-hover)] sm:w-auto"
            >
              <span>Request Similar Solution</span>
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
