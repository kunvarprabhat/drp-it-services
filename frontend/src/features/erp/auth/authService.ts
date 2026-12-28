import { erpFetch } from '../api/erpClient.ts';
import { tokenStore } from './tokenStore.ts';
import type {
  ApiEnvelope,
  AuthMe,
  ChangePasswordPayload,
  LoginCredentials,
  TokenPair,
} from './types.ts';
import type { ErpBranchOption } from '../types.ts';

export function validateLoginInput(email: string, password: string): string | null {
  const cleanedEmail = email.trim();
  if (!cleanedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
    return 'Please enter a valid work email address.';
  }
  if (!password || password.length < 1) {
    return 'Please enter your password.';
  }
  return null;
}

export async function loginRequest(credentials: LoginCredentials): Promise<AuthMe> {
  const res = await erpFetch<ApiEnvelope<TokenPair>>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: credentials.email.trim(),
      password: credentials.password,
    }),
    skipAuth: true,
  });
  tokenStore.setTokens(res.data.access_token, res.data.refresh_token);
  try {
    return await fetchMeRequest();
  } catch (err) {
    tokenStore.clear();
    throw err;
  }
}

export async function fetchMeRequest(): Promise<AuthMe> {
  const res = await erpFetch<ApiEnvelope<AuthMe>>('/auth/me', {
    method: 'GET',
  });
  return res.data;
}

export async function logoutRequest(): Promise<void> {
  const refreshToken = tokenStore.getRefreshToken();
  try {
    if (tokenStore.getAccessToken()) {
      await erpFetch<ApiEnvelope<null>>('/auth/logout', {
        method: 'POST',
        body: JSON.stringify(refreshToken ? { refresh_token: refreshToken } : {}),
        suppressErrorToast: true,
      });
    }
  } finally {
    tokenStore.clear();
  }
}

export async function changePasswordRequest(
  payload: ChangePasswordPayload
): Promise<void> {
  await erpFetch<ApiEnvelope<null>>('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  tokenStore.clear();
}

interface BranchListApiPayload {
  items: Array<{
    id: string;
    code: string;
    name: string;
    is_head_office: boolean;
  }>;
}

export async function fetchAuthorizedBranches(): Promise<ErpBranchOption[]> {
  const res = await erpFetch<ApiEnvelope<BranchListApiPayload>>(
    '/branches?page=1&page_size=100&active_only=true',
    { method: 'GET' }
  );
  return res.data.items.map((b) => ({
    id: b.id,
    code: b.code,
    name: b.name,
    isHeadOffice: b.is_head_office,
  }));
}
