'use client';

import type { RefObject } from 'react';
import {
  exportTableToExcel,
  exportTableToPdf,
  extractTableDataFromElement,
} from '../utils/exportTable.ts';

interface ErpExportButtonsProps {
  tableRef: RefObject<HTMLTableElement | null>;
  title: string;
  disabled?: boolean;
}

export default function ErpExportButtons({
  tableRef,
  title,
  disabled = false,
}: ErpExportButtonsProps) {
  const handleExcel = () => {
    const data = extractTableDataFromElement(tableRef.current, title);
    if (!data) return;
    exportTableToExcel(data);
  };

  const handlePdf = () => {
    const data = extractTableDataFromElement(tableRef.current, title);
    if (!data) return;
    exportTableToPdf(data);
  };

  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={handleExcel}
        disabled={disabled}
        className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
        title={`Export ${title} to Excel`}
      >
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
        </svg>
        Excel
      </button>
      <button
        type="button"
        onClick={handlePdf}
        disabled={disabled}
        className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
        title={`Export ${title} to PDF`}
      >
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9l-6-6H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 3v6h6M9 14h6M9 17h4" />
        </svg>
        PDF
      </button>
    </div>
  );
}
