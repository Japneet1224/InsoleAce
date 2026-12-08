import { HOW_IT_WORKS, MEDIA_MANIFEST } from '../../data';
import {
  KineticHeadline,
  RevealSection,
  ScrollVideoCanvas,
  type ScrollVideoChapter,
} from '../motion';

const PRESSURE_CHAPTERS: ScrollVideoChapter[] = [
  {
    at: 0.18,
    label: '01 / Heel Strike',
    detail:
      'Absorbs initial calcaneal impact vs. 240–340 kPa flat-sole spikes.',
  },
  {
    at: 0.52,
    label: '02 / Midstance',
    detail:
      'Contoured PP shell arrests overpronation and unloads the collapsed arch.',
  },
  {
    at: 0.85,
    label: '03 / Toe-Off',
    detail:
      'Redistributes metatarsal pressure for a 51% lower peak plantar spike.',
  },
];

export function HowItWorks() {
  const pressureSeq = MEDIA_MANIFEST.sequences['pressure-stride'];

  return (
    <section
      aria-label="How It Works and Plantar Pressure Scrub Lab"
      className="border-b border-white/10 bg-obsidian editorial-grid-bg"
    >
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        {/* Step Cards Header (RevealSection limited to static intro block) */}
        <RevealSection as="div">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.22em] text-emerald">
                Clinical Biomechanics
              </span>
              <KineticHeadline
                as="h2"
                className="mt-2 font-display text-3xl font-semibold tracking-tight text-bone sm:text-4xl"
              >
                {HOW_IT_WORKS.heading}
              </KineticHeadline>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-silver-muted sm:text-base">
              {HOW_IT_WORKS.subtitle}
            </p>
          </div>

          <div className="mt-8 mb-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {HOW_IT_WORKS.steps.map((item) => (
              <div
                key={item.step}
                className="rounded-3xl border border-white/10 bg-[#15171E] p-6 shadow-xl"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-teal/40 bg-teal/12 font-mono text-sm font-semibold text-teal tabular-nums">
                  0{item.step}
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold text-bone">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-silver-muted">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </RevealSection>

        {/* Pressure-Stride ScrollVideoCanvas (must NOT sit inside RevealSection / transform ancestor) */}
        <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-teal">
              Gait Cycle Telemetry • -51% Peak Plantar Spike
            </span>
            <h3 className="mt-1 font-display text-2xl font-semibold text-bone sm:text-3xl">
              {pressureSeq.title}
            </h3>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-silver-muted sm:text-sm">
            Scrub across heel strike, midstance, and toe-off to visualize plantar pressure redistribution.
          </p>
        </div>

        <ScrollVideoCanvas
          frameBaseUrl={pressureSeq.frameBaseUrl}
          frameCount={pressureSeq.frameCount}
          extension={pressureSeq.extension}
          posterUrl={pressureSeq.posterUrl}
          title={pressureSeq.title}
          chapters={PRESSURE_CHAPTERS}
        />
      </div>
    </section>
  );
}
