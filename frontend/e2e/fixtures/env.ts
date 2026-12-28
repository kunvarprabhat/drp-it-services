export const E2E_BASE_URL = process.env.E2E_BASE_URL || 'http://127.0.0.1:3000';
export const E2E_API_URL = process.env.E2E_API_URL || 'http://127.0.0.1:8000/api/v1';

export const E2E_ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || '';
export const E2E_ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || '';

export const E2E_STAFF_EMAIL = process.env.E2E_STAFF_EMAIL || '';
export const E2E_STAFF_PASSWORD = process.env.E2E_STAFF_PASSWORD || '';

export const E2E_ALLOW_MUTATIONS = process.env.E2E_ALLOW_MUTATIONS === 'true';

export function hasAdminCredentials(): boolean {
  return Boolean(E2E_ADMIN_EMAIL && E2E_ADMIN_PASSWORD);
}

export function hasStaffCredentials(): boolean {
  return Boolean(E2E_STAFF_EMAIL && E2E_STAFF_PASSWORD);
}

export function isLocalApiUrl(url = E2E_API_URL): boolean {
  return url.includes('127.0.0.1') || url.includes('localhost');
}

export function canRunMutations(): boolean {
  return E2E_ALLOW_MUTATIONS && hasAdminCredentials() && isLocalApiUrl();
}
