import { cacheLife, cacheTag } from 'next/cache';
import {
  PORTFOLIO_DATA,
  PRICING_DATA,
  SERVICES_DATA,
} from '@/data/websiteData';
import { fetchWithRetry } from '@/lib/api/httpClient';
import type { PortfolioItem, PricingTier, ServiceItem } from '@/types/website';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api/v1';

async function fetchCatalog<T>(
  endpoint: string,
  fallback: T,
  tag: string
): Promise<{ data: T; fromApi: boolean }> {
  'use cache';
  cacheTag(tag);
  cacheLife('hours');

  try {
    const json = await fetchWithRetry<{ data?: T }>(`${API_BASE_URL}${endpoint}`, {
      timeoutMs: 3000,
      retries: 1,
    });
    if (json.data !== undefined) {
      return { data: json.data, fromApi: true };
    }
    return { data: fallback, fromApi: false };
  } catch {
    return { data: fallback, fromApi: false };
  }
}

export async function getCachedServices(): Promise<{
  services: ServiceItem[];
  fromApi: boolean;
}> {
  const res = await fetchCatalog<ServiceItem[]>(
    '/services',
    SERVICES_DATA,
    'services'
  );
  return { services: res.data, fromApi: res.fromApi };
}

export async function getCachedPortfolio(): Promise<PortfolioItem[]> {
  const res = await fetchCatalog<PortfolioItem[]>(
    '/portfolio',
    PORTFOLIO_DATA,
    'portfolio'
  );
  return res.data;
}

export async function getCachedPricing(): Promise<PricingTier[]> {
  const res = await fetchCatalog<PricingTier[]>(
    '/pricing',
    PRICING_DATA,
    'pricing'
  );
  return res.data;
}
