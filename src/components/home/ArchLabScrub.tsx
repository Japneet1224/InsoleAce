import { MEDIA_MANIFEST } from '../../data';
import {
  KineticHeadline,
  RevealSection,
  ScrollVideoCanvas,
  type ScrollVideoChapter,
} from '../motion';

const ARCH_CHAPTERS: ScrollVideoChapter[] = [
  {
    at: 0.12,
    label: '01 / Comfort Top Layer',
    detail:
      'Soft fabric or antimicrobial MCR top cover cushions heel strike and forefoot load.',
  },
  {
    at: 0.5,
    label: '02 / Support System',
    detail:
      'Medical-grade PP shell arch cradle & heel cup stabilize pronation.',
  },
  {
    at: 0.85,
    label: '03 / Foundation Layer',
    detail:
      'High-density EVA / MCR grip base prevents collapse through 12+ hour shifts.',
  },
];

export function ArchLabScrub() {
  const archSeq = MEDIA_MANIFEST.sequences['arch-explode'];

  return (
    <section
      aria-label="Three-Layer Orthotic Arch Scrub"
      className="border-b border-white/10 bg-obsidian"
    >
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
        <RevealSection
          as="div"
          className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between"
        >
          <div className="min-w-0">
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-copper">
              Scroll-Driven Videography Lab
            </span>
            <KineticHeadline
              as="h2"
              className="mt-2 font-display text-2xl font-semibold tracking-tight text-bone sm:text-4xl"
            >
              Inside Every Handmade Orthotic Layer
            </KineticHeadline>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-silver-muted">
            Scroll smoothly through the 60-frame exploded anatomy sequence to inspect how comfort, structural support, and foundation layers work together.
          </p>
        </RevealSection>

        {/* Never wrap pinned ScrollVideoCanvas inside RevealSection or any transformed ancestor */}
        <ScrollVideoCanvas
          frameBaseUrl={archSeq.frameBaseUrl}
          frameCount={archSeq.frameCount}
          extension={archSeq.extension}
          posterUrl={archSeq.posterUrl}
          title={archSeq.title}
          chapters={ARCH_CHAPTERS}
        />
      </div>
    </section>
  );
}
