import type { Metadata } from 'next';
import ServiceDetailsPage from '@/features/services/pages/ServiceDetailsPage';
import { SERVICES_DATA } from '@/data/websiteData';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = SERVICES_DATA.find((item) => item.slug === slug);
  if (!service) return { title: 'Service Not Found' };
  return {
    title: service.title,
    description: service.shortDescription,
  };
}

export function generateStaticParams() {
  return SERVICES_DATA.map((service) => ({ slug: service.slug }));
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ServiceDetailsPage slug={slug} />;
}
