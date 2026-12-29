'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import ErpActionButton from '@/features/erp/components/ErpActionButton';
import ErpExportButtons from '@/features/erp/components/ErpExportButtons';
import {
  emailApi,
  type EmailProvider,
  type EmailProviderCreatePayload,
} from '@/features/erp/emails/api/emailApi';
import { useAuth } from '@/features/erp/auth/AuthContext';

const INITIAL_FORM: EmailProviderCreatePayload = {
  name: 'Gmail SMTP',
  provider_type: 'gmail_smtp',
  smtp_host: 'smtp.gmail.com',
  smtp_port: 587,
  encryption_mode: 'STARTTLS',
  username: '',
  password: '',
  from_email: '',
  from_name: 'DRP IT Services',
  daily_limit: 500,
  hourly_limit: 100,
  is_default: false,
};

export default function EmailProvidersPage() {
  const { user } = useAuth();
  const canManage = Boolean(user?.is_company_admin || user?.permissions.includes('emails:manage'));

  const [providers, setProviders] = useState<EmailProvider[]>([]);
  const [form, setForm] = useState<EmailProviderCreatePayload>(INITIAL_FORM);
  const [credentialTarget, setCredentialTarget] = useState<string | null>(null);
  const [editProvider, setEditProvider] = useState<EmailProvider | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const [message, setMessage] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setProviders(await emailApi.listProviders());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load providers.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    emailApi
      .listProviders()
      .then((rows) => {
        if (active) setProviders(rows);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load providers.');
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async () => {
    setError(null);
    setMessage(null);
    try {
      await emailApi.createProvider(form);
      setForm(INITIAL_FORM);
      setMessage('Provider added.');
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create provider.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Email Providers</h1>
        <p className="text-sm text-slate-500">
          Configure Gmail SMTP or generic SMTP relays with encrypted credentials stored in PostgreSQL.
        </p>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <p className="font-semibold">Gmail App Password Setup</p>
        <p className="mt-1">
          Google 2-Step Verification is required. Generate an App Password in your Google Account
          settings and enter it only through the secure <strong>Secret</strong> form below. Never
          paste your App Password into source code, GitHub, or chat.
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

      {canManage && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Add SMTP Provider</h2>
          <div className="grid gap-3 md:grid-cols-3">
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Provider Name"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={form.provider_type}
              onChange={(e) =>
                setForm({
                  ...form,
                  provider_type: e.target.value as 'gmail_smtp' | 'generic_smtp',
                })
              }
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="gmail_smtp">Gmail SMTP</option>
              <option value="generic_smtp">Generic SMTP</option>
            </select>
            <input
              value={form.smtp_host}
              onChange={(e) => setForm({ ...form, smtp_host: e.target.value })}
              placeholder="smtp.gmail.com"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              value={form.smtp_port}
              onChange={(e) => setForm({ ...form, smtp_port: Number(e.target.value) })}
              placeholder="587"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={form.encryption_mode}
              onChange={(e) => setForm({ ...form, encryption_mode: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="STARTTLS">STARTTLS</option>
              <option value="SSL">SSL</option>
              <option value="NONE">NONE</option>
            </select>
            <input
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="SMTP Username"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="password"
              autoComplete="new-password"
              value={form.password ?? ''}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="App Password (encrypted at rest)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              value={form.from_email}
              onChange={(e) => setForm({ ...form, from_email: e.target.value })}
              placeholder="From Email"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              value={form.from_name}
              onChange={(e) => setForm({ ...form, from_name: e.target.value })}
              placeholder="From Name"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="mt-3 flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(form.is_default)}
                onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
              />
              Set as default active provider
            </label>
            <button
              type="button"
              onClick={handleCreate}
              className="rounded-lg bg-[#e8533d] px-4 py-2 text-sm font-semibold text-white"
            >
              Add Provider
            </button>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        {providers.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">No providers configured yet.</p>
        ) : (
          <div className="space-y-2 overflow-x-auto">
            <div className="flex justify-end">
              <ErpExportButtons tableRef={tableRef} title="Email Providers" />
            </div>
            <table ref={tableRef} className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="w-16 whitespace-nowrap px-3 py-2.5 text-center">Sr. No.</th>
                  <th className="px-3 py-2.5">Name</th>
                  <th className="px-3 py-2.5">Host</th>
                  <th className="px-3 py-2.5">From</th>
                  <th className="px-3 py-2.5">Credentials</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {providers.map((p, index) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 text-center font-mono text-xs tabular-nums text-slate-500">
                      {index + 1}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-900">
                      {p.name}
                      {p.is_default && (
                        <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                          DEFAULT
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      {p.smtp_host}:{p.smtp_port} ({p.encryption_mode})
                    </td>
                    <td className="px-3 py-2.5 text-xs">{p.from_email}</td>
                    <td className="px-3 py-2.5 text-xs">{p.has_credentials ? 'Encrypted' : 'Not set'}</td>
                    <td className="px-3 py-2.5 text-xs">{p.is_active ? 'Active' : 'Inactive'}</td>
                    <td className="px-3 py-2.5 text-right text-xs">
                      {canManage && (
                        <div className="flex items-center justify-end gap-1.5">
                          <ErpActionButton
                            icon="test"
                            label="Test Connection"
                            variant="primary"
                            onClick={() => {
                              void (async () => {
                                setError(null);
                                setMessage(null);
                                try {
                                  const res = await emailApi.testProviderConnection(p.id);
                                  if (res.ok) {
                                    setMessage(res.message);
                                  } else {
                                    setError(res.message);
                                  }
                                } catch (err) {
                                  setError(
                                    err instanceof Error
                                      ? err.message
                                      : 'SMTP connection test failed.'
                                  );
                                }
                              })();
                            }}
                          />
                          <ErpActionButton
                            icon="edit"
                            label="Edit Provider"
                            onClick={() => setEditProvider({ ...p })}
                          />
                          <ErpActionButton
                            icon="secret"
                            label="Update Password / Secret"
                            variant="warning"
                            onClick={() => {
                              setCredentialTarget(p.id);
                              setNewPassword('');
                            }}
                          />
                          {!p.is_default && (
                            <ErpActionButton
                              icon="default"
                              label="Set as Default Provider"
                              variant="success"
                              onClick={() => {
                                void (async () => {
                                  setError(null);
                                  try {
                                    await emailApi.activateProvider(p.id);
                                    setMessage(`${p.name} set as default provider.`);
                                    await reload();
                                  } catch (err) {
                                    setError(
                                      err instanceof Error
                                        ? err.message
                                        : 'Failed to activate provider.'
                                    );
                                  }
                                })();
                              }}
                            />
                          )}
                          {!p.is_default && (
                            <ErpActionButton
                              icon="delete"
                              label="Delete Provider"
                              variant="danger"
                              onClick={() => {
                                void (async () => {
                                  setError(null);
                                  try {
                                    await emailApi.deleteProvider(p.id);
                                    setMessage(`${p.name} deleted.`);
                                    await reload();
                                  } catch (err) {
                                    setError(
                                      err instanceof Error
                                        ? err.message
                                        : 'Failed to delete provider.'
                                    );
                                  }
                                })();
                              }}
                            />
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editProvider && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-slate-900">
            Edit Provider — {editProvider.name}
          </h3>
          <p className="mb-3 text-xs text-slate-500">
            Updating non-secret fields preserves the existing encrypted password untouched.
          </p>
          <div className="grid gap-3 md:grid-cols-3">
            <input
              value={editProvider.name}
              onChange={(e) => setEditProvider({ ...editProvider, name: e.target.value })}
              placeholder="Name"
              className="rounded border border-slate-300 px-3 py-1.5 text-sm"
            />
            <input
              value={editProvider.smtp_host}
              onChange={(e) => setEditProvider({ ...editProvider, smtp_host: e.target.value })}
              placeholder="SMTP Host"
              className="rounded border border-slate-300 px-3 py-1.5 text-sm"
            />
            <input
              type="number"
              value={editProvider.smtp_port}
              onChange={(e) =>
                setEditProvider({ ...editProvider, smtp_port: Number(e.target.value) })
              }
              placeholder="Port"
              className="rounded border border-slate-300 px-3 py-1.5 text-sm"
            />
            <select
              value={editProvider.encryption_mode}
              onChange={(e) =>
                setEditProvider({ ...editProvider, encryption_mode: e.target.value })
              }
              className="rounded border border-slate-300 px-3 py-1.5 text-sm"
            >
              <option value="STARTTLS">STARTTLS</option>
              <option value="SSL">SSL</option>
              <option value="NONE">NONE</option>
            </select>
            <input
              value={editProvider.username}
              onChange={(e) => setEditProvider({ ...editProvider, username: e.target.value })}
              placeholder="Username"
              className="rounded border border-slate-300 px-3 py-1.5 text-sm"
            />
            <input
              value={editProvider.from_name}
              onChange={(e) => setEditProvider({ ...editProvider, from_name: e.target.value })}
              placeholder="From Name"
              className="rounded border border-slate-300 px-3 py-1.5 text-sm"
            />
            <input
              value={editProvider.from_email}
              onChange={(e) => setEditProvider({ ...editProvider, from_email: e.target.value })}
              placeholder="From Email"
              className="rounded border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={async () => {
                setError(null);
                try {
                  await emailApi.updateProvider(editProvider.id, {
                    name: editProvider.name,
                    smtp_host: editProvider.smtp_host,
                    smtp_port: editProvider.smtp_port,
                    encryption_mode: editProvider.encryption_mode,
                    username: editProvider.username,
                    from_name: editProvider.from_name,
                    from_email: editProvider.from_email,
                  });
                  setEditProvider(null);
                  setMessage('Provider updated (existing secret preserved).');
                  await reload();
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Update failed.');
                }
              }}
              className="rounded bg-[#263238] px-3 py-1.5 text-sm font-medium text-white"
            >
              Save Changes
            </button>
            <button
              type="button"
              onClick={() => setEditProvider(null)}
              className="rounded border border-slate-300 px-3 py-1.5 text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {credentialTarget && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-2 text-sm font-semibold">Update Encrypted App Password</h3>
          <div className="flex gap-2">
            <input
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New App Password"
              className="flex-1 rounded border border-slate-300 px-3 py-1.5 text-sm"
            />
            <button
              type="button"
              onClick={async () => {
                if (!newPassword) return;
                await emailApi.updateProviderCredentials(credentialTarget, newPassword);
                setCredentialTarget(null);
                setNewPassword('');
                setMessage('Credentials rotated and encrypted.');
                await reload();
              }}
              className="rounded bg-[#263238] px-3 py-1.5 text-sm text-white"
            >
              Save Secret
            </button>
            <button
              type="button"
              onClick={() => setCredentialTarget(null)}
              className="rounded border border-slate-300 px-3 py-1.5 text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
