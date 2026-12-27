import {
  getCachedPortfolio,
  getCachedPricing,
  getCachedServices,
} from '@/lib/api/cachedCatalog';
import { fetchWithRetry } from '@/lib/api/httpClient';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export async function fetchServices() {
  return getCachedServices();
}

export async function fetchPortfolio() {
  return getCachedPortfolio();
}

export async function fetchPricing() {
  return getCachedPricing();
}

export async function submitContactForm(payload: {
  name: string;
  email: string;
  phone?: string;
  service: string;
  budget?: string;
  message: string;
}): Promise<{ success: boolean; message: string; id?: string }> {
  const data = await fetchWithRetry<{
    message: string;
    data?: { id?: string };
  }>(`${API_BASE_URL}/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    timeoutMs: 8000,
    retries: 1,
  });

  return {
    success: true,
    message: data.message,
    id: data.data?.id,
  };
}

export async function subscribeNewsletter(
  email: string
): Promise<{ success: boolean; message: string }> {
  const data = await fetchWithRetry<{ message: string }>(
    `${API_BASE_URL}/newsletter`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
      timeoutMs: 8000,
      retries: 1,
    }
  );
  return { success: true, message: data.message };
}
