import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { SHOP_BY_PROBLEM } from '../../data';
import { RevealSection } from '../motion';

export function ProblemCards() {
  return (
    <RevealSection
      as="section"
      className="border-b border-white/10 bg-obsidian editorial-grid-bg"
    >
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-teal">
              Targeted Foot Relief
            </span>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-bone sm:text-4xl">
              {SHOP_BY_PROBLEM.heading}
            </h2>
          </div>
          <p className="max-w-lg text-sm leading-relaxed text-silver-muted sm:text-base">
            {SHOP_BY_PROBLEM.subtitle}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SHOP_BY_PROBLEM.cards.map((card, index) => (
            <Link
              key={card.id}
              to={card.href}
              className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#15171E] transition duration-300 hover:-translate-y-1 hover:border-copper/60"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[#0D0E12]">
                <img
                  src={card.imageUrl}
                  alt={card.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#15171E] via-transparent to-transparent" />
                <span className="absolute left-3.5 top-3.5 rounded-full border border-white/15 bg-[#0D0E12]/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-teal backdrop-blur-md">
                  0{index + 1}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h3 className="font-display text-xl font-semibold text-bone transition group-hover:text-copper">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-silver-muted">
                    {card.subtitle}
                  </p>
                </div>

                <div className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.16em] text-copper">
                  <span>{card.ctaLabel}</span>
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
