export interface ExportTableData {
  title: string;
  headers: string[];
  rows: string[][];
}

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function sanitizeSpreadsheetCell(value: string): string {
  const normalized = value.replace(/\r?\n/g, ' ').trim();
  if (FORMULA_PREFIX.test(normalized)) {
    return `'${normalized}`;
  }
  return normalized;
}

export function slugifyFilename(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'erp-report'
  );
}

function getDateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

export function extractTableDataFromElement(
  table: HTMLTableElement | null,
  title: string
): ExportTableData | null {
  if (!table) return null;

  const headerCells = Array.from(table.querySelectorAll('thead tr:first-child th'));
  const includedIndices: number[] = [];
  const headers: string[] = [];

  headerCells.forEach((th, index) => {
    const label = (th.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (/^actions?$/i.test(label)) return;
    includedIndices.push(index);
    headers.push(label);
  });

  if (headers.length === 0) return null;

  const bodyRows = Array.from(table.querySelectorAll('tbody tr'));
  const rows = bodyRows.map((tr) => {
    const cells = Array.from(tr.querySelectorAll('td'));
    return includedIndices.map((idx) => {
      const cell = cells[idx];
      if (!cell) return '';
      return (cell.textContent ?? '').replace(/\s+/g, ' ').trim();
    });
  });

  return { title, headers, rows };
}

export function exportTableToExcel(data: ExportTableData): void {
  if (data.rows.length === 0) return;

  const headerHtml = data.headers
    .map(
      (h) =>
        `<th style="background:#0f172a;color:#ffffff;font-weight:bold;border:1px solid #cbd5e1;padding:6px 8px;">${escapeHtml(h)}</th>`
    )
    .join('');

  const bodyHtml = data.rows
    .map((row, idx) => {
      const bg = idx % 2 === 1 ? '#f8fafc' : '#ffffff';
      const tds = row
        .map(
          (cell) =>
            `<td style="background:${bg};border:1px solid #cbd5e1;padding:5px 8px;mso-number-format:'\\@';">${escapeHtml(sanitizeSpreadsheetCell(cell))}</td>`
        )
        .join('');
      return `<tr>${tds}</tr>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(data.title)}</title>
</head>
<body>
  <h3 style="margin:0 0 4px 0;">DRP IT Services ERP — ${escapeHtml(data.title)}</h3>
  <p style="margin:0 0 10px 0;font-size:11px;color:#475569;">Generated: ${escapeHtml(new Date().toLocaleString())}</p>
  <table border="1" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:12px;">
    <thead><tr>${headerHtml}</tr></thead>
    <tbody>${bodyHtml}</tbody>
  </table>
</body>
</html>`;

  const blob = new Blob(['\uFEFF', html], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slugifyFilename(data.title)}-${getDateStamp()}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportTableToPdf(data: ExportTableData): boolean {
  if (data.rows.length === 0) return false;

  const popup = window.open('', '_blank', 'width=1100,height=720');
  if (!popup) return false;

  const headerHtml = data.headers
    .map((h) => `<th>${escapeHtml(h)}</th>`)
    .join('');

  const bodyHtml = data.rows
    .map((row) => {
      const tds = row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('');
      return `<tr>${tds}</tr>`;
    })
    .join('');

  const watermarkUrl = `${window.location.origin}/drp-logo-mark.png`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(data.title)} — DRP IT Services ERP</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; padding: 16px; position: relative; }
  .watermark { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 320px; height: auto; opacity: 0.08; pointer-events: none; z-index: 0; }
  .content { position: relative; z-index: 1; }
  .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 14px; }
  .brand-row { display: flex; align-items: center; gap: 10px; }
  .brand-logo { width: 34px; height: 34px; object-fit: contain; }
  .brand { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #475569; margin: 0 0 2px 0; }
  h1 { font-size: 18px; margin: 0; color: #0f172a; }
  .meta { font-size: 11px; color: #475569; text-align: right; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; background: transparent; }
  thead { display: table-header-group; }
  tr { page-break-inside: avoid; }
  th { background: #0f172a; color: #ffffff; text-align: left; padding: 6px 8px; border: 1px solid #0f172a; font-weight: 600; }
  td { padding: 5px 8px; border: 1px solid #cbd5e1; vertical-align: top; word-break: break-word; background: rgba(255, 255, 255, 0.85); }
  tbody tr:nth-child(even) td { background: rgba(248, 250, 252, 0.85); }
  .footer { margin-top: 12px; font-size: 10px; color: #64748b; display: flex; justify-content: space-between; }
  @media print { body { padding: 0; } .watermark { opacity: 0.09; -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style>
</head>
<body>
  <img src="${escapeHtml(watermarkUrl)}" alt="DRP IT Services Watermark" class="watermark" />
  <div class="content">
    <div class="header">
      <div class="brand-row">
        <img src="${escapeHtml(watermarkUrl)}" alt="DRP IT Services" class="brand-logo" />
        <div>
          <p class="brand">DRP IT Services ERP</p>
          <h1>${escapeHtml(data.title)}</h1>
        </div>
      </div>
      <div class="meta">
        <div>Generated: ${escapeHtml(new Date().toLocaleString())}</div>
        <div>Total Records: ${data.rows.length}</div>
      </div>
    </div>
    <table>
      <thead><tr>${headerHtml}</tr></thead>
      <tbody>${bodyHtml}</tbody>
    </table>
    <div class="footer">
      <span>DRP IT Services (drpits.com)</span>
      <span>Confidential — Internal ERP Report</span>
    </div>
  </div>
  <script>
    window.addEventListener('load', function () {
      setTimeout(function () { window.print(); }, 200);
    });
  </script>
</body>
</html>`;

  popup.document.open();
  popup.document.write(html);
  popup.document.close();
  return true;
}
