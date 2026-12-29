import { erpFetch } from '@/features/erp/api/erpClient';
import { API_BASE_URL } from '@/lib/api/httpClient';
import { tokenStore } from '@/features/erp/auth/tokenStore';
import type { ApiEnvelope } from '@/features/erp/auth/types';

export type EmailBlockType =
  | 'heading'
  | 'paragraph'
  | 'rich_text'
  | 'image'
  | 'company_logo'
  | 'button'
  | 'divider'
  | 'spacer'
  | 'two_column'
  | 'social_links'
  | 'header'
  | 'footer'
  | 'custom_html';

export interface EmailBlock {
  id: string;
  type: EmailBlockType;
  content?: string;
  label?: string;
  url?: string;
  alt?: string;
  left?: string;
  right?: string;
  align?: 'left' | 'center' | 'right';
  color?: string;
  bg_color?: string;
  font_size?: number;
  padding?: number;
  height?: number;
  width?: number;
}

export interface EmailBrandSettings {
  id: string;
  company_name: string;
  logo_url: string | null;
  primary_color: string;
  secondary_color: string;
  background_color: string;
  default_font: string;
  footer_text: string | null;
  website_url: string | null;
  support_email: string | null;
  support_phone: string | null;
  social_links: Record<string, string>;
  updated_at: string;
}

export interface EmailCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_system: boolean;
}

export interface EmailVariableDef {
  name: string;
  description: string;
  example: string;
  categories: string[];
}

