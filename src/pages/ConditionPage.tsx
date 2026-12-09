import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Phone,
  ShoppingBag,
  Stethoscope,
} from 'lucide-react';
import { PageLayout } from '../components/layout';
import {
  KineticHeadline,
  ParallaxMedia,
  RevealSection,
  useSmoothScroll,
} from '../components/motion';
import { ComparisonTable, FaqAccordion } from '../components/shared';
import {
  formatInr,
  resolveProductVariation,
  useCart,
} from '../context/CartContext';
import {
  BRAND_INFO,
  CONDITIONS,
  CONDITIONS_LIST,
  PRODUCTS,
} from '../data';
import type { Product, UkFootSize } from '../types/insoleace';
import NotFoundPage from './NotFoundPage';

export interface ConditionPageProps {
  slug?: string;
}

export function ConditionPage({ slug }: ConditionPageProps) {
  const params = useParams<{ slug?: string }>();
  const { addItem } = useCart();
  const { scrollTo } = useSmoothScroll();

  const activeSlug = slug ?? params.slug ?? '';
  const condition = activeSlug ? CONDITIONS[activeSlug] : undefined;

  const [selectedSize, setSelectedSize] = useState<UkFootSize>('UK 8');
  const [mcrColour, setMcrColour] = useState<'Black' | 'Brown'>('Black');

  useEffect(() => {
    setSelectedSize('UK 8');
    setMcrColour('Black');
  }, [activeSlug]);

  const recommendedProducts: Product[] = useMemo(() => {
    if (!condition) return [PRODUCTS.mcr, PRODUCTS.eva];
    if (condition.recommendedMaterial === 'MCR') {
      return [PRODUCTS.mcr];
    }
    if (condition.recommendedMaterial === 'EVA') {
      return [PRODUCTS.eva];
    }
    return [PRODUCTS.mcr, PRODUCTS.eva];
  }, [condition]);

  if (!condition) {
    return <NotFoundPage />;
  }

  const isWideHeroAsset = condition.slug === 'flat-feet-fallen-arches';
  const companionProduct =
    condition.recommendedMaterial === 'MCR'
      ? PRODUCTS.eva
      : condition.recommendedMaterial === 'EVA'
        ? PRODUCTS.mcr
        : null;

  const handleQuickAdd = (product: Product) => {
    const item = resolveProductVariation(
      product.key,
      selectedSize,
      product.key === 'mcr' ? mcrColour : undefined
    );
    addItem(item, true);
  };

  return (
    <PageLayout
      title={condition.seoTitle}
      description={condition.metaDescription}
    >
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/10 bg-obsidian ambient-glow-obsidian editorial-grid-bg">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-2 font-mono text-xs text-silver-muted"
          >
            <Link to="/" className="hover:text-teal">
              Home
            </Link>
            <span>/</span>
            <Link to="/#medical-condition" className="hover:text-teal">
              Medical Conditions
            </Link>
            <span>/</span>
            <span className="text-bone">{condition.navLabel}</span>
          </nav>

          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal/35 bg-teal/10 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-teal">
                <Stethoscope className="h-3.5 w-3.5" />
                <span>Recommended: {condition.recommendedMaterial}</span>
              </div>

              <KineticHeadline
                as="h1"
                triggerOnScroll={false}
                className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-bone sm:text-5xl"
              >
                {condition.headline}
              </KineticHeadline>

              <p className="mt-4 text-base leading-relaxed text-silver-muted sm:text-lg">
                {condition.overview}
              </p>

              {/* Anchor Jump Pills */}
              <div className="mt-6 flex flex-wrap gap-2">
                {[
                  { id: '#symptoms', label: 'Symptoms' },
                  { id: '#recommended-insoles', label: 'Recommended Insoles' },
                  { id: '#comparison', label: 'EVA vs MCR' },
                  { id: '#condition-faqs', label: `FAQs (${condition.faqs.length})` },
                ].map((pill) => (
                  <a
                    key={pill.id}
                    href={pill.id}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo(pill.id, { offset: -92, duration: 0.55 });
                    }}
                    className="rounded-full border border-white/15 bg-charcoal px-3.5 py-1.5 font-mono text-xs text-silver-muted transition hover:border-teal hover:text-teal"
                  >
                    {pill.label}
                  </a>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#recommended-insoles"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollTo('#recommended-insoles', { offset: -92, duration: 0.55 });
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-copper px-6 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
                >
                  <span>Shop {condition.recommendedMaterial} Support</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href={`tel:${BRAND_INFO.whatsappNumber}`}
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-bone transition hover:border-teal hover:text-teal"
                >
                  <Phone className="h-4 w-4 text-teal" />
                  <span>{BRAND_INFO.phoneDisplay}</span>
                </a>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <ParallaxMedia
                speed={5}
                scale={1.04}
                className={`w-full overflow-hidden rounded-3xl border border-white/12 bg-charcoal shadow-2xl ${
                  isWideHeroAsset ? 'aspect-video' : 'aspect-[6/5]'
                }`}
              >
                <img
                  src={condition.imageUrl}
                  alt={condition.headline}
                  className={`h-full w-full object-cover ${
                    isWideHeroAsset ? 'object-center' : 'object-bottom'
                  }`}
                />
              </ParallaxMedia>
            </div>
          </div>
        </div>
      </section>

      {/* Clinical Breakdown: Symptoms, Pain Points, Optional Causes / Arch Collapse / Secondary Gallery */}
      <RevealSection
        as="section"
        id="symptoms"
        className="scroll-mt-24 border-b border-black/10 bg-bone text-ink editorial-grid-light"
      >
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Symptoms Checklist */}
            <div
              className={`min-w-0 rounded-3xl border border-black/10 bg-alabaster p-6 shadow-sm sm:p-8 ${
                condition.painPoints && condition.painPoints.length > 0
                  ? 'lg:col-span-7'
                  : 'lg:col-span-12'
              }`}
            >
              <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-copper">
                <Activity className="h-3.5 w-3.5" />
                <span>Clinical Indicators</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">
                Common Symptoms
              </h2>
              <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {condition.symptoms.map((symptom) => (
                  <li
                    key={symptom}
                    className="flex items-start gap-3 rounded-2xl border border-black/8 bg-bone/60 p-4 text-sm font-medium text-ink"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                    <span>{symptom}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Optional Pain Points */}
            {condition.painPoints && condition.painPoints.length > 0 && (
              <div className="min-w-0 rounded-3xl border border-black/10 bg-alabaster p-6 shadow-sm sm:p-8 lg:col-span-5">
                <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#0F766E]">
                  <AlertCircle className="h-3.5 w-3.5" />
                  <span>Localized Load Zones</span>
                </div>
                <h2 className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">
                  Primary Pain Points
                </h2>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  {condition.painPoints.map((point) => (
                    <span
                      key={point}
                      className="rounded-full border border-copper/35 bg-copper/10 px-4 py-2 text-sm font-semibold text-ink"
                    >
                      {point}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Optional Causes & Arch Collapse Note (Adult Acquired Flat Foot) */}
          {(condition.causes?.length || condition.archCollapseNote) && (
            <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {condition.causes?.map((cause) => (
                <div
                  key={cause.title}
                  className="min-w-0 rounded-3xl border border-black/10 bg-alabaster p-6 shadow-sm sm:p-8"
                >
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-copper">
                    Biomechanical Context
                  </span>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-ink">
                    {cause.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink/85 sm:text-base">
                    {cause.body}
                  </p>
                </div>
              ))}

              {condition.archCollapseNote && (
                <div className="min-w-0 rounded-3xl border border-black/10 bg-obsidian p-6 text-bone shadow-sm sm:p-8">
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-teal">
                    Tendon &amp; Ligament Mechanics
                  </span>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-bone">
                    {condition.archCollapseNote.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-silver-muted sm:text-base">
                    {condition.archCollapseNote.body}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Optional Secondary Images (Long Standing Hours) */}
          {condition.secondaryImages && condition.secondaryImages.length > 0 && (
            <div className="mt-10">
              <h3 className="font-display text-2xl font-semibold text-ink">
                Everyday Relief in Demanding Schedules
              </h3>
              <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
                {condition.secondaryImages.map((imgSrc, idx) => (
                  <div
                    key={imgSrc}
                    className="min-w-0 overflow-hidden rounded-3xl border border-black/10 bg-alabaster shadow-md"
                  >
                    <img
                      src={imgSrc}
                      alt={`${condition.headline} — support showcase ${idx + 1}`}
                      className="aspect-[4/5] w-full object-cover object-top"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </RevealSection>

      {/* Recommended Product & Direct Cart CTA */}
      <RevealSection
        as="section"
        id="recommended-insoles"
        className="scroll-mt-24 border-b border-white/10 bg-charcoal"
      >
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.22em] text-teal">
                Handcrafted Meerut Orthotics
              </span>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-bone sm:text-4xl">
                Recommended for {condition.navLabel}
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-silver-muted sm:text-base">
                Select your UK shoe size below to add directly to your cart, or inspect full clinical specifications on the product page.
              </p>
            </div>

            {/* Global Size Selector for Condition Quick-Add */}
            <div className="min-w-0">
              <label
                htmlFor="condition-size-select"
                className="block font-mono text-[11px] uppercase tracking-[0.16em] text-silver-muted"
              >
                Select UK Foot Size (Unisex)
              </label>
              <select
                id="condition-size-select"
                value={selectedSize}
                onChange={(e) => setSelectedSize(e.target.value as UkFootSize)}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-obsidian px-4 py-2.5 font-mono text-sm text-bone focus:border-teal focus:outline-none sm:w-52"
              >
                {PRODUCTS.mcr.sizes.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            className={`mt-8 grid grid-cols-1 gap-6 ${
              recommendedProducts.length > 1 ? 'lg:grid-cols-2' : ''
            }`}
          >
            {recommendedProducts.map((product) => (
              <div
                key={product.id}
                className="flex min-w-0 flex-col justify-between gap-6 rounded-3xl border border-white/12 bg-obsidian p-6 shadow-2xl sm:p-8"
              >
                <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
                  <div className="min-w-0 rounded-2xl border border-white/10 bg-charcoal p-4 sm:col-span-5">
                    <img
                      src={product.studioCutoutUrl}
                      alt={product.name}
                      className="mx-auto aspect-[4/3] w-full object-contain"
                    />
                  </div>

                  <div className="min-w-0 sm:col-span-7">
                    <span className="inline-flex rounded-full border border-emerald/40 bg-emerald/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-emerald">
                      {product.key === 'mcr'
                        ? 'Best for Diabetic, Heel & Arch Pain'
                        : 'Lightweight Sport & Daily Comfort'}
                    </span>

                    <h3 className="mt-3 font-display text-2xl font-semibold text-bone">
                      {product.name}
                    </h3>

                    <div className="mt-2 flex flex-wrap items-baseline gap-2.5">
                      <span className="font-display text-2xl font-semibold text-alabaster tabular-nums">
                        {formatInr(product.priceInr)}
                      </span>
                      <span className="font-mono text-sm text-silver-muted line-through tabular-nums">
                        {formatInr(product.regularPriceInr)}
                      </span>
                      <span className="font-mono text-xs text-teal">
                        Free Shipping India
                      </span>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-silver-muted">
                      {product.shortDescription}
                    </p>

                    {product.colours && product.colours.length > 0 && (
                      <div className="mt-4">
                        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-silver-muted">
                          MCR Colour:
                        </span>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {product.colours.map((colour) => (
                            <button
                              key={colour}
                              type="button"
                              onClick={() => setMcrColour(colour)}
                              className={`rounded-full border px-3.5 py-1.5 font-mono text-xs transition ${
                                mcrColour === colour
                                  ? 'border-teal bg-teal/15 text-teal'
                                  : 'border-white/15 bg-charcoal text-silver-muted hover:border-white/30'
                              }`}
                            >
                              {colour}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
                  <button
                    type="button"
                    data-testid={`condition-quick-add-${product.key}`}
                    onClick={() => handleQuickAdd(product)}
                    className="inline-flex items-center gap-2 rounded-full bg-copper px-6 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>
                      Add to Cart ({selectedSize}
                      {product.key === 'mcr' ? `, ${mcrColour}` : ''})
                    </span>
                  </button>

                  <Link
                    to={product.permalinkPath}
                    className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-bone transition hover:border-teal hover:text-teal"
                  >
                    <span>View Full Product</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {companionProduct && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-obsidian/70 px-5 py-4 text-sm">
              <span className="text-silver-muted">
                Looking for an alternative material? Compare with{' '}
                <strong className="text-bone">{companionProduct.name}</strong> (
                {formatInr(companionProduct.priceInr)}).
              </span>
              <Link
                to={companionProduct.permalinkPath}
                className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-teal hover:underline"
              >
                <span>Inspect {companionProduct.key.toUpperCase()}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      </RevealSection>

      {/* Comparison Table */}
      <RevealSection
        as="section"
        id="comparison"
        className="scroll-mt-24 border-b border-white/10 bg-obsidian"
      >
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <ComparisonTable
            title={`${condition.navLabel} — EVA vs MCR Comparison`}
          />
        </div>
      </RevealSection>

      {/* Condition FAQs */}
      <RevealSection
        as="section"
        id="condition-faqs"
        className="scroll-mt-24 border-b border-white/10 bg-charcoal"
      >
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <FaqAccordion
            items={condition.faqs}
            title={`${condition.navLabel} — Common FAQs`}
          />

          <div className="mt-12 border-t border-white/10 pt-8">
            <div className="font-mono text-xs uppercase tracking-[0.18em] text-silver-muted">
              Other Medical Conditions
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {CONDITIONS_LIST.filter((c) => c.slug !== condition.slug).map(
                (other) => (
                  <Link
                    key={other.slug}
                    to={other.path}
                    className="rounded-full border border-white/15 bg-obsidian px-4 py-2 text-xs font-medium text-bone/90 transition hover:border-teal hover:text-teal"
                  >
                    {other.navLabel}
                  </Link>
                )
              )}
            </div>
          </div>
        </div>
      </RevealSection>
    </PageLayout>
  );
}

export default ConditionPage;
