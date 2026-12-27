import { API_BASE_URL, fetchWithRetry } from '@/lib/api/httpClient';

export interface ContactInquiryPayload {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  service: string;
  budget?: string;
  message: string;
}

export async function submitInquiry(
  payload: ContactInquiryPayload
): Promise<{ success: boolean; message: string; id?: string }> {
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
