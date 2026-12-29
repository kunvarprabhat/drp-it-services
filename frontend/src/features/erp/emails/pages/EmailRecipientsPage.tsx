'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import ErpFileUpload from '@/features/erp/components/ErpFileUpload';
import ErpActionButton from '@/features/erp/components/ErpActionButton';
import ErpExportButtons from '@/features/erp/components/ErpExportButtons';
import {
  emailApi,
  type EmailContact,
  type EmailGroup,
  type EmailImportPreview,
  type EmailImportSummary,
  type EmailSegment,
  type EmailSuppression,
  type EmailTag,
  type InternalRecipient,
} from '@/features/erp/emails/api/emailApi';
import { useAuth } from '@/features/erp/auth/AuthContext';

type TabId =
  | 'all'
  | 'external'
  | 'internal'
  | 'groups'
  | 'tags'
  | 'segments'
  | 'import'
  | 'suppressions';

export default function EmailRecipientsPage() {
  const { user } = useAuth();
  const canManage = Boolean(user?.is_company_admin || user?.permissions.includes('emails:manage'));
  const canExport = Boolean(user?.is_company_admin || user?.permissions.includes('emails:export'));

  const [tab, setTab] = useState<TabId>('all');
  const [search, setSearch] = useState('');
  const [contacts, setContacts] = useState<EmailContact[]>([]);
  const [internal, setInternal] = useState<InternalRecipient[]>([]);
  const [groups, setGroups] = useState<EmailGroup[]>([]);
  const [tags, setTags] = useState<EmailTag[]>([]);
  const [segments, setSegments] = useState<EmailSegment[]>([]);
  const [suppressions, setSuppressions] = useState<EmailSuppression[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const allTableRef = useRef<HTMLTableElement>(null);
  const externalTableRef = useRef<HTMLTableElement>(null);
  const internalTableRef = useRef<HTMLTableElement>(null);
  const suppressionsTableRef = useRef<HTMLTableElement>(null);

  // Quick-add forms
  const [newContact, setNewContact] = useState({ first_name: '', last_name: '', email: '', company_name: '' });
  const [newGroupName, setNewGroupName] = useState('');
  const [newTagName, setNewTagName] = useState('');
  const [newSegName, setNewSegName] = useState('');
  const [newSegType, setNewSegType] = useState('');
  const [segEstimate, setSegEstimate] = useState<number | null>(null);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<EmailImportPreview | null>(null);
  const [importSummary, setImportSummary] = useState<EmailImportSummary | null>(null);
  const [newSupEmail, setNewSupEmail] = useState('');

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [extRes, intRes, grps, tgs, segs, sups] = await Promise.all([
        emailApi.listRecipients({ search: search || undefined }),
        emailApi.listInternalRecipients(search || undefined),
        emailApi.listGroups(),
        emailApi.listTags(),
        emailApi.listSegments(),
        emailApi.listSuppressions(),
      ]);
      setContacts(extRes.items);
      setInternal(intRes.items);
      setGroups(grps);
      setTags(tgs);
      setSegments(segs);
      setSuppressions(sups);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load recipients.');
    }
  }, [search]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const [extRes, intRes, grps, tgs, segs, sups] = await Promise.all([
          emailApi.listRecipients({ search: search || undefined }),
          emailApi.listInternalRecipients(search || undefined),
          emailApi.listGroups(),
          emailApi.listTags(),
          emailApi.listSegments(),
          emailApi.listSuppressions(),
        ]);
        if (!active) return;
        setContacts(extRes.items);
        setInternal(intRes.items);
        setGroups(grps);
        setTags(tgs);
        setSegments(segs);
        setSuppressions(sups);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load recipients.');
        }
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Email Recipients</h1>
          <p className="text-sm text-slate-500">
            Manage internal ERP recipients, external contacts, groups, tags, segments, consent, and suppressions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search recipients..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          {canExport && (
            <>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await emailApi.exportRecipients('csv', search || undefined);
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'CSV export failed.');
                  }
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
              >
                Export CSV
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await emailApi.exportRecipients('xlsx', search || undefined);
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'XLSX export failed.');
                  }
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
              >
                Export XLSX
              </button>
            </>
          )}
        </div>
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

      <div className="flex flex-wrap gap-1 border-b border-slate-200">
        {(
          [
            ['all', 'All Contacts'],
            ['internal', 'Internal Recipients'],
            ['external', 'External Contacts'],
            ['groups', 'Groups'],
            ['tags', 'Tags'],
            ['segments', 'Segments'],
            ['import', 'Import CSV'],
            ['suppressions', 'Suppression List'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`border-b-2 px-4 py-2 text-sm font-medium ${
              tab === id
                ? 'border-[#e8533d] text-[#e8533d]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'all' && (
        <div className="space-y-2 overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex justify-end">
            <ErpExportButtons
              tableRef={allTableRef}
              title="All Email Contacts"
              disabled={internal.length + contacts.length === 0}
            />
          </div>
          <table ref={allTableRef} className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="w-16 whitespace-nowrap px-3 py-2.5 text-center">Sr. No.</th>
                <th className="px-3 py-2.5">Name</th>
                <th className="px-3 py-2.5">Email</th>
                <th className="px-3 py-2.5">Origin</th>
                <th className="px-3 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {internal.map((item, index) => (
                <tr key={`int-${item.source_id}`} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 text-center font-mono text-xs tabular-nums text-slate-500">
                    {index + 1}
                  </td>
                  <td className="px-3 py-2.5 font-medium">{item.name}</td>
                  <td className="px-3 py-2.5">{item.email}</td>
                  <td className="px-3 py-2.5 capitalize">Internal ({item.source_type})</td>
                  <td className="px-3 py-2.5">Active</td>
                </tr>
              ))}
              {contacts.map((c, index) => (
                <tr key={`ext-${c.id}`} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 text-center font-mono text-xs tabular-nums text-slate-500">
                    {internal.length + index + 1}
                  </td>
                  <td className="px-3 py-2.5 font-medium">
                    {c.first_name} {c.last_name ?? ''}
                  </td>
                  <td className="px-3 py-2.5">{c.email}</td>
                  <td className="px-3 py-2.5">External</td>
                  <td className="px-3 py-2.5 capitalize">{c.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'external' && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          {canManage && (
            <div className="grid gap-2 md:grid-cols-5">
              <input
                value={newContact.first_name}
                onChange={(e) => setNewContact({ ...newContact, first_name: e.target.value })}
                placeholder="First name"
                className="rounded border border-slate-300 px-2.5 py-1.5 text-sm"
              />
              <input
                value={newContact.last_name}
                onChange={(e) => setNewContact({ ...newContact, last_name: e.target.value })}
                placeholder="Last name"
                className="rounded border border-slate-300 px-2.5 py-1.5 text-sm"
              />
              <input
                value={newContact.email}
                onChange={(e) => setNewContact({ ...newContact, email: e.target.value })}
                placeholder="Email"
                className="rounded border border-slate-300 px-2.5 py-1.5 text-sm"
              />
              <input
                value={newContact.company_name}
                onChange={(e) => setNewContact({ ...newContact, company_name: e.target.value })}
                placeholder="Company"
                className="rounded border border-slate-300 px-2.5 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={async () => {
                  try {
                    await emailApi.createRecipient(newContact);
                    setNewContact({ first_name: '', last_name: '', email: '', company_name: '' });
                    setMessage('Contact added.');
                    await loadData();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Failed to add contact.');
                  }
                }}
                className="rounded bg-[#e8533d] px-3 py-1.5 text-sm font-medium text-white"
              >
                Add Contact
              </button>
            </div>
          )}
          <div className="space-y-2 overflow-x-auto">
            <div className="flex justify-end">
              <ErpExportButtons
                tableRef={externalTableRef}
                title="External Email Contacts"
                disabled={contacts.length === 0}
              />
            </div>
            <table ref={externalTableRef} className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="w-16 whitespace-nowrap px-3 py-2.5 text-center">Sr. No.</th>
                  <th className="px-3 py-2.5">Name</th>
                  <th className="px-3 py-2.5">Email</th>
                  <th className="px-3 py-2.5">Company</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {contacts.map((c, index) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 text-center font-mono text-xs tabular-nums text-slate-500">
                      {index + 1}
                    </td>
                    <td className="px-3 py-2.5 font-medium">
                      {c.first_name} {c.last_name ?? ''}
                    </td>
                    <td className="px-3 py-2.5">{c.email}</td>
                    <td className="px-3 py-2.5">{c.company_name ?? '—'}</td>
                    <td className="px-3 py-2.5 capitalize">{c.status}</td>
                    <td className="px-3 py-2.5 text-right text-xs">
                      {canManage && (
                        <div className="flex items-center justify-end gap-1.5">
                          <ErpActionButton
                            icon="subscribe"
                            label="Subscribe Contact"
                            variant="success"
                            onClick={() => {
                              void (async () => {
                                await emailApi.updateConsent(c.id, 'subscribed');
                                setMessage(`Subscribed ${c.email}.`);
                              })();
                            }}
                          />
                          {c.status === 'active' ? (
                            <ErpActionButton
                              icon="archive"
                              label="Archive Contact"
                              variant="danger"
                              onClick={() => {
                                void (async () => {
                                  await emailApi.archiveRecipient(c.id);
                                  await loadData();
                                })();
                              }}
                            />
                          ) : (
                            <ErpActionButton
                              icon="reactivate"
                              label="Restore Contact"
                              variant="primary"
                              onClick={() => {
                                void (async () => {
                                  await emailApi.restoreRecipient(c.id);
                                  await loadData();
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
        </div>
      )}

      {tab === 'internal' && (
        <div className="space-y-2 overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex justify-end">
            <ErpExportButtons
              tableRef={internalTableRef}
              title="Internal Email Recipients"
              disabled={internal.length === 0}
            />
          </div>
          <table ref={internalTableRef} className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="w-16 whitespace-nowrap px-3 py-2.5 text-center">Sr. No.</th>
                <th className="px-3 py-2.5">Employee Code</th>
                <th className="px-3 py-2.5">Name</th>
                <th className="px-3 py-2.5">Email</th>
                <th className="px-3 py-2.5">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {internal.map((item, index) => (
                <tr key={item.source_id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 text-center font-mono text-xs tabular-nums text-slate-500">
                    {index + 1}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-xs">{item.employee_code}</td>
                  <td className="px-3 py-2.5">{item.name}</td>
                  <td className="px-3 py-2.5">{item.email}</td>
                  <td className="px-3 py-2.5 capitalize">{item.source_type}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'groups' && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          {canManage && (
            <div className="flex gap-2">
              <input
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="New group name"
                className="rounded border border-slate-300 px-3 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!newGroupName.trim()) return;
                  await emailApi.createGroup({ name: newGroupName.trim() });
                  setNewGroupName('');
                  await loadData();
                }}
                className="rounded bg-[#263238] px-3 py-1.5 text-sm text-white"
              >
                Create Group
              </button>
            </div>
          )}
          <div className="grid gap-3 md:grid-cols-3">
            {groups.map((g) => (
              <div key={g.id} className="rounded-lg border border-slate-200 p-3">
                <p className="font-semibold text-slate-900">{g.name}</p>
                <p className="text-xs text-slate-500">{g.member_count} members</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'tags' && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          {canManage && (
            <div className="flex gap-2">
              <input
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                placeholder="New tag name"
                className="rounded border border-slate-300 px-3 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!newTagName.trim()) return;
                  await emailApi.createTag({ name: newTagName.trim(), color: '#e8533d' });
                  setNewTagName('');
                  await loadData();
                }}
                className="rounded bg-[#263238] px-3 py-1.5 text-sm text-white"
              >
                Create Tag
              </button>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <span
                key={t.id}
                className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-800"
              >
                {t.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {tab === 'segments' && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          {canManage && (
            <div className="flex flex-wrap gap-2">
              <input
                value={newSegName}
                onChange={(e) => setNewSegName(e.target.value)}
                placeholder="Segment name"
                className="rounded border border-slate-300 px-3 py-1.5 text-sm"
              />
              <select
                value={newSegType}
                onChange={(e) => setNewSegType(e.target.value)}
                className="rounded border border-slate-300 px-3 py-1.5 text-sm"
              >
                <option value="">All contact types</option>
                <option value="external">External</option>
                <option value="lead">Lead</option>
                <option value="customer">Customer</option>
              </select>
              <button
                type="button"
                onClick={async () => {
                  const filters: Record<string, string> = {};
                  if (newSegType) filters.contact_type = newSegType;
                  const est = await emailApi.listRecipients(filters);
                  setSegEstimate(est.total);
                }}
                className="rounded border border-slate-300 px-3 py-1.5 text-sm"
              >
                Estimate Count
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!newSegName.trim()) return;
                  const filters: Record<string, string> = {};
                  if (newSegType) filters.contact_type = newSegType;
                  await emailApi.createSegment({ name: newSegName.trim(), filters });
                  setNewSegName('');
                  setSegEstimate(null);
                  setMessage('Segment created.');
                  await loadData();
                }}
                className="rounded bg-[#263238] px-3 py-1.5 text-sm text-white"
              >
                Create Segment
              </button>
            </div>
          )}
          {segEstimate !== null && (
            <p className="text-xs font-medium text-slate-700">
              Estimated matching contacts: {segEstimate}
            </p>
          )}
          {segments.length === 0 ? (
            <p className="text-sm text-slate-500">No dynamic segments created yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {segments.map((s) => (
                <li key={s.id} className="rounded border border-slate-200 p-3">
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-xs text-slate-500">{JSON.stringify(s.filters)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === 'import' && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-600">
            Upload a CSV file (max 5 MB, 5,000 rows). Duplicates are skipped and imported contacts do
            not automatically receive marketing consent.
          </p>
          {canManage ? (
            <div className="space-y-3">
              <div className="max-w-lg">
                <ErpFileUpload
                  acceptPreset="spreadsheet"
                  selectedFile={importFile}
                  buttonLabel="Click to upload CSV / Excel or drag & drop"
                  hint="CSV, XLS, or XLSX (max 5 MB recommended)"
                  maxSizeBytes={5 * 1024 * 1024}
                  onError={(msg) => setError(msg)}
                  onFileSelect={(file) => {
                    setError(null);
                    setImportFile(file);
                    setImportPreview(null);
                    setImportSummary(null);
                  }}
                  onClear={() => {
                    setImportFile(null);
                    setImportPreview(null);
                    setImportSummary(null);
                  }}
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!importFile}
                onClick={async () => {
                  if (!importFile) return;
                  setError(null);
                  try {
                    setImportPreview(await emailApi.previewImportCsv(importFile));
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Preview failed.');
                  }
                }}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium disabled:opacity-50"
              >
                Preview CSV
              </button>
              <button
                type="button"
                disabled={!importFile || !importPreview}
                onClick={async () => {
                  if (!importFile) return;
                  setError(null);
                  try {
                    const summary = await emailApi.importRecipientsCsv(importFile);
                    setImportSummary(summary);
                    setMessage(`Imported ${summary.imported_rows} contact(s).`);
                    await loadData();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Import failed.');
                  }
                }}
                className="rounded-lg bg-[#e8533d] px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                Confirm Import
              </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">You do not have permission to import contacts.</p>
          )}
          {importPreview && (
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-xs md:grid-cols-4">
              <div>
                <span className="text-slate-500">Total Rows</span>
                <p className="text-base font-bold">{importPreview.total_rows}</p>
              </div>
              <div>
                <span className="text-slate-500">Valid Rows</span>
                <p className="text-base font-bold text-emerald-700">{importPreview.valid_rows}</p>
              </div>
              <div>
                <span className="text-slate-500">Duplicates (Skip)</span>
                <p className="text-base font-bold text-amber-700">{importPreview.duplicate_rows}</p>
              </div>
              <div>
                <span className="text-slate-500">Invalid Rows</span>
                <p className="text-base font-bold text-red-700">{importPreview.failed_rows}</p>
              </div>
            </div>
          )}
          {importSummary && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              Import Complete: {importSummary.imported_rows} imported, {importSummary.duplicate_rows}{' '}
              duplicates skipped, {importSummary.failed_rows} failed.
            </div>
          )}
        </div>
      )}

      {tab === 'suppressions' && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          {canManage && (
            <div className="flex gap-2">
              <input
                value={newSupEmail}
                onChange={(e) => setNewSupEmail(e.target.value)}
                placeholder="Suppress email..."
                className="rounded border border-slate-300 px-3 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!newSupEmail.trim()) return;
                  await emailApi.addSuppression({
                    email: newSupEmail.trim(),
                    suppression_type: 'manual',
                    reason: 'Manual ERP suppression',
                  });
                  setNewSupEmail('');
                  await loadData();
                }}
                className="rounded bg-red-600 px-3 py-1.5 text-sm text-white"
              >
                Add Suppression
              </button>
            </div>
          )}
          <div className="space-y-2 overflow-x-auto">
            <div className="flex justify-end">
              <ErpExportButtons
                tableRef={suppressionsTableRef}
                title="Email Suppression List"
                disabled={suppressions.length === 0}
              />
            </div>
            <table ref={suppressionsTableRef} className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="w-16 whitespace-nowrap px-3 py-2.5 text-center">Sr. No.</th>
                  <th className="px-3 py-2.5">Email</th>
                  <th className="px-3 py-2.5">Type</th>
                  <th className="px-3 py-2.5">Source</th>
                  <th className="px-3 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {suppressions.map((s, index) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 text-center font-mono text-xs tabular-nums text-slate-500">
                      {index + 1}
                    </td>
                    <td className="px-3 py-2.5">{s.email}</td>
                    <td className="px-3 py-2.5 capitalize">{s.suppression_type}</td>
                    <td className="px-3 py-2.5">{s.source}</td>
                    <td className="px-3 py-2.5 text-right text-xs">
                      {canManage && (
                        <div className="flex items-center justify-end">
                          <ErpActionButton
                            icon="delete"
                            label="Remove Suppression"
                            variant="danger"
                            onClick={() => {
                              void (async () => {
                                await emailApi.deleteSuppression(s.id);
                                await loadData();
                              })();
                            }}
                          />
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
