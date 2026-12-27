import type { MetadataRoute } from 'next';
import { BLOG_DATA, PORTFOLIO_DATA, SERVICES_DATA } from '@/data/websiteData';

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://drpits.com';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date('2026-12-27T00:00:00Z');

  const staticRoutes = [
    '',
    '/about-us',
    '/services',
    '/portfolio',
    '/industries',
    '/careers',
    '/blog',
    '/contact-us',
    '/privacy-policy',
    '/terms-and-conditions',
  ].map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified,
    changeFrequency: 'weekly' as const,
    priority: route === '' ? 1 : 0.8,
  }));

  const serviceRoutes = SERVICES_DATA.map((s) => ({
    url: `${BASE_URL}/services/${s.slug}`,
    lastModified,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  const portfolioRoutes = PORTFOLIO_DATA.map((p) => ({
    url: `${BASE_URL}/portfolio/${p.slug}`,
    lastModified,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  const blogRoutes = BLOG_DATA.map((b) => ({
    url: `${BASE_URL}/blog/${b.slug}`,
    lastModified,
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...serviceRoutes, ...portfolioRoutes, ...blogRoutes];
}
