import Link from 'next/link';
import { notFound } from 'next/navigation';
import WebsiteLayout from '@/layouts/WebsiteLayout';
import CallToAction from '@/components/CallToAction';
import ProjectDetails from '@/features/portfolio/components/ProjectDetails';
import { PORTFOLIO_DATA } from '@/data/websiteData';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function ProjectDetailsPage({ slug }: { slug: string }) {
  const project = PORTFOLIO_DATA.find((item) => item.slug === slug);
  if (!project) notFound();

  return (
    <WebsiteLayout>
      <section className="border-b border-slate-200 bg-slate-50 py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Link
            href={WEBSITE_ROUTES.portfolio}
            className="text-sm font-semibold text-[#2b7bba] hover:underline"
          >
            ← Back to Portfolio
          </Link>
          <div className="mt-4">
            <span className="rounded-md bg-[#3b8fd4]/10 px-3 py-1 text-xs font-semibold text-[#2a7ab8]">
              {project.category}
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            {project.title}
          </h1>
          <p className="mt-2 text-sm font-semibold text-slate-500">
            Client: {project.client}
          </p>
          <p className="mt-4 text-lg leading-relaxed text-slate-600">{project.summary}</p>
        </div>
      </section>

      <section className="bg-white py-12 sm:py-16 lg:py-24">
        <ProjectDetails project={project} />
      </section>

      <CallToAction />
    </WebsiteLayout>
  );
}
