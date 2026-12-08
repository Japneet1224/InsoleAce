import { Link } from 'react-router-dom';
import { ArrowUpRight, Stethoscope } from 'lucide-react';
import { MEDICAL_CONDITION_CARDS } from '../../data';
import { RevealSection } from '../motion';

export function ConditionGrid() {
  return (
    <RevealSection
      as="section"
      id="medical-condition"
      className="scroll-mt-24 border-b border-black/10 bg-bone text-ink editorial-grid-light"
    >
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.22em] text-copper font-semibold">
              <Stethoscope className="h-3.5 w-3.5" />
              Shop by Medical Conditions
            </span>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Condition-Specific Orthotic Support
            </h2>
          </div>
          <p className="max-w-lg text-sm leading-relaxed text-slate-muted sm:text-base">
            Explore dedicated guides and recommended EVA or MCR builds engineered for chronic foot, heel, arch, and joint pain.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {MEDICAL_CONDITION_CARDS.map((card) => (
            <Link
              key={card.slug}
              to={card.href}
              className="group flex min-w-0 flex-col overflow-hidden rounded-3xl border border-black/10 bg-alabaster shadow-md transition duration-300 hover:-translate-y-1 hover:border-copper/60 hover:shadow-xl"
            >
              <div className="relative aspect-[6/5] overflow-hidden bg-[#ECE6DA]">
                <img
                  src={card.imageUrl}
                  alt={card.title}
                  className="h-full w-full object-cover object-bottom transition duration-500 group-hover:scale-105"
                />
                <span className="absolute left-3.5 top-3.5 rounded-full border border-white/20 bg-obsidian/85 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-teal backdrop-blur-md">
                  {card.highlightTag}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  <h3 className="font-display text-xl font-semibold text-ink transition group-hover:text-copper">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-muted">
                    {card.description}
                  </p>
                </div>

                <div className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-copper">
                  <span>Explore Guide</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </RevealSection>
  );
}
