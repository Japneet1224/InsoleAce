import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { FaqItem } from '../../types/insoleace';

export interface FaqAccordionProps {
  items: FaqItem[];
  title?: string;
  subtitle?: string;
  defaultOpenIndex?: number;
  className?: string;
}

export function FaqAccordion({
  items,
  title = 'Frequently Asked Questions',
  subtitle,
  defaultOpenIndex = 0,
  className = '',
}: FaqAccordionProps) {
  const baseId = useId();
  const [openIndex, setOpenIndex] = useState<number | null>(
    defaultOpenIndex >= 0 && defaultOpenIndex < items.length
      ? defaultOpenIndex
      : null
  );

  const toggleIndex = (idx: number) => {
    setOpenIndex((current) => (current === idx ? null : idx));
  };

  return (
    <div className={className}>
      {(title || subtitle) && (
        <div className="mb-6">
          <span className="font-mono text-xs uppercase tracking-[0.22em] text-teal">
            Clinical &amp; Fit Guidance
          </span>
          {title && (
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-bone sm:text-3xl">
              {title}
            </h2>
          )}
          {subtitle && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-silver-muted">
              {subtitle}
            </p>
          )}
        </div>
      )}

      <div className="divide-y divide-white/10 overflow-hidden rounded-3xl border border-white/10 bg-[#15171E]">
        {items.map((item, idx) => {
          const isOpen = openIndex === idx;
          const buttonId = `${baseId}-faq-btn-${idx}`;
          const panelId = `${baseId}-faq-panel-${idx}`;
          const paragraphs = item.answer
            .split(/\n\n+/)
            .map((part) => part.trim())
            .filter(Boolean);

          return (
            <div key={item.question} className="transition-colors">
              <h3>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleIndex(idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-white/[0.03] sm:px-6 sm:py-5"
                >
                  <span className="text-sm font-semibold leading-snug text-bone sm:text-base">
                    {item.question}
                  </span>
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition ${
                      isOpen
                        ? 'border-teal/50 bg-teal/15 text-teal'
                        : 'border-white/12 bg-white/5 text-silver-muted'
                    }`}
                  >
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </span>
                </button>
              </h3>

              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                hidden={!isOpen}
                className="border-t border-white/8 bg-[#0D0E12]/60 px-5 py-4 text-sm leading-relaxed text-silver-muted sm:px-6 sm:py-5"
              >
                <div className="space-y-3">
                  {paragraphs.map((paragraph, pIdx) => (
                    <p key={pIdx}>{paragraph}</p>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
