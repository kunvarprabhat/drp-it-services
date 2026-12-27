import {
  PORTFOLIO_DATA,
  PRICING_DATA,
  SERVICES_DATA,
  TESTIMONIALS_DATA,
} from '@/data/websiteData';
import type {
  PortfolioItem,
  PricingTier,
  ServiceItem,
  TestimonialItem,
} from '@/types/website';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

async function fetchWithFallback<T>(
  endpoint: string,
  fallback: T
): Promise<{ data: T; fromApi: boolean }> {
  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('API unavailable');
    const json = await res.json();
    if (json.data !== undefined) {
      return { data: json.data as T, fromApi: true };
    }
    return { data: fallback, fromApi: false };
  } catch {
    return { data: fallback, fromApi: false };
  }
}

export async function fetchServices(): Promise<{
  services: ServiceItem[];
  fromApi: boolean;
}> {
  const res = await fetchWithFallback<ServiceItem[]>('/services', SERVICES_DATA);
  return { services: res.data, fromApi: res.fromApi };
}

export async function fetchPortfolio(): Promise<PortfolioItem[]> {
  const res = await fetchWithFallback<PortfolioItem[]>('/portfolio', PORTFOLIO_DATA);
  return res.data;
}

export async function fetchTestimonials(): Promise<TestimonialItem[]> {
  const res = await fetchWithFallback<TestimonialItem[]>(
    '/testimonials',
    TESTIMONIALS_DATA
  );
  return res.data;
}

export async function fetchPricing(): Promise<PricingTier[]> {
  const res = await fetchWithFallback<PricingTier[]>('/pricing', PRICING_DATA);
  return res.data;
}

export async function submitContactForm(payload: {
  name: string;
  email: string;
  phone?: string;
  service: string;
  budget?: string;
  message: string;
}): Promise<{ success: boolean; message: string; id?: string }> {
  const res = await fetch(`${API_BASE_URL}/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to submit inquiry.');
  }
  return {
    success: true,
    message: data.message,
    id: data.data?.id,
  };
}

export async function subscribeNewsletter(
  email: string
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE_URL}/newsletter`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Subscription failed.');
  }
  return { success: true, message: data.message };
}
