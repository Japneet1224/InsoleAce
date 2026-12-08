import { useMemo, useState } from 'react';
import { CheckCircle2, Info, Ruler } from 'lucide-react';
import {
  FIT_ADDITIONAL_NOTES,
  FIT_RECOMMENDATIONS,
  MEDIA_MANIFEST,
  SIZE_GUIDE_ROWS,
  SIZE_GUIDE_STEPS,
} from '../../data';
import type { UkFootSize } from '../../types/insoleace';

export interface SizeGuideSectionProps {
  selectedSize?: UkFootSize;
  onSelectSize?: (size: UkFootSize) => void;
  className?: string;
}

export function SizeGuideSection({
  selectedSize,
  onSelectSize,
  className = '',
}: SizeGuideSectionProps) {
  const [internalSize, setInternalSize] = useState<UkFootSize>(
    selectedSize ?? 'UK 8'
  );
  const activeSize = selectedSize ?? internalSize;

  const activeRow = useMemo(
    () =>
      SIZE_GUIDE_ROWS.find((row) => row.ukLabel === activeSize) ??
      SIZE_GUIDE_ROWS[5],
    [activeSize]
  );

  const handleRowPick = (size: UkFootSize) => {
    setInternalSize(size);
    onSelectSize?.(size);
  };

  return (
    <section
      aria-label="InsoleAce Size Guide"
      className={`rounded-3xl border border-white/10 bg-[#15171E] p-5 sm:p-8 shadow-2xl ${className}`}
    >
      {/* Heading */}
      <div className="flex flex-col gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.22em] text-teal">
            <Ruler className="h-3.5 w-3.5" />
            UK 3 – UK 12 Precision Sizing
          </span>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-bone sm:text-3xl">
            Foot Measurement &amp; Size Guide
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-silver-muted">
            Select your UK size or measure your bare foot from heel to longest toe in centimetres. Every pair is trimmable at the toe edge.
          </p>
        </div>

        {/* Selected Size Telemetry Pill */}
        <div
          data-testid="size-guide-selected"
          className="rounded-2xl border border-teal/35 bg-[#0D0E12] px-4 py-3 text-left"
        >
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal">
            Active Match
          </div>
          <div className="mt-1 flex items-baseline gap-3 font-mono text-sm text-bone tabular-nums">
            <span className="text-base font-semibold text-alabaster">
              {activeRow.ukLabel}
            </span>
            <span>•</span>
            <span>{activeRow.footLengthCm} cm</span>
            <span>•</span>
            <span>EU {activeRow.euSize}</span>
          </div>
        </div>
      </div>

      {/* Main Split: Size Chart + Visual Measurement Diagram */}
      <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="w-full overflow-x-auto rounded-2xl border border-white/10 bg-[#0D0E12]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-[#1C1F28] font-mono text-[11px] uppercase tracking-[0.16em] text-silver-muted">
                  <th className="px-4 py-3">InsoleAce Size</th>
                  <th className="px-4 py-3">UK Size</th>
                  <th className="px-4 py-3">Foot Length</th>
                  <th className="px-4 py-3">EU Equivalent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {SIZE_GUIDE_ROWS.map((row) => {
                  const isActive = row.ukLabel === activeSize;
                  return (
                    <tr
                      key={row.ukLabel}
                      onClick={() => handleRowPick(row.ukLabel)}
                      data-testid={`size-row-${row.ourSize}`}
                      className={`cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-teal/12 text-alabaster'
                          : 'hover:bg-white/[0.04] text-bone/85'
                      }`}
                    >
                      <td className="px-4 py-2.5 font-mono text-xs tabular-nums">
                        <span
                          className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-2 ${
                            isActive
                              ? 'bg-teal text-ink font-semibold'
                              : 'bg-white/8 text-bone'
                          }`}
                        >
                          {row.ourSize}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-semibold">{row.ukLabel}</td>
                      <td className="px-4 py-2.5 font-mono text-xs tabular-nums">
                        {row.footLengthCm} cm
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-silver-muted tabular-nums">
                        {row.euSize}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Diagram & 5 Steps */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-white">
            <img
              src={MEDIA_MANIFEST.sizeGuideImageUrl}
              alt="InsoleAce foot measurement diagram from heel to longest toe in centimetres"
              className="h-auto w-full object-contain"
            />
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0D0E12] p-5">
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-copper">
              How to Measure in 5 Steps
            </h3>
            <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-bone/90">
              {SIZE_GUIDE_STEPS.map((step) => (
                <li key={step} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-copper" />
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* Fit Recommendations & Additional Notes */}
      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-emerald/25 bg-[#0D0E12] p-5">
          <h3 className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-emerald">
            <CheckCircle2 className="h-4 w-4" />
            Fit Recommendations
          </h3>
          <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-silver-muted">
            {FIT_RECOMMENDATIONS.map((note) => (
              <li key={note} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D0E12] p-5">
          <h3 className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-teal">
            <Info className="h-4 w-4" />
            Additional Fit Notes
          </h3>
          <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-silver-muted">
            {FIT_ADDITIONAL_NOTES.map((note) => (
              <li key={note} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
