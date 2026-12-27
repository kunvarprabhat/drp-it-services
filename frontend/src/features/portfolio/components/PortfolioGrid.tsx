'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRightIcon, LayersIcon } from '@/components/Icons';
import ArchitectureDiagram from '@/features/portfolio/components/ArchitectureDiagram';
import CaseStudyModal from '@/features/portfolio/components/CaseStudyModal';
import ProjectCategoryFilter from '@/features/portfolio/components/ProjectCategoryFilter';
import SectionGridBackdrop from '@/components/ui/SectionGridBackdrop';
import type { PortfolioItem } from '@/types/website';
import { WEBSITE_ROUTES } from '@/routes/routes';

const FILTER_TABS = [
  'All',
  'Enterprise ERP & Portals',
  'Healthcare & Labs',
  'E-Commerce & Payments',
  'AI & WhatsApp Automation',
] as const;

export default function PortfolioGrid({
  projects,
}: {
  projects: PortfolioItem[];
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [expandedArch, setExpandedArch] = useState<Record<string, boolean>>({});
  const [activeProject, setActiveProject] = useState<PortfolioItem | null>(null);

  const filtered =
    selectedCategory === 'All'
      ? projects
      : projects.filter((p) => p.filterCategory === selectedCategory);

  function toggleArchitecture(id: string) {
    setExpandedArch((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <section
      id="portfolio"
      className="relative overflow-hidden bg-[var(--color-surface)] py-12 sm:py-16 lg:py-24"
    >
      <SectionGridBackdrop />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-secondary-dark)]">
            Interactive Solution Catalog
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[var(--color-text)] sm:text-4xl">
            Featured Blueprints &amp; Reference Architectures
          </h2>
          <p className="mt-3 text-base text-[var(--color-text-muted)]">
            Filter by industry or expand any card&apos;s inline architecture diagram before requesting a tailored build.
          </p>
        </div>

        <ProjectCategoryFilter
          categories={[...FILTER_TABS]}
          selected={selectedCategory}
          onSelect={setSelectedCategory}
        />

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project, idx) => {
            const showArch = Boolean(expandedArch[project.id]);
            return (
              <article
                key={project.id}
                className="hover-lift group flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-white p-6 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-[#3b8fd4]/10 px-2.5 py-1 text-[11px] font-semibold text-[#2a7ab8]">
                      {project.filterCategory}
                    </span>
                    <span className="text-xs font-bold text-slate-400">
                      0{idx + 1}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-bold leading-snug text-[var(--color-text)] transition-colors group-hover:text-[var(--color-primary)]">
                    <Link href={WEBSITE_ROUTES.projectDetails(project.slug)}>
                      {project.title}
                    </Link>
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-[var(--color-text-muted)]">
                    {project.client}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--color-text-muted)]">
                    {project.summary}
                  </p>

                  <div className="mt-4 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-800">
                    Outcome: {project.impact}
                  </div>

                  {showArch && (
                    <div className="popover-enter mt-4">
                      <ArchitectureDiagram
                        nodes={project.architecture}
                        title={project.title}
                      />
                    </div>
                  )}
                </div>

                <div className="mt-5 space-y-4 border-t border-[var(--color-border)] pt-4">
                  <div className="flex flex-wrap gap-1.5">
                    {project.stack.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-text)]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                    <button
                      type="button"
                      onClick={() => toggleArchitecture(project.id)}
                      aria-expanded={showArch}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--color-border-strong)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] transition hover:bg-[var(--color-surface-subtle)] sm:min-h-[36px]"
                    >
                      <LayersIcon className="h-3.5 w-3.5 text-[var(--color-secondary-dark)]" />
                      <span>{showArch ? 'Hide Architecture' : 'View Architecture'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveProject(project)}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--color-primary-hover)] sm:min-h-[36px]"
                    >
                      <span>Inspect Blueprint</span>
                      <ArrowRightIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <CaseStudyModal
        project={activeProject}
        onClose={() => setActiveProject(null)}
      />
    </section>
  );
}
