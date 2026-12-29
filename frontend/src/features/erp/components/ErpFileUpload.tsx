'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';

export type ErpUploadPreset = 'image' | 'document' | 'spreadsheet' | 'all';

export interface ErpFileUploadProps {
  /** Built-in validation preset for common ERP file types. */
  acceptPreset?: ErpUploadPreset;
  /** Optional custom accept string overriding the preset. */
  accept?: string;
  /** Optional custom allowed MIME types overriding the preset. */
  allowedMimeTypes?: readonly string[];
  /** Optional custom max file size in bytes (default: 5 MB, 10 MB for spreadsheets). */
  maxSizeBytes?: number;
  /** Label shown above the dropzone or next to the compact button. */
  label?: string;
  /** Helper text explaining allowed formats / size. */
  hint?: string;
  /** Text for the browse button. */
  buttonLabel?: string;
  /** Renders a compact inline picker instead of a full drag-and-drop zone. */
  compact?: boolean;
  /** Shows loading state and disables selection while uploading. */
  uploading?: boolean;
  /** Disables interaction. */
  disabled?: boolean;
  /** External validation or API error message to display inline. */
  error?: string | null;
  /** Controlled selected file (optional). */
  selectedFile?: File | null;
  /** Fired whenever a valid file is chosen or dropped. */
  onFileSelect: (file: File) => void;
  /** Fired when user clears the selected file. */
  onClear?: () => void;
  /** Fired when client-side validation rejects a file. */
  onError?: (message: string) => void;
}

const PRESET_CONFIG: Record<
  ErpUploadPreset,
  { accept: string; mimes: readonly string[]; exts: readonly string[]; maxBytes: number; hint: string }
> = {
  image: {
    accept: '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp',
    mimes: ['image/jpeg', 'image/png', 'image/webp'],
    exts: ['.jpg', '.jpeg', '.png', '.webp'],
    maxBytes: 5 * 1024 * 1024,
    hint: 'JPG, PNG, or WEBP (max 5 MB)',
  },
  document: {
    accept: '.pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp',
    mimes: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
    exts: ['.pdf', '.jpg', '.jpeg', '.png', '.webp'],
    maxBytes: 5 * 1024 * 1024,
    hint: 'PDF, JPG, PNG, or WEBP (max 5 MB)',
  },
  spreadsheet: {
    accept:
      '.csv,.xls,.xlsx,text/csv,application/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    mimes: [
      'text/csv',
      'application/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ],
    exts: ['.csv', '.xls', '.xlsx'],
    maxBytes: 10 * 1024 * 1024,
    hint: 'CSV, XLS, or XLSX (max 10 MB)',
  },
  all: {
    accept:
      '.pdf,.jpg,.jpeg,.png,.webp,.csv,.xls,.xlsx,application/pdf,image/jpeg,image/png,image/webp,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    mimes: [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
      'text/csv',
      'application/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ],
    exts: ['.pdf', '.jpg', '.jpeg', '.png', '.webp', '.csv', '.xls', '.xlsx'],
    maxBytes: 10 * 1024 * 1024,
    hint: 'PDF, JPG, PNG, WEBP, CSV, XLS, or XLSX (max 10 MB)',
  },
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileBadge(file: File): { label: string; className: string } {
  const name = file.name.toLowerCase();
  if (file.type.startsWith('image/')) {
    return { label: 'IMG', className: 'bg-sky-100 text-sky-700' };
  }
  if (file.type === 'application/pdf' || name.endsWith('.pdf')) {
    return { label: 'PDF', className: 'bg-rose-100 text-rose-700' };
  }
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    return { label: 'XLS', className: 'bg-emerald-100 text-emerald-700' };
  }
  if (name.endsWith('.csv') || file.type === 'text/csv') {
    return { label: 'CSV', className: 'bg-amber-100 text-amber-800' };
  }
  return { label: 'FILE', className: 'bg-slate-100 text-slate-700' };
}

