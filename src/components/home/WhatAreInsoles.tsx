import { Layers, Scissors, Shield } from 'lucide-react';
import { MEDIA_MANIFEST, WHAT_ARE_INSOLES } from '../../data';
import { ParallaxMedia, RevealSection } from '../motion';

export function WhatAreInsoles() {
  return (
    <RevealSection
      as="section"
      className="border-b border-black/10 bg-bone text-ink editorial-grid-light"
    >
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Visual Cutout Stage */}
          <div className="min-w-0 lg:col-span-5">
            <div className="rounded-3xl border border-black/10 bg-alabaster p-5 shadow-xl sm:p-6">
              <div className="mb-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em] text-slate-muted">
                <span>Anatomical Footbed</span>
                <span className="text-emerald font-semibold">Trimmable Fit</span>
              </div>
              <ParallaxMedia className="aspect-square rounded-2xl border border-black/8 bg-[#F6F2EA]">
                <img
                  src={MEDIA_MANIFEST.cutouts.eva}
                  alt="InsoleAce contoured orthotic arch-support footbed cutout"
                  className="h-full w-full object-contain p-4"
                />
              </ParallaxMedia>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center font-mono text-[11px]">
                <div className="rounded-xl border border-black/8 bg-[#F6F2EA] px-2 py-2.5">
                  <Layers className="mx-auto h-4 w-4 text-copper" />
                  <div className="mt-1 font-medium text-ink">3-Layer Build</div>
                </div>
                <div className="rounded-xl border border-black/8 bg-[#F6F2EA] px-2 py-2.5">
                  <Scissors className="mx-auto h-4 w-4 text-emerald" />
                  <div className="mt-1 font-medium text-ink">Trim-to-Fit</div>
                </div>
                <div className="rounded-xl border border-black/8 bg-[#F6F2EA] px-2 py-2.5">
                  <Shield className="mx-auto h-4 w-4 text-ink" />
                  <div className="mt-1 font-medium text-ink">Arch Cradle</div>
                </div>
              </div>
            </div>
          </div>

          {/* Verbatim Editorial Copy */}
          <div className="min-w-0 lg:col-span-7">
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-copper font-medium">
              Orthotic Biomechanics
            </span>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              {WHAT_ARE_INSOLES.heading}
            </h2>

            <div className="mt-6 space-y-4 text-base leading-relaxed text-ink/85">
              {WHAT_ARE_INSOLES.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </RevealSection>
  );
}
