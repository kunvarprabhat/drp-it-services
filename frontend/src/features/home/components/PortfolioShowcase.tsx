import Link from 'next/link';
import type { PortfolioItem } from '@/types/website';
import ProjectCard from '@/features/home/components/ProjectCard';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function PortfolioShowcase({
  projects,
}: {
  projects: PortfolioItem[];
}) {
  return (
    <section id="portfolio" className="bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#2b7bba]">
              Sample Case Studies (Demo Showcase)
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Featured Solutions &amp; Architecture
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Representative architectures engineered by DRP IT Services for growing businesses.
            </p>
          </div>
          <Link
            href={WEBSITE_ROUTES.portfolio}
            className="inline-flex items-center text-sm font-semibold text-[#e8533d] hover:text-[#d6432e]"
          >
            View all case studies →
          </Link>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {projects.map((project, idx) => (
            <ProjectCard key={project.id} project={project} index={idx} />
          ))}
        </div>
      </div>
    </section>
  );
}
