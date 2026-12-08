import { CheckCircle2, PhoneCall } from 'lucide-react';
import type { ProductSpecRow } from '../../types/insoleace';

export interface SpecTableProps {
  specifications: ProductSpecRow[];
  whatYouGet: string[];
  howToOrder: string[];
  colours?: ('Black' | 'Brown')[];
}

export function SpecTable({
  specifications,
  whatYouGet,
  howToOrder,
  colours,
}: SpecTableProps) {
  return (
    <div className="space-y-8">
      {/* 7-Row Technical Specifications Table */}
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#0D0E12]">
        <div className="border-b border-white/10 bg-[#15171E] px-5 py-4">
          <h3 className="font-display text-xl font-semibold text-bone">
            Technical Specifications &amp; Attributes
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <tbody className="divide-y divide-white/8">
              {specifications.map((row) => (
                <tr key={row.label} data-testid="spec-table-row">
                  <th
                    scope="row"
                    className="w-1/3 bg-[#15171E]/60 px-5 py-3.5 font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                  >
                    {row.label}
                  </th>
                  <td className="px-5 py-3.5 text-bone/90">{row.value}</td>
                </tr>
              ))}
              <tr>
                <th
                  scope="row"
                  className="w-1/3 bg-[#15171E]/60 px-5 py-3.5 font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                >
                  Gender
                </th>
                <td className="px-5 py-3.5 text-bone/90">Unisex</td>
              </tr>
              <tr>
                <th
                  scope="row"
                  className="w-1/3 bg-[#15171E]/60 px-5 py-3.5 font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                >
                  Foot Size
                </th>
                <td className="px-5 py-3.5 text-bone/90">
                  UK 3, UK 4, UK 5, UK 6, UK 7, UK 8, UK 9, UK 10, UK 11, UK 12
                </td>
              </tr>
              {colours && colours.length > 0 && (
                <tr>
                  <th
                    scope="row"
                    className="w-1/3 bg-[#15171E]/60 px-5 py-3.5 font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                  >
                    Colour
                  </th>
                  <td className="px-5 py-3.5 text-bone/90">
                    {colours.join(', ')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* What You Get & How to Order */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-emerald/25 bg-[#0D0E12] p-6">
          <h4 className="flex items-center gap-2 font-display text-xl font-semibold text-bone">
            <CheckCircle2 className="h-5 w-5 text-emerald" />
            <span>What You Get in Every Pair</span>
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-silver-muted">
            {whatYouGet.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl border border-white/10 bg-[#0D0E12] p-6">
          <h4 className="flex items-center gap-2 font-display text-xl font-semibold text-bone">
            <PhoneCall className="h-5 w-5 text-teal" />
            <span>How to Order Direct From Meerut</span>
          </h4>
          <div className="mt-4 space-y-3 text-sm leading-relaxed text-silver-muted">
            {howToOrder.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
