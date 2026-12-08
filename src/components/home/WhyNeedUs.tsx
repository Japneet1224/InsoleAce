import {
  Activity,
  Award,
  Clock,
  Footprints,
  HeartPulse,
  ShieldCheck,
} from 'lucide-react';
import { WHY_NEED_US } from '../../data';
import { RevealSection } from '../motion';

const WHY_ICONS = [
  Footprints,
  Activity,
  Award,
  HeartPulse,
  Clock,
  ShieldCheck,
];

export function WhyNeedUs() {
  return (
    <RevealSection
      as="section"
      className="border-b border-white/10 bg-charcoal"
    >
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="max-w-3xl">
          <span className="font-mono text-xs uppercase tracking-[0.22em] text-teal">
            Built for Indian Feet &amp; Hard Floors
          </span>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-bone sm:text-4xl">
            {WHY_NEED_US.heading}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-silver-muted sm:text-base">
            {WHY_NEED_US.subtitle}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {WHY_NEED_US.cards.map((card, index) => {
            const Icon = WHY_ICONS[index % WHY_ICONS.length];
            return (
              <article
                key={card.id}
                className="flex min-w-0 flex-col rounded-3xl border border-white/10 bg-[#15171E] p-6 transition hover:border-teal/40"
              >
                <div className="flex items-center justify-between">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald/30 bg-emerald/10 text-emerald">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs text-silver-muted tabular-nums">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-xl font-semibold text-bone">
                  {card.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-silver-muted">
                  {card.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </RevealSection>
  );
}
