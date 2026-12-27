import type { Metadata } from 'next';
import BlogDetailsPage from '@/features/blog/pages/BlogDetailsPage';
import { BLOG_DATA } from '@/data/websiteData';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = BLOG_DATA.find((item) => item.slug === slug);
  if (!post) return { title: 'Article Not Found' };
  return {
    title: post.title,
    description: post.excerpt,
  };
}

export function generateStaticParams() {
  return BLOG_DATA.map((post) => ({ slug: post.slug }));
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <BlogDetailsPage slug={slug} />;
}
