import type { MetadataRoute } from 'next';
import { BLOG_DATA, PORTFOLIO_DATA, SERVICES_DATA } from '@/data/websiteData';

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://drpits.com';

export default function sitemap(): MetadataRoute.Sitemap {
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
    changeFrequency: 'weekly' as const,
    priority: route === '' ? 1 : 0.8,
  }));

  const serviceRoutes = SERVICES_DATA.map((s) => ({
    url: `${BASE_URL}/services/${s.slug}`,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  const portfolioRoutes = PORTFOLIO_DATA.map((p) => ({
    url: `${BASE_URL}/portfolio/${p.slug}`,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  const blogRoutes = BLOG_DATA.map((b) => ({
    url: `${BASE_URL}/blog/${b.slug}`,
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...serviceRoutes, ...portfolioRoutes, ...blogRoutes];
}
