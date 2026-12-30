import Image from 'next/image';
import Link from 'next/link';
import {
  SectionReveal,
  StaggerGroup,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';
import type { PortfolioItem } from '@/types/website';
import ProjectCard from '@/features/home/components/ProjectCard';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function PortfolioShowcase({
  projects,
}: {
  projects: PortfolioItem[];
}) {
  const liveClients = projects.filter((project) => project.logo && project.liveUrl);

  return (
    <section id="portfolio" className="relative overflow-hidden py-7 sm:py-8 lg:py-10">
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#2b7bba]">
              Case Studies
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Featured Solutions &amp; Real Outcomes
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Production systems engineered by DRP IT Services for growing businesses across India and globally.
            </p>
          </div>
          <Link
            href={WEBSITE_ROUTES.portfolio}
            className="inline-flex items-center text-sm font-semibold text-[#e8533d] hover:text-[#d6432e]"
          >
            View all case studies →
          </Link>
        </SectionReveal>

        {liveClients.length > 0 && (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
            <p className="text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Live Client Launches
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-6 sm:gap-10">
              {liveClients.map((client) => (
                <a
                  key={client.id}
                  href={client.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={client.client}
                  className="group flex items-center gap-2.5 text-xs font-semibold text-slate-700 transition hover:text-[#2b7bba]"
                >
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white p-1 transition group-hover:border-[#3b8fd4]/50">
                    <Image
                      src={client.logo!}
                      alt={client.client}
                      fill
                      sizes="40px"
                      className="object-contain p-0.5"
                    />
                  </div>
                  <span className="hidden sm:inline">{client.client.split(' • ')[0]}</span>
                </a>
              ))}
            </div>
          </div>
        )}

        <StaggerGroup className="mt-8 grid gap-6 md:grid-cols-3">
          {projects.map((project, idx) => (
            <StaggerItem key={project.id} className="flex">
              <ProjectCard project={project} index={idx} />
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}
