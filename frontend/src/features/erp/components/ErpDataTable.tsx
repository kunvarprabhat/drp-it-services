'use client';

import { useRef, type ReactNode } from 'react';
import ErpExportButtons from './ErpExportButtons';

export interface ErpColumn<T> {
  key: string;
  header: string;
  className?: string;
  render: (row: T) => ReactNode;
}

export interface ErpDataTableProps<T> {
  columns: readonly ErpColumn<T>[];
  rows: readonly T[];
  getRowKey: (row: T) => string;
  emptyState?: ReactNode;
  showSerialNumber?: boolean;
  serialOffset?: number;
  showExport?: boolean;
  exportTitle?: string;
}

export default function ErpDataTable<T>({
  columns,
  rows,
  getRowKey,
  emptyState,
  showSerialNumber = true,
  serialOffset = 0,
  showExport = true,
  exportTitle = 'ERP List',
}: ErpDataTableProps<T>) {
  const tableRef = useRef<HTMLTableElement>(null);

  if (rows.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <div className="space-y-2">
      {showExport && rows.length > 0 && (
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-medium text-slate-500">
            Showing {rows.length} {rows.length === 1 ? 'record' : 'records'}
          </p>
          <ErpExportButtons tableRef={tableRef} title={exportTitle} />
        </div>
      )}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table ref={tableRef} className="min-w-full divide-y divide-slate-200 text-left text-xs">
          <thead className="bg-slate-50">
            <tr>
              {showSerialNumber && (
                <th
                  scope="col"
                  className="w-14 whitespace-nowrap px-4 py-3 text-center font-semibold uppercase tracking-wider text-slate-600"
                >
                  Sr. No.
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 py-3 font-semibold uppercase tracking-wider text-slate-600 ${col.className ?? ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {rows.map((row, index) => (
              <tr key={getRowKey(row)} className="transition-colors hover:bg-slate-50/80">
                {showSerialNumber && (
                  <td className="w-14 whitespace-nowrap px-4 py-3 text-center align-middle font-mono text-[11px] font-medium tabular-nums text-slate-500">
                    {serialOffset + index + 1}
                  </td>
                )}
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3 align-middle text-slate-700 ${col.className ?? ''}`}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
