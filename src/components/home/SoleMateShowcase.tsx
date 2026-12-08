import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ShoppingBag, Sparkles } from 'lucide-react';
import {
  formatInr,
  resolveProductVariation,
  useCart,
} from '../../context/CartContext';
import { MEDIA_MANIFEST, PRODUCTS, SOLE_MATE_CARDS } from '../../data';
import type { UkFootSize } from '../../types/insoleace';
import { AmbientVideoReel, RevealSection } from '../motion';

export function SoleMateShowcase() {
  const { addItem } = useCart();

  const [evaSize, setEvaSize] = useState<UkFootSize>('UK 8');
  const [mcrSize, setMcrSize] = useState<UkFootSize>('UK 8');
  const [mcrColour, setMcrColour] = useState<'Black' | 'Brown'>('Black');

  return (
    <RevealSection
      as="section"
      className="border-b border-white/10 bg-charcoal"
    >
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.22em] text-copper">
              <Sparkles className="h-3.5 w-3.5" />
              Find Your Sole-Mate
            </span>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-bone sm:text-4xl">
              EVA &amp; MCR Upper-Corrective Insoles
            </h2>
          </div>
          <p className="max-w-xl text-sm leading-relaxed text-silver-muted sm:text-base">
            Two medical-grade orthotic formulations crafted in Meerut. Select your UK foot size (Unisex) and add directly to cart or explore full clinical specifications.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {SOLE_MATE_CARDS.map((card) => {
            const isEva = card.id === 'eva';
            const product = PRODUCTS[card.id];
            const reel = isEva
              ? MEDIA_MANIFEST.reels['eva-flex']
              : MEDIA_MANIFEST.reels['mcr-cushion'];
            const activeSize = isEva ? evaSize : mcrSize;
            const setActiveSize = isEva ? setEvaSize : setMcrSize;

            const handleQuickAdd = () => {
              addItem(
                resolveProductVariation(
                  card.id,
                  activeSize,
                  isEva ? undefined : mcrColour
                ),
                true
              );
            };

            return (
              <article
                key={card.id}
                className={`group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-3xl border bg-[#15171E] p-5 shadow-2xl transition-all duration-500 sm:p-6
                  ${isEva
                    ? 'border-white/12 hover:-translate-y-1 hover:border-copper/35 hover:shadow-[0_12px_48px_rgba(205,133,63,0.14),0_0_0_1px_rgba(205,133,63,0.08)]'
                    : 'border-white/12 hover:-translate-y-1 hover:border-teal/35 hover:shadow-[0_12px_48px_rgba(94,234,212,0.12),0_0_0_1px_rgba(94,234,212,0.08)]'
                  }`}
              >
                {/* Top-edge colour glow that fades in on hover */}
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-32 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                  style={{
                    background: isEva
                      ? 'radial-gradient(ellipse 70% 60% at 50% 0%, rgba(205,133,63,0.12) 0%, transparent 100%)'
                      : 'radial-gradient(ellipse 70% 60% at 50% 0%, rgba(94,234,212,0.10) 0%, transparent 100%)',
                  }}
                  aria-hidden="true"
                />
                {/* Bottom shimmer line */}
                <div
                  className={`pointer-events-none absolute bottom-0 left-6 right-6 h-px opacity-0 transition-opacity duration-500 group-hover:opacity-100 ${
                    isEva
                      ? 'bg-gradient-to-r from-transparent via-copper/50 to-transparent'
                      : 'bg-gradient-to-r from-transparent via-teal/40 to-transparent'
                  }`}
                  aria-hidden="true"
                />

                <div className="relative z-10">
                  {/* Photo + Aspect-Video Motion Reel */}
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div className="aspect-video overflow-hidden rounded-2xl border border-white/10 bg-[#0D0E12] transition-all duration-500 group-hover:border-white/20">
                      <img
                        src={card.imageUrl}
                        alt={card.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <AmbientVideoReel
                      mp4Url={reel.mp4Url}
                      webmUrl={reel.webmUrl}
                      posterUrl={reel.posterUrl}
                      ariaLabel={reel.ariaLabel}
                      className="aspect-video w-full transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                  </div>

                  {/* Header + INR Price */}
                  <div className="mt-6 flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {product.onSale && (
                          <span className="rounded-full bg-copper px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
                            Sale!
                          </span>
                        )}
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors duration-300 ${
                            isEva
                              ? 'border-copper/40 bg-copper/12 text-copper group-hover:border-copper/60 group-hover:bg-copper/18'
                              : 'border-emerald/40 bg-emerald/12 text-emerald group-hover:border-emerald/60 group-hover:bg-emerald/18'
                          }`}
                        >
                          {isEva ? 'Impact & Sport • Unisex' : 'Diabetic & Pressure Relief • Unisex'}
                        </span>
                      </div>
                      <h3 className={`mt-2.5 font-display text-2xl font-semibold text-bone transition-colors duration-300 ${isEva ? 'group-hover:text-copper' : 'group-hover:text-teal'}`}>
                        {card.title}
                      </h3>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className={`font-display text-2xl font-semibold tabular-nums transition-colors duration-300 ${isEva ? 'text-alabaster group-hover:text-copper' : 'text-alabaster group-hover:text-teal'}`}>
                        {formatInr(product.priceInr)}
                      </div>
                      {product.onSale && (
                        <div className="font-mono text-xs text-silver-muted line-through tabular-nums">
                          {formatInr(product.regularPriceInr)}
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-silver-muted transition-colors duration-300 group-hover:text-bone/80">
                    {card.subtitle}
                  </p>

                  {/* Verbatim Bullets */}
                  <ul className="mt-4 space-y-2 border-t border-white/10 pt-4 text-sm leading-relaxed text-bone/90">
                    {card.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2.5">
                        <span
                          className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full transition-all duration-300 ${
                            isEva
                              ? 'bg-copper group-hover:scale-125 group-hover:shadow-[0_0_4px_rgba(205,133,63,0.8)]'
                              : 'bg-teal group-hover:scale-125 group-hover:shadow-[0_0_4px_rgba(94,234,212,0.8)]'
                          }`}
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Quick Size Picker */}
                  <div className="mt-5 border-t border-white/10 pt-4">
                    <span className="block font-mono text-[11px] uppercase tracking-[0.18em] text-silver-muted">
                      Select Foot Size (Unisex)
                    </span>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {product.sizes.map((size) => {
                        const selected = activeSize === size;
                        return (
                          <button
                            key={size}
                            type="button"
                            onClick={() => setActiveSize(size)}
                            aria-pressed={selected}
                            className={`rounded-full border px-2.5 py-1 font-mono text-xs transition-all duration-200 ${
                              selected
                                ? isEva
                                  ? 'border-copper bg-copper text-ink font-semibold shadow-[0_0_8px_rgba(205,133,63,0.4)]'
                                  : 'border-teal bg-teal text-ink font-semibold shadow-[0_0_8px_rgba(94,234,212,0.4)]'
                                : 'border-white/12 bg-[#0D0E12] text-bone/85 hover:border-white/30 hover:bg-white/5'
                            }`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>

                    {!isEva && product.colours && (
                      <div className="mt-3">
                        <span className="block font-mono text-[11px] uppercase tracking-[0.18em] text-silver-muted">
                          Colour Option
                        </span>
                        <div className="mt-1.5 flex flex-wrap gap-2">
                          {product.colours.map((colour) => {
                            const active = mcrColour === colour;
                            return (
                              <button
                                key={colour}
                                type="button"
                                onClick={() => setMcrColour(colour)}
                                aria-pressed={active}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs transition-all duration-200 ${
                                  active
                                    ? 'border-teal bg-teal/15 text-teal font-semibold shadow-[0_0_8px_rgba(94,234,212,0.3)]'
                                    : 'border-white/12 bg-[#0D0E12] text-bone/85 hover:border-white/30 hover:bg-white/5'
                                }`}
                              >
                                {active && <Check className="h-3 w-3" />}
                                <span>{colour}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="relative z-10 mt-6 flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleQuickAdd}
                    data-testid={`home-add-${card.id}`}
                    className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-ink transition-all duration-200 active:scale-95 ${
                      isEva
                        ? 'bg-copper hover:bg-[#ff7f50] hover:shadow-[0_0_20px_rgba(205,133,63,0.4)]'
                        : 'bg-teal hover:bg-[#5eead4] hover:shadow-[0_0_20px_rgba(94,234,212,0.35)]'
                    }`}
                  >
                    <ShoppingBag className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                    <span>
                      {isEva
                        ? `Shop Now • ${activeSize}`
                        : `Shop Now • ${activeSize} (${mcrColour})`}
                    </span>
                  </button>

                  <Link
                    to={card.readMoreHref}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-bone transition-all duration-200 hover:border-white/40 hover:bg-white/10 hover:gap-2.5"
                  >
                    <span>Read More</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </RevealSection>
  );
}
