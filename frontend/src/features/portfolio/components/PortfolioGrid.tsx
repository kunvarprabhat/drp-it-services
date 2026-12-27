'use client';

import { useState } from 'react';
import type { PortfolioItem } from '@/types/website';
import ProjectCard from '@/features/home/components/ProjectCard';
import ProjectCategoryFilter from '@/features/portfolio/components/ProjectCategoryFilter';

export default function PortfolioGrid({
  projects,
}: {
  projects: PortfolioItem[];
}) {
  const categories = ['All', ...Array.from(new Set(projects.map((p) => p.category)))];
  const [selected, setSelected] = useState('All');

  const filtered =
    selected === 'All' ? projects : projects.filter((p) => p.category === selected);

  return (
    <section id="portfolio" className="bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#2b7bba]">
            Sample Case Studies (Demo Showcase)
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Featured Solutions &amp; Client Impact
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Filter by category to explore how DRP IT Services architects scalable platforms.
          </p>
        </div>

        <ProjectCategoryFilter
          categories={categories}
          selected={selected}
          onSelect={setSelected}
        />

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {filtered.map((project, idx) => (
            <ProjectCard key={project.id} project={project} index={idx} />
          ))}
        </div>
      </div>
    </section>
  );
}
