'use client';

import { useEffect, useState } from 'react';
import {
  emailApi,
  type EmailGroup,
  type EmailTemplate,
} from '@/features/erp/emails/api/emailApi';
import { useAuth } from '@/features/erp/auth/AuthContext';

export default function EmailComposePage() {
  const { user } = useAuth();
  const canSend = Boolean(user?.is_company_admin || user?.permissions.includes('emails:send'));

  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [groups, setGroups] = useState<EmailGroup[]>([]);
  const [templateId, setTemplateId] = useState('');
  const [directEmails, setDirectEmails] = useState('');
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [isMarketing, setIsMarketing] = useState(true);
  const [confirmed, setConfirmed] = useState(false);
  const [eligibility, setEligibility] = useState<{
    selected_unique: number;
    eligible: number;
    excluded_consent: number;
    suppressed: number;
    invalid: number;
  } | null>(null);
  const [preview, setPreview] = useState<{ subject: string; html: string; plain_text: string } | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([emailApi.listTemplates({ status: 'published' }), emailApi.listGroups()])
      .then(([tpls, grps]) => {
        if (!active) return;
        setTemplates(tpls);
        setGroups(grps);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load compose data.');
      });
    return () => {
      active = false;
    };
  }, []);

  const parsedEmails = directEmails
    .split(/[,;\n]+/)
    .map((e) => e.trim())
    .filter(Boolean);

  const handleCheck = async () => {
    setError(null);
    setMessage(null);
    try {
      const res = await emailApi.previewComposeRecipients({
        emails: parsedEmails,
        contact_ids: [],
        group_ids: selectedGroups,
        is_marketing: isMarketing,
      });
      setEligibility(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Eligibility check failed.');
    }
  };

  const handlePreview = async () => {
    if (!templateId) return;
    setError(null);
    try {
      setPreview(await emailApi.previewTemplate(templateId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Template preview failed.');
    }
  };

  const handleQueue = async () => {
    if (!canSend || !confirmed || !templateId || parsedEmails.length === 0) return;
    setError(null);
    setMessage(null);
    try {
      const results = await Promise.all(
        parsedEmails.map((email) =>
          emailApi.queueComposeEmail({
            template_id: templateId,
            recipient_email: email,
            is_marketing: isMarketing,
          })
        )
      );
      setMessage(
        `Processed ${results.length} recipient(s). Version locked: v${results[0]?.template_version_number ?? '?'}.`
      );
      setConfirmed(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Queue failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Compose Email</h1>
        <p className="text-sm text-slate-500">
          Select a published template, verify consent & suppression, preview, and explicitly confirm sending.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </div>
      )}

      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Published Template
            </label>
            <select
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">Select published template...</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} (v{t.current_version})
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={isMarketing}
                onChange={(e) => setIsMarketing(e.target.checked)}
              />
              Marketing email (enforce marketing consent & unsubscribe)
            </label>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Recipient Emails (comma or newline separated)
          </label>
          <textarea
            rows={3}
            value={directEmails}
            onChange={(e) => setDirectEmails(e.target.value)}
            placeholder="alice@example.com, bob@example.com"
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
        </div>

        {groups.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-semibold text-slate-600">Include Groups</p>
            <div className="flex flex-wrap gap-2">
              {groups.map((g) => {
                const checked = selectedGroups.includes(g.id);
                return (
                  <label
                    key={g.id}
                    className="flex items-center gap-1.5 rounded border border-slate-200 px-2.5 py-1 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedGroups((prev) =>
                          checked ? prev.filter((id) => id !== g.id) : [...prev, g.id]
                        )
                      }
                    />
                    {g.name} ({g.member_count})
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCheck}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium"
          >
            Check Eligibility
          </button>
          <button
            type="button"
            onClick={handlePreview}
            disabled={!templateId}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium disabled:opacity-50"
          >
            Preview Template
          </button>
        </div>

        {eligibility && (
          <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-xs md:grid-cols-5">
            <div>
              <span className="text-slate-500">Selected Unique</span>
              <p className="text-base font-bold text-slate-900">{eligibility.selected_unique}</p>
            </div>
            <div>
              <span className="text-slate-500">Eligible</span>
              <p className="text-base font-bold text-emerald-700">{eligibility.eligible}</p>
            </div>
            <div>
              <span className="text-slate-500">Missing Consent</span>
              <p className="text-base font-bold text-amber-700">{eligibility.excluded_consent}</p>
            </div>
            <div>
              <span className="text-slate-500">Suppressed</span>
              <p className="text-base font-bold text-red-700">{eligibility.suppressed}</p>
            </div>
            <div>
              <span className="text-slate-500">Invalid</span>
              <p className="text-base font-bold text-slate-700">{eligibility.invalid}</p>
            </div>
          </div>
        )}

        {canSend && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              I confirm the recipients, template version, and consent policy above.
            </label>
            <button
              type="button"
              disabled={!confirmed || !templateId || parsedEmails.length === 0}
              onClick={handleQueue}
              className="rounded-lg bg-[#e8533d] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Queue Email
            </button>
          </div>
        )}
      </div>

      {preview && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-2 text-sm font-semibold">Preview: {preview.subject}</h2>
          <iframe
            title="Compose Preview"
            sandbox=""
            srcDoc={preview.html}
            className="h-80 w-full rounded border border-slate-200"
          />
        </div>
      )}
    </div>
  );
}