export default function ErpFileUpload({
  acceptPreset = 'all',
  accept,
  allowedMimeTypes,
  maxSizeBytes,
  label,
  hint,
  buttonLabel,
  compact = false,
  uploading = false,
  disabled = false,
  error = null,
  selectedFile,
  onFileSelect,
  onClear,
  onError,
}: ErpFileUploadProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [internalFile, setInternalFile] = useState<File | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const preset = PRESET_CONFIG[acceptPreset];
  const effectiveAccept = accept ?? preset.accept;
  const effectiveMimes = allowedMimeTypes ?? preset.mimes;
  const effectiveMaxBytes = maxSizeBytes ?? preset.maxBytes;
  const effectiveHint = hint ?? preset.hint;

  const activeFile = selectedFile !== undefined ? selectedFile : internalFile;

  const previewUrl = useMemo(() => {
    if (!activeFile || !activeFile.type.startsWith('image/')) return null;
    return URL.createObjectURL(activeFile);
  }, [activeFile]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const validateAndEmit = (file: File) => {
    const ext = file.name.includes('.')
      ? `.${file.name.split('.').pop()?.toLowerCase() ?? ''}`
      : '';
    const mimeOk = file.type ? effectiveMimes.includes(file.type.toLowerCase()) : false;
    const extOk = preset.exts.includes(ext);

    if (!mimeOk && !extOk) {
      const msg = `Unsupported file type. Allowed: ${effectiveHint}.`;
      setLocalError(msg);
      onError?.(msg);
      return;
    }
    if (file.size === 0) {
      const msg = 'Selected file is empty.';
      setLocalError(msg);
      onError?.(msg);
      return;
    }
    if (file.size > effectiveMaxBytes) {
      const maxMb = (effectiveMaxBytes / (1024 * 1024)).toFixed(0);
      const msg = `File exceeds maximum allowed size of ${maxMb} MB.`;
      setLocalError(msg);
      onError?.(msg);
      return;
    }

    setLocalError(null);
    if (selectedFile === undefined) setInternalFile(file);
    onFileSelect(file);
  };

  const handleClear = () => {
    setLocalError(null);
    if (selectedFile === undefined) setInternalFile(null);
    if (inputRef.current) inputRef.current.value = '';
    onClear?.();
  };

  const displayedError = error ?? localError;
  const isDisabled = disabled || uploading;

  if (compact) {
    return (
      <div className="space-y-1.5">
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept={effectiveAccept}
          disabled={isDisabled}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) validateAndEmit(file);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2b7bba] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#236599] disabled:opacity-60"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
            </svg>
            {uploading ? 'Uploading...' : buttonLabel || label || 'Choose File'}
          </button>
          {activeFile && !uploading && onClear && (
            <button
              type="button"
              onClick={handleClear}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Clear
            </button>
          )}
        </div>
        {displayedError && (
          <p className="text-[11px] font-medium text-rose-600">{displayedError}</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-slate-800">
          {label}
        </label>
      )}
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={effectiveAccept}
        disabled={isDisabled}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) validateAndEmit(file);
        }}
      />

      <div
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        onClick={() => {
          if (!isDisabled) inputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if (!isDisabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isDisabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (isDisabled) return;
          const file = e.dataTransfer.files?.[0];
          if (file) validateAndEmit(file);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition ${
          isDragging
            ? 'border-[#2b7bba] bg-sky-50'
            : displayedError
              ? 'border-rose-300 bg-rose-50/40'
              : 'border-slate-300 bg-slate-50/60 hover:border-[#2b7bba] hover:bg-sky-50/30'
        } ${isDisabled ? 'cursor-not-allowed opacity-60' : ''}`}
      >
        {activeFile ? (
          <div className="flex w-full items-center gap-3 text-left">
            {previewUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={previewUrl}
                alt={activeFile.name}
                className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
              />
            ) : (
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold ${getFileBadge(activeFile).className}`}
              >
                {getFileBadge(activeFile).label}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900">{activeFile.name}</p>
              <p className="text-[11px] text-slate-500">
                {formatFileSize(activeFile.size)} • {uploading ? 'Uploading...' : 'Click to replace'}
              </p>
            </div>
            {!isDisabled && onClear && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleClear();
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700"
              >
                Remove
              </button>
            )}
          </div>
        ) : (
          <>
            <span className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-white p-1.5 shadow-xs ring-1 ring-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/drp-logo-mark.png"
                alt="DRP IT Services"
                className="h-full w-full object-contain opacity-90"
              />
            </span>
            <p className="text-xs font-semibold text-slate-800">
              {uploading ? 'Uploading...' : buttonLabel || 'Click to upload or drag & drop'}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">{effectiveHint}</p>
          </>
        )}
      </div>

      {displayedError && (
        <p className="text-[11px] font-medium text-rose-600">{displayedError}</p>
      )}
    </div>
  );
}
