import { API_BASE_URL } from '@/services/websiteService';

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
  const res = await fetch(`${API_BASE_URL}/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Failed to submit inquiry.');
  }
  return {
    success: true,
    message: data.message,
    id: data.data?.id,
  };
}
