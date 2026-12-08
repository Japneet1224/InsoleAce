import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Download, FileSpreadsheet, Printer } from 'lucide-react';
import { COMPARISON_ROWS } from '../../data';
import type { ComparisonRow } from '../../types/insoleace';

type FilterMode = 'All' | 'MCR' | 'EVA' | 'Depends';

function escapeCsvCell(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}

export interface ComparisonTableProps {
  title?: string;
  subtitle?: string;
  className?: string;
}

export function ComparisonTable({
  title = 'EVA vs MCR — Clinical Comparison',
  subtitle = '13 everyday and medical foot conditions mapped to our two Meerut-crafted orthotic top layers.',
  className = '',
}: ComparisonTableProps) {
  const [filter, setFilter] = useState<FilterMode>('All');

  const counts = useMemo(
    () => ({
      All: COMPARISON_ROWS.length,
      MCR: COMPARISON_ROWS.filter((row) => row.bestChoice === 'MCR').length,
      EVA: COMPARISON_ROWS.filter((row) => row.bestChoice === 'EVA').length,
      Depends: COMPARISON_ROWS.filter((row) => row.bestChoice === 'Depends').length,
    }),
    []
  );

  const visibleRows = useMemo<ComparisonRow[]>(() => {
    if (filter === 'All') return COMPARISON_ROWS;
    return COMPARISON_ROWS.filter((row) => row.bestChoice === filter);
  }, [filter]);

  const handleDownloadCsv = () => {
    const header = ['Foot Need / Condition', 'EVA', 'MCR', 'Best Choice']
      .map(escapeCsvCell)
      .join(',');
    const lines = COMPARISON_ROWS.map((row) =>
      [row.condition, row.eva, row.mcr, row.bestChoice]
        .map(escapeCsvCell)
        .join(',')
    );
    const csvContent = `\uFEFF${[header, ...lines].join('\r\n')}\r\n`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    triggerBlobDownload(blob, 'insoleace-eva-vs-mcr-comparison.csv');
  };

  const handleDownloadHtml = () => {
    const tableRowsHtml = COMPARISON_ROWS.map(
      (row) => `
        <tr>
          <td><strong>${escapeHtml(row.condition)}</strong></td>
          <td>${escapeHtml(row.eva)}</td>
          <td>${escapeHtml(row.mcr)}</td>
          <td><span class="badge badge-${row.bestChoice.toLowerCase()}">${escapeHtml(row.bestChoice)}</span></td>
        </tr>`
    ).join('');

    const htmlDocument = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>InsoleAce — EVA vs MCR Comparison Chart</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #111318; margin: 32px; background: #fff; }
    h1 { font-size: 24px; margin: 0 0 6px; }
    p { color: #525866; margin: 0 0 20px; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th, td { border: 1px solid #d9dde5; padding: 10px 12px; text-align: left; }
    th { background: #111318; color: #f6f2ea; text-transform: uppercase; font-size: 12px; letter-spacing: 0.08em; }
    tr:nth-child(even) td { background: #f8f9fb; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 12px; font-weight: 600; }
    .badge-mcr { background: #d1fae5; color: #065f46; }
    .badge-eva { background: #ffedd5; color: #9a3412; }
    .badge-depends { background: #e5e7eb; color: #374151; }
    @media print { body { margin: 12mm; } }
  </style>
</head>
<body>
  <h1>InsoleAce — EVA vs MCR Orthotic Comparison</h1>
  <p>Handmade in Meerut, India • Direct consultation: +91 89239 93526 • insoleace.com</p>
  <table>
    <thead>
      <tr>
        <th>Foot Need / Condition</th>
        <th>EVA Upper-Corrective</th>
        <th>MCR Upper-Corrective</th>
        <th>Best Choice</th>
      </tr>
    </thead>
    <tbody>${tableRowsHtml}</tbody>
  </table>
</body>
</html>`;

    const blob = new Blob([htmlDocument], { type: 'text/html;charset=utf-8' });
    triggerBlobDownload(blob, 'insoleace-eva-vs-mcr-comparison.html');
  };

  const filterButtons: { key: FilterMode; label: string; count: number }[] = [
    { key: 'All', label: 'All', count: counts.All },
    { key: 'MCR', label: 'Best: MCR', count: counts.MCR },
    { key: 'EVA', label: 'Best: EVA', count: counts.EVA },
    { key: 'Depends', label: 'Depends', count: counts.Depends },
  ];

  return (
    <div
      className={`rounded-3xl border border-white/10 bg-[#15171E] p-5 sm:p-8 shadow-2xl ${className}`}
    >
      {/* Header + Export Controls */}
      <div className="flex flex-col gap-5 border-b border-white/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <span className="font-mono text-xs uppercase tracking-[0.22em] text-teal">
            Material Decision Matrix
          </span>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-bone sm:text-3xl">
            {title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-silver-muted">
            {subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadCsv}
            data-testid="download-comparison-csv"
            className="inline-flex items-center gap-2 rounded-full border border-teal/40 bg-teal/10 px-4 py-2 text-xs font-semibold text-teal transition hover:bg-teal hover:text-ink"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Download CSV</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadHtml}
            data-testid="download-comparison-html"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-bone transition hover:border-copper hover:text-copper"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Printable Table</span>
            <Download className="h-3 w-3 opacity-75" />
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div
        role="group"
        aria-label="Filter comparison rows by recommended material"
        className="mt-5 flex flex-wrap items-center gap-2"
      >
        {filterButtons.map((btn) => {
          const active = filter === btn.key;
          return (
            <button
              key={btn.key}
              type="button"
              onClick={() => setFilter(btn.key)}
              aria-pressed={active}
              data-testid={`comparison-filter-${btn.key.toLowerCase()}`}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'border-copper bg-copper text-ink'
                  : 'border-white/12 bg-[#0D0E12] text-bone/85 hover:border-white/30'
              }`}
            >
              <span>{btn.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                  active ? 'bg-ink/15 text-ink' : 'bg-white/10 text-silver-muted'
                }`}
              >
                {btn.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Table */}
      <div className="mt-6 w-full overflow-x-auto rounded-2xl border border-white/10 bg-[#0D0E12]">
        <table className="w-full min-w-[540px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 bg-[#1C1F28] font-mono text-[11px] uppercase tracking-[0.16em] text-silver-muted">
              <th className="px-4 py-3.5 sm:px-5">Foot Need / Condition</th>
              <th className="px-4 py-3.5 sm:px-5">EVA</th>
              <th className="px-4 py-3.5 sm:px-5">MCR</th>
              <th className="px-4 py-3.5 sm:px-5">Best Choice</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/8">
            {visibleRows.map((row) => {
              const badgeClasses =
                row.bestChoice === 'MCR'
                  ? 'border-emerald/40 bg-emerald/15 text-emerald'
                  : row.bestChoice === 'EVA'
                  ? 'border-copper/45 bg-copper/15 text-copper'
                  : 'border-white/20 bg-white/10 text-bone';

              const productHref =
                row.recommendedProduct === 'eva'
                  ? '/product/eva-upper-corrective-orthotic-insoles/'
                  : row.recommendedProduct === 'mcr'
                  ? '/product/mcr-upper-corrective-orthotic-insoles/'
                  : null;

              return (
                <tr
                  key={row.condition}
                  className="transition-colors hover:bg-white/[0.03]"
                >
                  <td className="px-4 py-3.5 font-medium text-bone sm:px-5">
                    {row.condition}
                  </td>
                  <td className="px-4 py-3.5 text-silver-muted sm:px-5">
                    {row.eva}
                  </td>
                  <td className="px-4 py-3.5 text-silver-muted sm:px-5">
                    {row.mcr}
                  </td>
                  <td className="px-4 py-3.5 sm:px-5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium ${badgeClasses}`}
                      >
                        {row.bestChoice}
                      </span>
                      {productHref && (
                        <Link
                          to={productHref}
                          aria-label={`View ${row.bestChoice} insole for ${row.condition}`}
                          className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/10 text-silver-muted transition hover:border-teal hover:text-teal"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
