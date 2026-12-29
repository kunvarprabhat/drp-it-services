'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import ErpActionButton from '@/features/erp/components/ErpActionButton';
import ErpExportButtons from '@/features/erp/components/ErpExportButtons';
import {
  emailApi,
  type EmailBlock,
  type EmailBlockType,
  type EmailBrandSettings,
  type EmailCategory,
  type EmailEventMappingItem,
  type EmailTemplate,
  type EmailTemplateVersion,
  type EmailVariableDef,
} from '@/features/erp/emails/api/emailApi';
import { useAuth } from '@/features/erp/auth/AuthContext';

const BLOCK_PALETTE: { type: EmailBlockType; label: string; defaults: Partial<EmailBlock> }[] = [
  { type: 'header', label: 'Header', defaults: { content: '{{company_name}}', align: 'left' } },
  { type: 'company_logo', label: 'Company Logo', defaults: { align: 'center', width: 160 } },
  { type: 'heading', label: 'Heading', defaults: { content: 'Welcome!', font_size: 22 } },
  { type: 'paragraph', label: 'Paragraph', defaults: { content: 'Hello {{recipient_name}},', font_size: 15 } },
  { type: 'rich_text', label: 'Rich Text', defaults: { content: '<p>Formatted <strong>content</strong>.</p>' } },
  { type: 'image', label: 'Image', defaults: { url: 'https://www.drpits.com/logo.png', alt: 'Banner', width: 520 } },
  { type: 'button', label: 'Button', defaults: { label: 'Open Portal', url: '{{login_url}}', align: 'center' } },
  { type: 'two_column', label: 'Two Column', defaults: { left: 'Left column', right: 'Right column' } },
  { type: 'social_links', label: 'Social Links', defaults: {} },
  { type: 'divider', label: 'Divider', defaults: { padding: 12 } },
  { type: 'spacer', label: 'Spacer', defaults: { height: 24 } },
  { type: 'footer', label: 'Footer', defaults: { content: '© {{company_name}}. Support: {{support_email}}' } },
  { type: 'custom_html', label: 'Custom HTML', defaults: { content: '<div>Safe HTML</div>' } },
];

