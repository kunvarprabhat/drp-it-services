import type { PortfolioItem } from '@/types/website';

export default function ProjectDetails({ project }: { project: PortfolioItem }) {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 sm:px-6 lg:px-8">
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900">The Challenge</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{project.challenge}</p>
        </div>
        <div className="rounded-xl border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900">Our Solution</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{project.solution}</p>
        </div>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6">
        <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-800">
          Measurable Impact
        </h2>
        <p className="mt-1 text-xl font-bold text-emerald-900">{project.impact}</p>
      </div>

      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
          Technology Stack
        </h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {project.stack.map((tech) => (
            <span
              key={tech}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
