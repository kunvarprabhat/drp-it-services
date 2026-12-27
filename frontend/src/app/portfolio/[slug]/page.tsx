import type { Metadata } from 'next';
import ProjectDetailsPage from '@/features/portfolio/pages/ProjectDetailsPage';
import { PORTFOLIO_DATA } from '@/data/websiteData';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = PORTFOLIO_DATA.find((item) => item.slug === slug);
  if (!project) return { title: 'Project Not Found' };
  return {
    title: project.title,
    description: project.summary,
  };
}

export function generateStaticParams() {
  return PORTFOLIO_DATA.map((project) => ({ slug: project.slug }));
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProjectDetailsPage slug={slug} />;
}
