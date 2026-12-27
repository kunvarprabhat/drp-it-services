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
    <article className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-6 transition duration-200 hover:-translate-y-0.5 hover:border-[#3b8fd4]/50 hover:bg-white hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-lg bg-[#3b8fd4]/10 px-2.5 py-1 text-xs font-semibold text-[#2a7ab8]">
            {project.category}
          </span>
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

        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          {project.summary}
        </p>

        <div className="mt-4 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
          Outcome: {project.impact}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-1.5 border-t border-slate-200/80 pt-4">
        {project.stack.map((tech) => (
          <span
            key={tech}
            className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200"
          >
            {tech}
          </span>
        ))}
      </div>
    </article>
  );
}