export default function EmailTemplatesPage() {
  const { user } = useAuth();
  const canManage = Boolean(user?.is_company_admin || user?.permissions.includes('emails:manage'));
  const canSend = Boolean(user?.is_company_admin || user?.permissions.includes('emails:send'));

  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [categories, setCategories] = useState<EmailCategory[]>([]);
  const [variables, setVariables] = useState<EmailVariableDef[]>([]);
  const [brand, setBrand] = useState<EmailBrandSettings | null>(null);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const templatesTableRef = useRef<HTMLTableElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Editor state
  const [selected, setSelected] = useState<EmailTemplate | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('general');
  const [subject, setSubject] = useState('');
  const [preheader, setPreheader] = useState('');
  const [blocks, setBlocks] = useState<EmailBlock[]>([]);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [dragBlockType, setDragBlockType] = useState<EmailBlockType | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile' | 'html' | 'text'>('desktop');
  const [previewData, setPreviewData] = useState<{ subject: string; html: string; plain_text: string } | null>(null);
  const [versions, setVersions] = useState<EmailTemplateVersion[]>([]);
  const [showVersions, setShowVersions] = useState(false);
  const [showBrand, setShowBrand] = useState(false);
  const [showEvents, setShowEvents] = useState(false);
  const [eventMappings, setEventMappings] = useState<EmailEventMappingItem[]>([]);
  const [newSocialKey, setNewSocialKey] = useState('');
  const [newSocialUrl, setNewSocialUrl] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [testEmail, setTestEmail] = useState(user?.email ?? '');
  const [varSearch, setVarSearch] = useState('');
  const blockSeq = useRef(0);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tpls, cats, br] = await Promise.all([
        emailApi.listTemplates({
          search: search || undefined,
          category: filterCat || undefined,
          status: filterStatus || undefined,
        }),
        emailApi.listCategories(),
        emailApi.getBrandSettings(),
      ]);
      setTemplates(tpls);
      setCategories(cats);
      setBrand(br);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load email templates.');
    } finally {
      setLoading(false);
    }
  }, [search, filterCat, filterStatus]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const [tpls, cats, br] = await Promise.all([
          emailApi.listTemplates({
            search: search || undefined,
            category: filterCat || undefined,
            status: filterStatus || undefined,
          }),
          emailApi.listCategories(),
          emailApi.getBrandSettings(),
        ]);
        if (!active) return;
        setTemplates(tpls);
        setCategories(cats);
        setBrand(br);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load email templates.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [search, filterCat, filterStatus]);

  useEffect(() => {
    emailApi.listVariables(category).then(setVariables).catch(() => setVariables([]));
  }, [category]);

  const openEditor = (tpl: EmailTemplate | null) => {
    setSelected(tpl);
    setName(tpl?.name ?? 'New Template');
    setCategory(tpl?.category ?? 'general');
    setSubject(tpl?.subject ?? 'Hello {{recipient_name}}');
    setPreheader(tpl?.preheader ?? '');
    setBlocks(tpl?.builder_content_json ?? []);
    setActiveBlockId(null);
    setPreviewData(null);
    setShowVersions(false);
    setMessage(null);
  };

  const addBlock = (type: EmailBlockType) => {
    const def = BLOCK_PALETTE.find((b) => b.type === type);
    blockSeq.current += 1;
    const next: EmailBlock = {
      id: `${type}-${blockSeq.current}`,
      type,
      align: 'left',
      padding: 16,
      font_size: 15,
      color: '#1f2937',
      ...def?.defaults,
    };
    setBlocks((prev) => [...prev, next]);
    setActiveBlockId(next.id);
  };

  const moveBlock = (index: number, delta: number) => {
    setBlocks((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const duplicateBlock = (blk: EmailBlock) => {
    blockSeq.current += 1;
    const copy: EmailBlock = { ...blk, id: `${blk.type}-${blockSeq.current}` };
    setBlocks((prev) => [...prev, copy]);
    setActiveBlockId(copy.id);
  };

  const updateBlock = (id: string, patch: Partial<EmailBlock>) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const saveDraft = async () => {
    setError(null);
    setMessage(null);
    try {
      const saved = selected
        ? await emailApi.updateTemplate(selected.id, {
            name,
            category,
            subject,
            preheader,
            builder_content_json: blocks,
          })
        : await emailApi.createTemplate({
            name,
            category,
            subject,
            preheader,
            builder_content_json: blocks,
          });
      setSelected(saved);
      setMessage('Draft saved.');
      await loadList();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save draft.');
    }
  };

  const handlePublish = async () => {
    if (!selected) return;
    setError(null);
    try {
      const pub = await emailApi.publishTemplate(selected.id);
      setSelected(pub);
      setMessage(`Published version v${pub.current_version}.`);
      await loadList();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Publish failed.');
    }
  };

  const handlePreview = async () => {
    if (!selected) return;
    setError(null);
    try {
      setPreviewData(await emailApi.previewTemplate(selected.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preview failed.');
    }
  };

  const handleTestSend = async () => {
    if (!selected || !testEmail.trim()) return;
    setError(null);
    try {
      const res = await emailApi.testSendTemplate(selected.id, testEmail.trim());
      setMessage(`Test email queued via ${res.provider} (${res.message_id}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Test send failed.');
    }
  };

  const openVersions = async (tpl: EmailTemplate) => {
    setSelected(tpl);
    setVersions(await emailApi.listVersions(tpl.id));
    setShowVersions(true);
  };

  const activeBlock = blocks.find((b) => b.id === activeBlockId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Email Templates</h1>
          <p className="text-sm text-slate-500">
            Visual drag-and-drop builder, versioning, previews, and brand settings.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              const next = !showEvents;
              setShowEvents(next);
              if (next && eventMappings.length === 0) {
                setEventMappings(await emailApi.listEventMappings());
              }
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Event Mappings
          </button>
          {canManage && (
            <button
              type="button"
              onClick={async () => {
                setError(null);
                try {
                  const res = await emailApi.seedDefaults();
                  setMessage(
                    `Seeded: ${res.templates_created} created, ${res.templates_preserved} preserved, ${res.providers_created} provider(s) added.`
                  );
                  await loadList();
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Seed failed.');
                }
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Seed Defaults
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowBrand((v) => !v)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Brand Settings
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => openEditor(null)}
              className="rounded-lg bg-[#e8533d] px-4 py-2 text-sm font-semibold text-white hover:opacity-95"
            >
              Create Template
            </button>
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

      {showEvents && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              ERP Event-to-Template Mappings (Database-Backed)
            </h2>
            <button type="button" onClick={() => setShowEvents(false)} className="text-xs">
              Close
            </button>
          </div>
          <div className="space-y-1.5 text-xs">
            {eventMappings.map((m) => (
              <div
                key={m.event}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-100 bg-slate-50 px-3 py-2"
              >
                <div>
                  <code className="font-semibold text-slate-800">{m.event}</code>
                  <span className="ml-2 text-slate-500">→ {m.template_slug}</span>
                  {m.is_overridden && (
                    <span className="ml-2 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] text-blue-700">
                      OVERRIDE
                    </span>
                  )}
                </div>
                {canManage && (
                  <div className="flex items-center gap-2">
                    <select
                      value={m.template_id ?? ''}
                      onChange={async (e) => {
                        const tid = e.target.value;
                        if (!tid) return;
                        try {
                          const updated = await emailApi.updateEventMapping(m.event, {
                            template_id: tid,
                            is_enabled: m.is_enabled,
                          });
                          setEventMappings((prev) =>
                            prev.map((row) => (row.event === m.event ? updated : row))
                          );
                          setMessage(`Updated mapping for ${m.event}.`);
                        } catch (err) {
                          setError(err instanceof Error ? err.message : 'Update failed.');
                        }
                      }}
                      className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                    >
                      <option value="">Select published template...</option>
                      {templates
                        .filter((t) => t.status === 'published')
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.slug})
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!m.template_id) return;
                        try {
                          const updated = await emailApi.updateEventMapping(m.event, {
                            template_id: m.template_id,
                            is_enabled: !m.is_enabled,
                          });
                          setEventMappings((prev) =>
                            prev.map((row) => (row.event === m.event ? updated : row))
                          );
                        } catch (err) {
                          setError(err instanceof Error ? err.message : 'Toggle failed.');
                        }
                      }}
                      className="rounded border border-slate-300 bg-white px-2 py-1"
                    >
                      {m.is_enabled ? 'Disable' : 'Enable'}
                    </button>
                    {m.is_overridden && (
                      <button
                        type="button"
                        onClick={async () => {
                          const reset = await emailApi.resetEventMapping(m.event);
                          setEventMappings((prev) =>
                            prev.map((row) => (row.event === m.event ? reset : row))
                          );
                          setMessage(`Reset ${m.event} to default.`);
                        }}
                        className="text-red-600"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {showBrand && brand && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Email Brand Settings</h2>
          <div className="grid gap-3 md:grid-cols-4">
            <input
              value={brand.company_name}
              onChange={(e) => setBrand({ ...brand, company_name: e.target.value })}
              placeholder="Company Name"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              value={brand.primary_color}
              onChange={(e) => setBrand({ ...brand, primary_color: e.target.value })}
              placeholder="Primary Color"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              value={brand.support_email ?? ''}
              onChange={(e) => setBrand({ ...brand, support_email: e.target.value })}
              placeholder="Support Email"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              value={brand.support_phone ?? ''}
              onChange={(e) => setBrand({ ...brand, support_phone: e.target.value })}
              placeholder="Support Phone"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              value={brand.logo_url ?? ''}
              onChange={(e) => setBrand({ ...brand, logo_url: e.target.value })}
              placeholder="Logo URL (https://...)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              value={brand.secondary_color}
              onChange={(e) => setBrand({ ...brand, secondary_color: e.target.value })}
              placeholder="Secondary Color"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              value={brand.background_color}
              onChange={(e) => setBrand({ ...brand, background_color: e.target.value })}
              placeholder="Background Color"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              value={brand.default_font}
              onChange={(e) => setBrand({ ...brand, default_font: e.target.value })}
              placeholder="Default Font"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              value={brand.website_url ?? ''}
              onChange={(e) => setBrand({ ...brand, website_url: e.target.value })}
              placeholder="Website URL"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              value={brand.footer_text ?? ''}
              onChange={(e) => setBrand({ ...brand, footer_text: e.target.value })}
              placeholder="Footer Text"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:col-span-3"
            />
            {canManage && (
              <button
                type="button"
                onClick={async () => {
                  const saved = await emailApi.updateBrandSettings(brand);
                  setBrand(saved);
                  setMessage('Brand settings updated.');
                }}
                className="rounded-lg bg-[#263238] px-4 py-2 text-sm font-medium text-white"
              >
                Save Brand
              </button>
            )}
          </div>
          <div className="mt-4 border-t border-slate-200 pt-3">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Social Links
            </h3>
            <div className="mb-2 flex flex-wrap gap-2">
              {Object.entries(brand.social_links ?? {}).map(([platform, url]) => (
                <span
                  key={platform}
                  className="inline-flex items-center gap-1.5 rounded bg-slate-100 px-2 py-1 text-xs"
                >
                  <strong>{platform}:</strong> {url}
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = { ...(brand.social_links ?? {}) };
                        delete next[platform];
                        setBrand({ ...brand, social_links: next });
                      }}
                      className="text-red-600"
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>
            {canManage && (
              <div className="flex flex-wrap gap-2">
                <input
                  value={newSocialKey}
                  onChange={(e) => setNewSocialKey(e.target.value)}
                  placeholder="Platform (e.g. linkedin)"
                  className="rounded border border-slate-300 px-2.5 py-1 text-xs"
                />
                <input
                  value={newSocialUrl}
                  onChange={(e) => setNewSocialUrl(e.target.value)}
                  placeholder="https://..."
                  className="min-w-[220px] flex-1 rounded border border-slate-300 px-2.5 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const key = newSocialKey.trim().toLowerCase();
                    const url = newSocialUrl.trim();
                    if (!key || !/^https?:\/\//i.test(url)) {
                      setError('Provide a platform name and valid http(s) URL.');
                      return;
                    }
                    setBrand({
                      ...brand,
                      social_links: { ...(brand.social_links ?? {}), [key]: url },
                    });
                    setNewSocialKey('');
                    setNewSocialUrl('');
                  }}
                  className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium"
                >
                  Add Link
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Editor Layout: TOP bar + LEFT palette / CENTER canvas / RIGHT properties */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Template name"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          >
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject line"
            className="min-w-[220px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
          {canManage && (
            <button
              type="button"
              onClick={saveDraft}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium"
            >
              Save Draft
            </button>
          )}
          <button
            type="button"
            onClick={handlePreview}
            disabled={!selected}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium disabled:opacity-50"
          >
            Preview
          </button>
          {canManage && (
            <button
              type="button"
              onClick={handlePublish}
              disabled={!selected}
              className="rounded-lg bg-[#263238] px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              Publish
            </button>
          )}
        </div>

        <div className="grid min-h-[380px] grid-cols-1 lg:grid-cols-12">
          {/* LEFT: Drag-and-drop content blocks */}
          <div className="border-b border-slate-200 p-3 lg:col-span-3 lg:border-r lg:border-b-0">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Blocks (Drag or Click)
            </h3>
            <div className="grid grid-cols-2 gap-1.5">
              {BLOCK_PALETTE.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  draggable
                  onDragStart={() => setDragBlockType(item.type)}
                  onClick={() => addBlock(item.type)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* CENTER: Live email canvas */}
          <div
            className="bg-slate-50 p-4 lg:col-span-5"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (dragBlockType) {
                addBlock(dragBlockType);
                setDragBlockType(null);
              }
            }}
          >
            <div className="mx-auto max-w-md space-y-2 rounded-lg border border-slate-200 bg-white p-3">
              {blocks.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-400">
                  Drag blocks here or click a block on the left.
                </p>
              ) : (
                blocks.map((blk, idx) => (
                  <div
                    key={blk.id}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (dragIndex !== null && dragIndex !== idx) {
                        setBlocks((prev) => {
                          const copy = [...prev];
                          const [moved] = copy.splice(dragIndex, 1);
                          copy.splice(idx, 0, moved);
                          return copy;
                        });
                        setDragIndex(null);
                      } else if (dragBlockType) {
                        addBlock(dragBlockType);
                        setDragBlockType(null);
                      }
                    }}
                    onClick={() => setActiveBlockId(blk.id)}
                    className={`cursor-move rounded border p-2 text-xs ${
                      activeBlockId === blk.id
                        ? 'border-[#e8533d] bg-orange-50/40'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold uppercase text-slate-600">{blk.type}</span>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => moveBlock(idx, -1)}>
                          ↑
                        </button>
                        <button type="button" onClick={() => moveBlock(idx, 1)}>
                          ↓
                        </button>
                        <button type="button" onClick={() => duplicateBlock(blk)}>
                          ⧉
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setBlocks((prev) => prev.filter((item) => item.id !== blk.id))
                          }
                          className="text-red-600"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                    <p className="mt-1 truncate text-slate-700">
                      {blk.content || blk.label || blk.url || blk.left || ''}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* RIGHT: Properties & Variables */}
          <div className="space-y-4 border-t border-slate-200 p-3 lg:col-span-4 lg:border-t-0 lg:border-l">
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Block Properties
              </h3>
              {activeBlock ? (
                <div className="space-y-2 text-xs">
                  {activeBlock.type !== 'divider' && activeBlock.type !== 'spacer' && (
                    <textarea
                      rows={3}
                      value={activeBlock.content ?? activeBlock.label ?? ''}
                      onChange={(e) =>
                        updateBlock(
                          activeBlock.id,
                          activeBlock.type === 'button'
                            ? { label: e.target.value }
                            : { content: e.target.value }
                        )
                      }
                      className="w-full rounded border border-slate-300 p-2"
                    />
                  )}
                  {activeBlock.type === 'two_column' && (
                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        value={activeBlock.left ?? ''}
                        onChange={(e) => updateBlock(activeBlock.id, { left: e.target.value })}
                        placeholder="Left column content"
                        className="w-full rounded border border-slate-300 p-2"
                      />
                      <textarea
                        rows={2}
                        value={activeBlock.right ?? ''}
                        onChange={(e) => updateBlock(activeBlock.id, { right: e.target.value })}
                        placeholder="Right column content"
                        className="w-full rounded border border-slate-300 p-2"
                      />
                    </div>
                  )}
                  {(activeBlock.type === 'button' || activeBlock.type === 'image') && (
                    <input
                      value={activeBlock.url ?? ''}
                      onChange={(e) => updateBlock(activeBlock.id, { url: e.target.value })}
                      placeholder="https://..."
                      className="w-full rounded border border-slate-300 px-2 py-1.5"
                    />
                  )}
                  {activeBlock.type === 'spacer' && (
                    <input
                      type="number"
                      min={4}
                      max={120}
                      value={activeBlock.height ?? 24}
                      onChange={(e) =>
                        updateBlock(activeBlock.id, { height: Number(e.target.value) })
                      }
                      placeholder="Height (px)"
                      className="w-full rounded border border-slate-300 px-2 py-1"
                    />
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={activeBlock.align ?? 'left'}
                      onChange={(e) =>
                        updateBlock(activeBlock.id, {
                          align: e.target.value as 'left' | 'center' | 'right',
                        })
                      }
                      className="rounded border border-slate-300 px-2 py-1"
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                    <input
                      type="number"
                      value={activeBlock.padding ?? 16}
                      onChange={(e) =>
                        updateBlock(activeBlock.id, { padding: Number(e.target.value) })
                      }
                      className="rounded border border-slate-300 px-2 py-1"
                      placeholder="Padding"
                    />
                    <input
                      type="number"
                      min={10}
                      max={48}
                      value={activeBlock.font_size ?? 15}
                      onChange={(e) =>
                        updateBlock(activeBlock.id, { font_size: Number(e.target.value) })
                      }
                      className="rounded border border-slate-300 px-2 py-1"
                      placeholder="Font px"
                    />
                    <input
                      type="color"
                      aria-label="Text color"
                      value={activeBlock.color ?? '#1f2937'}
                      onChange={(e) => updateBlock(activeBlock.id, { color: e.target.value })}
                      className="h-8 w-full rounded border border-slate-300"
                    />
                  </div>
                  {activeBlock.type === 'button' && (
                    <input
                      type="color"
                      aria-label="Button background color"
                      value={activeBlock.bg_color ?? '#e8533d'}
                      onChange={(e) => updateBlock(activeBlock.id, { bg_color: e.target.value })}
                      className="h-8 w-full rounded border border-slate-300"
                    />
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400">Select a block to edit properties.</p>
              )}
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Allowed Variables ({category})
              </h3>
              <input
                value={varSearch}
                onChange={(e) => setVarSearch(e.target.value)}
                placeholder="Search variables..."
                className="mb-2 w-full rounded border border-slate-300 px-2 py-1 text-xs"
              />
              <div className="max-h-40 space-y-1 overflow-y-auto">
                {variables
                  .filter(
                    (v) =>
                      !varSearch.trim() ||
                      `${v.name} ${v.description}`
                        .toLowerCase()
                        .includes(varSearch.trim().toLowerCase())
                  )
                  .map((v) => (
                  <div
                    key={v.name}
                    className="flex items-center justify-between rounded border border-slate-100 bg-slate-50 px-2 py-1 text-[11px]"
                  >
                    <div>
                      <code className="font-semibold text-slate-800">{`{{${v.name}}}`}</code>
                      <p className="text-slate-500">{v.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void navigator.clipboard?.writeText(`{{${v.name}}}`)}
                      className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px]"
                    >
                      Copy
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {canSend && selected && (
              <div className="border-t border-slate-200 pt-3">
                <h3 className="mb-1 text-xs font-semibold text-slate-700">Send Test Email</h3>
                <div className="flex gap-1.5">
                  <input
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="test@example.com"
                    className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleTestSend}
                    className="rounded bg-[#e8533d] px-3 py-1 text-xs font-medium text-white"
                  >
                    Send
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Preview Panel */}
      {previewData && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">Preview: {previewData.subject}</span>
            <div className="flex gap-1">
              {(['desktop', 'mobile', 'html', 'text'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPreviewMode(mode)}
                  className={`rounded px-2.5 py-1 text-xs capitalize ${
                    previewMode === mode ? 'bg-[#263238] text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
          {previewMode === 'html' ? (
            <pre className="max-h-72 overflow-auto rounded bg-slate-900 p-3 text-xs text-slate-100">
              {previewData.html}
            </pre>
          ) : previewMode === 'text' ? (
            <pre className="max-h-72 overflow-auto rounded bg-slate-50 p-3 text-xs text-slate-800">
              {previewData.plain_text}
            </pre>
          ) : (
            <iframe
              title="Email Preview"
              sandbox=""
              srcDoc={previewData.html}
              className={`mx-auto block h-80 rounded border border-slate-200 ${
                previewMode === 'mobile' ? 'w-[375px]' : 'w-full'
              }`}
            />
          )}
        </div>
      )}

      {/* Templates Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates..."
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          >
            <option value="">All Status</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
          {canManage && (
            <div className="ml-auto flex gap-1.5">
              <input
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="New category..."
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!newCatName.trim()) return;
                  try {
                    await emailApi.createCategory({ name: newCatName.trim() });
                    setNewCatName('');
                    setMessage('Category created.');
                    await loadList();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Failed to create category.');
                  }
                }}
                className="rounded-lg bg-[#263238] px-3 py-1.5 text-xs font-medium text-white"
              >
                Add Category
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <p className="py-6 text-center text-sm text-slate-500">Loading templates...</p>
        ) : templates.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">No templates yet.</p>
        ) : (
          <div className="space-y-2 overflow-x-auto">
            <div className="flex justify-end">
              <ErpExportButtons tableRef={templatesTableRef} title="Email Templates" />
            </div>
            <table ref={templatesTableRef} className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="w-16 whitespace-nowrap px-3 py-2.5 text-center">Sr. No.</th>
                  <th className="px-3 py-2.5">Name</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Version</th>
                  <th className="px-3 py-2.5">Last Updated</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {templates.map((tpl, index) => (
                  <tr key={tpl.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 text-center font-mono text-xs tabular-nums text-slate-500">
                      {index + 1}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-900">{tpl.name}</td>
                    <td className="px-3 py-2.5">{tpl.category}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                          tpl.status === 'published'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : tpl.status === 'archived'
                              ? 'border-slate-300 bg-slate-100 text-slate-600'
                              : 'border-amber-200 bg-amber-50 text-amber-700'
                        }`}
                      >
                        {tpl.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">v{tpl.current_version}</td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">
                      {new Date(tpl.updated_at).toLocaleDateString()}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs">
                      <div className="flex items-center justify-end gap-1.5">
                        <ErpActionButton
                          icon="edit"
                          label="Edit Template"
                          variant="primary"
                          onClick={() => openEditor(tpl)}
                        />
                        <ErpActionButton
                          icon="history"
                          label="Version History"
                          onClick={() => void openVersions(tpl)}
                        />
                        {canManage && (
                          <>
                            <ErpActionButton
                              icon="duplicate"
                              label="Duplicate Template"
                              onClick={() => {
                                void (async () => {
                                  setError(null);
                                  try {
                                    await emailApi.duplicateTemplate(tpl.id);
                                    setMessage(`Duplicated "${tpl.name}".`);
                                    await loadList();
                                  } catch (err) {
                                    setError(
                                      err instanceof Error
                                        ? err.message
                                        : 'Failed to duplicate template.'
                                    );
                                  }
                                })();
                              }}
                            />
                            <ErpActionButton
                              icon="archive"
                              label="Archive Template"
                              variant="danger"
                              onClick={() => {
                                if (!window.confirm(`Archive template "${tpl.name}"?`)) return;
                                void (async () => {
                                  setError(null);
                                  try {
                                    await emailApi.archiveTemplate(tpl.id);
                                    setMessage(`Archived "${tpl.name}".`);
                                    await loadList();
                                  } catch (err) {
                                    setError(
                                      err instanceof Error
                                        ? err.message
                                        : 'Failed to archive template.'
                                    );
                                  }
                                })();
                              }}
                            />
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showVersions && selected && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Version History — {selected.name}</h2>
            <button type="button" onClick={() => setShowVersions(false)} className="text-xs">
              Close
            </button>
          </div>
          <ul className="space-y-1.5 text-xs">
            {versions.map((v) => (
              <li
                key={v.id}
                className="flex items-center justify-between rounded border border-slate-100 px-3 py-2"
              >
                <span>
                  <strong>v{v.version_number}</strong> — {v.subject}
                </span>
                {canManage && (
                  <button
                    type="button"
                    onClick={async () => {
                      await emailApi.restoreVersion(selected.id, v.id);
                      setShowVersions(false);
                      await loadList();
                      setMessage(`Restored v${v.version_number} as a new version.`);
                    }}
                    className="rounded border border-slate-300 px-2 py-0.5"
                  >
                    Restore
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
