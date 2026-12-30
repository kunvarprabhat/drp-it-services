import Image from 'next/image';
import Link from 'next/link';
import type { PortfolioItem } from '@/types/website';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function ProjectCard({
  project,
  index,
}: {
  project: PortfolioItem;
  index: number;
}) {
  return (
    <article className="group flex w-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-[#3b8fd4]/50 hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            {project.logo && (
              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white p-1">
                <Image
                  src={project.logo}
                  alt={project.client}
                  fill
                  sizes="40px"
                  className="object-contain p-0.5"
                />
              </div>
            )}
            <span className="rounded-lg bg-[#3b8fd4]/10 px-2.5 py-1 text-xs font-semibold text-[#2a7ab8]">
              {project.category}
            </span>
          </div>
          <span className="text-xs font-bold text-slate-400">0{index + 1}</span>
        </div>

        <h3 className="mt-4 text-xl font-bold text-slate-900 transition group-hover:text-[#e8533d]">
          <Link href={WEBSITE_ROUTES.projectDetails(project.slug)}>
            {project.title}
          </Link>
        </h3>
        <p className="mt-1 text-xs font-semibold text-slate-500">
          {project.client}
        </p>

        {project.impactMetric && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#e8533d]/25 bg-[#e8533d]/10 px-3 py-1 text-[11px] font-bold text-[#c73c27]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e8533d]" aria-hidden="true" />
            <span>Impact: {project.impactMetric}</span>
          </div>
        )}

        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          {project.summary}
        </p>

        <div className="mt-4 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
          Result: {project.impact}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-4">
        <div className="flex flex-wrap gap-1.5">
          {project.stack.map((tech) => (
            <span
              key={tech}
              className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200"
            >
              {tech}
            </span>
          ))}
        </div>
        {project.liveUrl && (
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 text-xs font-semibold text-[#2b7bba] transition hover:text-[#e8533d] hover:underline"
          >
            Live Site ↗
          </a>
        )}
      </div>
    </article>
  );
}