export interface EmailTemplate {
  id: string;
  name: string;
  slug: string;
  category: string;
  subject: string;
  preheader: string | null;
  description: string | null;
  builder_content_json: EmailBlock[];
  rendered_html: string;
  plain_text: string;
  status: 'draft' | 'published' | 'archived';
  is_system_template: boolean;
  current_version: number;
  brand_overrides: Record<string, unknown> | null;
  published_subject: string | null;
  published_html: string | null;
  published_plain_text: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EmailTemplateVersion {
  id: string;
  template_id: string;
  version_number: number;
  subject: string;
  rendered_html: string;
  plain_text: string;
  created_at: string;
  created_by: string | null;
}

export interface EmailContact {
  id: string;
  first_name: string;
  last_name: string | null;
  email: string;
  mobile: string | null;
  company_name: string | null;
  contact_type: string;
  source: string;
  status: 'active' | 'archived';
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface InternalRecipient {
  source_type: string;
  source_id: string;
  name: string;
  email: string;
  employee_code: string;
  branch_id: string;
  is_active: boolean;
}

export interface EmailGroup {
  id: string;
  name: string;
  description: string | null;
  status: string;
  member_count: number;
}

export interface EmailTag {
  id: string;
  name: string;
  color: string;
  description: string | null;
}

export interface EmailSuppression {
  id: string;
  email: string;
  suppression_type: string;
  reason: string | null;
  source: string;
  created_at: string;
}

export interface EmailSegment {
  id: string;
  name: string;
  description: string | null;
  filters: Record<string, string>;
}

export const emailApi = {
  getBrandSettings: () =>
    erpFetch<ApiEnvelope<EmailBrandSettings>>('/email/brand-settings').then((r) => r.data),
  updateBrandSettings: (payload: Partial<EmailBrandSettings>) =>
    erpFetch<ApiEnvelope<EmailBrandSettings>>('/email/brand-settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }).then((r) => r.data),
  listCategories: () =>
    erpFetch<ApiEnvelope<EmailCategory[]>>('/email/categories').then((r) => r.data),
  createCategory: (payload: { name: string; description?: string }) =>
    erpFetch<ApiEnvelope<EmailCategory>>('/email/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then((r) => r.data),
  seedDefaults: () =>
    erpFetch<
      ApiEnvelope<{
        providers_created: number;
        categories_created: number;
        templates_created: number;
        templates_preserved: number;
      }>
    >('/email/seed-defaults', { method: 'POST' }).then((r) => r.data),
  listEventMappings: () =>
    erpFetch<ApiEnvelope<EmailEventMappingItem[]>>('/email/event-mappings').then(
      (r) => r.data
    ),
  updateEventMapping: (eventName: string, payload: { template_id: string; is_enabled: boolean }) =>
    erpFetch<ApiEnvelope<EmailEventMappingItem>>(
      `/email/event-mappings/${encodeURIComponent(eventName)}`,
      { method: 'PUT', body: JSON.stringify(payload) }
    ).then((r) => r.data),
  resetEventMapping: (eventName: string) =>
    erpFetch<ApiEnvelope<EmailEventMappingItem>>(
      `/email/event-mappings/${encodeURIComponent(eventName)}`,
      { method: 'DELETE' }
    ).then((r) => r.data),
  exportRecipients: async (format: 'csv' | 'xlsx', search?: string) => {
    const q = new URLSearchParams({ format });
    if (search) q.set('search', search);
    const token = tokenStore.getAccessToken();
    const res = await fetch(`${API_BASE_URL}/email/recipients/export?${q.toString()}`, {
      method: 'GET',
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) {
      throw new Error(`Export failed (${res.status}).`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `email_recipients.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  listVariables: (category: string) =>
    erpFetch<ApiEnvelope<EmailVariableDef[]>>(
      `/email/variables?category=${encodeURIComponent(category)}`
    ).then((r) => r.data),
  listTemplates: (params: { search?: string; category?: string; status?: string } = {}) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.category) q.set('category', params.category);
    if (params.status) q.set('status', params.status);
    const qs = q.toString();
    return erpFetch<ApiEnvelope<EmailTemplate[]>>(
      `/email/templates${qs ? `?${qs}` : ''}`
    ).then((r) => r.data);
  },
  createTemplate: (payload: {
    name: string;
    category: string;
    subject: string;
    preheader?: string;
    builder_content_json: EmailBlock[];
  }) =>
    erpFetch<ApiEnvelope<EmailTemplate>>('/email/templates', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then((r) => r.data),
  updateTemplate: (
    id: string,
    payload: Partial<{
      name: string;
      category: string;
      subject: string;
      preheader: string;
      builder_content_json: EmailBlock[];
    }>
  ) =>
    erpFetch<ApiEnvelope<EmailTemplate>>(`/email/templates/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }).then((r) => r.data),
  duplicateTemplate: (id: string) =>
    erpFetch<ApiEnvelope<EmailTemplate>>(`/email/templates/${id}/duplicate`, {
      method: 'POST',
    }).then((r) => r.data),
  archiveTemplate: (id: string) =>
    erpFetch<ApiEnvelope<EmailTemplate>>(`/email/templates/${id}/archive`, {
      method: 'POST',
    }).then((r) => r.data),
  publishTemplate: (id: string) =>
    erpFetch<ApiEnvelope<EmailTemplate>>(`/email/templates/${id}/publish`, {
      method: 'POST',
    }).then((r) => r.data),
  previewTemplate: (id: string, context?: Record<string, string>) =>
    erpFetch<ApiEnvelope<{ subject: string; html: string; plain_text: string }>>(
      `/email/templates/${id}/preview`,
      { method: 'POST', body: JSON.stringify({ context }) }
    ).then((r) => r.data),
  testSendTemplate: (id: string, recipient_email: string) =>
    erpFetch<ApiEnvelope<{ success: boolean; provider: string; message_id: string }>>(
      `/email/templates/${id}/test-send`,
      { method: 'POST', body: JSON.stringify({ recipient_email }) }
    ).then((r) => r.data),
  listVersions: (id: string) =>
    erpFetch<ApiEnvelope<EmailTemplateVersion[]>>(`/email/templates/${id}/versions`).then(
      (r) => r.data
    ),
  restoreVersion: (id: string, versionId: string) =>
    erpFetch<ApiEnvelope<EmailTemplate>>(
      `/email/templates/${id}/versions/${versionId}/restore`,
      { method: 'POST' }
    ).then((r) => r.data),
  listRecipients: (params: { search?: string; contact_type?: string } = {}) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.contact_type) q.set('contact_type', params.contact_type);
    const qs = q.toString();
    return erpFetch<ApiEnvelope<{ items: EmailContact[]; total: number }>>(
      `/email/recipients${qs ? `?${qs}` : ''}`
    ).then((r) => r.data);
  },
  listInternalRecipients: (search?: string) => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return erpFetch<ApiEnvelope<{ items: InternalRecipient[]; total: number }>>(
      `/email/recipients/internal${qs}`
    ).then((r) => r.data);
  },
  createRecipient: (payload: {
    first_name: string;
    last_name?: string;
    email: string;
    mobile?: string;
    company_name?: string;
    contact_type?: string;
  }) =>
    erpFetch<ApiEnvelope<EmailContact>>('/email/recipients', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then((r) => r.data),
  archiveRecipient: (id: string) =>
    erpFetch<ApiEnvelope<EmailContact>>(`/email/recipients/${id}/archive`, {
      method: 'POST',
    }).then((r) => r.data),
  restoreRecipient: (id: string) =>
    erpFetch<ApiEnvelope<EmailContact>>(`/email/recipients/${id}/restore`, {
      method: 'POST',
    }).then((r) => r.data),
  updateConsent: (id: string, status: 'unknown' | 'subscribed' | 'unsubscribed') =>
    erpFetch<ApiEnvelope<unknown>>(`/email/recipients/${id}/consent`, {
      method: 'PUT',
      body: JSON.stringify({ marketing_consent_status: status }),
    }).then((r) => r.data),
  listGroups: () => erpFetch<ApiEnvelope<EmailGroup[]>>('/email/groups').then((r) => r.data),
  createGroup: (payload: { name: string; description?: string }) =>
    erpFetch<ApiEnvelope<EmailGroup>>('/email/groups', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then((r) => r.data),
  listTags: () => erpFetch<ApiEnvelope<EmailTag[]>>('/email/tags').then((r) => r.data),
  createTag: (payload: { name: string; color: string; description?: string }) =>
    erpFetch<ApiEnvelope<EmailTag>>('/email/tags', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then((r) => r.data),
  listSegments: () =>
    erpFetch<ApiEnvelope<EmailSegment[]>>('/email/segments').then((r) => r.data),
  createSegment: (payload: { name: string; description?: string; filters: Record<string, string> }) =>
    erpFetch<ApiEnvelope<EmailSegment>>('/email/segments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then((r) => r.data),
  listSuppressions: () =>
    erpFetch<ApiEnvelope<EmailSuppression[]>>('/email/suppressions').then((r) => r.data),
  addSuppression: (payload: { email: string; suppression_type: string; reason?: string }) =>
    erpFetch<ApiEnvelope<EmailSuppression>>('/email/suppressions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then((r) => r.data),
  deleteSuppression: (id: string) =>
    erpFetch<ApiEnvelope<{ deleted: boolean }>>(`/email/suppressions/${id}`, {
      method: 'DELETE',
    }).then((r) => r.data),
  listProviders: () =>
    erpFetch<ApiEnvelope<EmailProvider[]>>('/email/providers').then((r) => r.data),
  createProvider: (payload: EmailProviderCreatePayload) =>
    erpFetch<ApiEnvelope<EmailProvider>>('/email/providers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then((r) => r.data),
  updateProvider: (id: string, payload: Partial<EmailProviderCreatePayload>) =>
    erpFetch<ApiEnvelope<EmailProvider>>(`/email/providers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }).then((r) => r.data),
  updateProviderCredentials: (id: string, password: string) =>
    erpFetch<ApiEnvelope<EmailProvider>>(`/email/providers/${id}/credentials`, {
      method: 'PUT',
      body: JSON.stringify({ password }),
    }).then((r) => r.data),
  activateProvider: (id: string) =>
    erpFetch<ApiEnvelope<EmailProvider>>(`/email/providers/${id}/activate`, {
      method: 'POST',
    }).then((r) => r.data),
  deactivateProvider: (id: string) =>
    erpFetch<ApiEnvelope<EmailProvider>>(`/email/providers/${id}/deactivate`, {
      method: 'POST',
    }).then((r) => r.data),
  testProviderConnection: (id: string) =>
    erpFetch<ApiEnvelope<{ ok: boolean; message: string }>>(
      `/email/providers/${id}/test-connection`,
      { method: 'POST' }
    ).then((r) => r.data),
  deleteProvider: (id: string) =>
    erpFetch<ApiEnvelope<{ deleted: boolean }>>(`/email/providers/${id}`, {
      method: 'DELETE',
    }).then((r) => r.data),
  previewComposeRecipients: (payload: {
    emails: string[];
    contact_ids: string[];
    group_ids: string[];
    is_marketing: boolean;
  }) =>
    erpFetch<
      ApiEnvelope<{
        selected_unique: number;
        eligible: number;
        excluded_consent: number;
        suppressed: number;
        invalid: number;
      }>
    >('/email/compose/preview-recipients', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then((r) => r.data),
  queueComposeEmail: (payload: {
    template_id: string;
    recipient_email: string;
    is_marketing: boolean;
    idempotency_key?: string;
  }) =>
    erpFetch<ApiEnvelope<{ id: string; status: string; template_version_number: number | null }>>(
      '/email/compose/queue',
      { method: 'POST', body: JSON.stringify(payload) }
    ).then((r) => r.data),
  listDeliveries: () =>
    erpFetch<ApiEnvelope<EmailDelivery[]>>('/email/deliveries').then((r) => r.data),
  retryDelivery: (id: string) =>
    erpFetch<ApiEnvelope<EmailDelivery>>(`/email/deliveries/${id}/retry`, {
      method: 'POST',
    }).then((r) => r.data),
  processQueueNow: (batchSize = 50) =>
    erpFetch<
      ApiEnvelope<{ processed: number; sent: number; failed: number; suppressed: number }>
    >(`/email/deliveries/process-queue-now?batch_size=${batchSize}`, {
      method: 'POST',
    }).then((r) => r.data),
  getDashboard: () =>
    erpFetch<ApiEnvelope<EmailDashboardMetrics>>('/email/dashboard').then((r) => r.data),
  previewImportCsv: async (file: File) => {
    const body = new FormData();
    body.append('file', file);
    return erpFetch<ApiEnvelope<EmailImportPreview>>('/email/recipients/import/preview', {
      method: 'POST',
      body,
    }).then((r) => r.data);
  },
  importRecipientsCsv: async (file: File) => {
    const body = new FormData();
    body.append('file', file);
    return erpFetch<ApiEnvelope<EmailImportSummary>>('/email/recipients/import', {
      method: 'POST',
      body,
    }).then((r) => r.data);
  },
};

export interface EmailEventMappingItem {
  event: string;
  default_slug: string;
  template_slug: string;
  template_id: string | null;
  is_enabled: boolean;
  is_overridden: boolean;
}

export interface EmailImportPreview {
  total_rows: number;
  valid_rows: number;
  duplicate_rows: number;
  failed_rows: number;
  sample_rows: { first_name: string; email: string }[];
  invalid_details: { row: number; email: string; error: string }[];
  duplicate_emails: string[];
}

export interface EmailImportSummary {
  total_rows: number;
  valid_rows: number;
  imported_rows: number;
  duplicate_rows: number;
  failed_rows: number;
}

export interface EmailDelivery {
  id: string;
  idempotency_key: string;
  template_id: string | null;
  template_version_number: number | null;
  subject_snapshot: string;
  recipient_email: string;
  provider_message_id: string | null;
  status: string;
  attempt_count: number;
  error_details: string | null;
  created_at: string;
}

export interface EmailDashboardMetrics {
  total_providers: number;
  active_provider: string | null;
  total_templates: number;
  published_templates: number;
  total_external_contacts: number;
  internal_recipient_count: number;
  total_groups: number;
  total_segments: number;
  queued_emails: number;
  sent_emails: number;
  failed_emails: number;
  suppressed_emails: number;
}

export interface EmailProvider {
  id: string;
  name: string;
  provider_type: 'gmail_smtp' | 'generic_smtp';
  smtp_host: string;
  smtp_port: number;
  encryption_mode: string;
  username: string;
  has_credentials: boolean;
  from_email: string;
  from_name: string;
  reply_to: string | null;
  timeout_seconds: number;
  daily_limit: number;
  hourly_limit: number;
  is_active: boolean;
  is_default: boolean;
}

export interface EmailProviderCreatePayload {
  name: string;
  provider_type: 'gmail_smtp' | 'generic_smtp';
  smtp_host: string;
  smtp_port: number;
  encryption_mode: string;
  username: string;
  password?: string;
  from_email: string;
  from_name: string;
  reply_to?: string;
  timeout_seconds?: number;
  daily_limit?: number;
  hourly_limit?: number;
  is_default?: boolean;
}
