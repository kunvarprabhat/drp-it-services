import type { Metadata } from 'next';
import ServiceDetailsPage from '@/features/services/pages/ServiceDetailsPage';
import { SERVICES_CATALOG } from '@/lib/services-data';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = SERVICES_CATALOG.find((item) => item.slug === slug);
  if (!service) return { title: 'Service Not Found' };
  return {
    title: service.title,
    description: service.tagline,
    openGraph: {
      title: `${service.title} | DRP IT Services`,
      description: service.overview,
      type: 'website',
    },
  };
}

export function generateStaticParams() {
  return SERVICES_CATALOG.map((service) => ({ slug: service.slug }));
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ServiceDetailsPage slug={slug} />;
}
