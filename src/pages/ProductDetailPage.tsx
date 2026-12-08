import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  FileText,
  HelpCircle,
  Layers,
  MessageSquare,
  Ruler,
  ShieldCheck,
  Star,
  Tag,
} from 'lucide-react';
import { PageLayout } from '../components/layout';
import { useSmoothScroll } from '../components/motion';
import { FaqAccordion, SizeGuideSection } from '../components/shared';
import {
  AnatomyLayers,
  ProductCard,
  ProductGallery,
  ReviewsPanel,
  SpecTable,
  VariantSelector,
} from '../components/shop';
import {
  formatInr,
  resolveProductVariation,
  useCart,
} from '../context/CartContext';
import {
  MEDIA_MANIFEST,
  PRODUCTS,
  PRODUCTS_LIST,
  SITE_REVIEWS,
  WC_PRODUCT_REVIEWS,
} from '../data';
import type {
  Product,
  ProductId,
  ReviewItem,
  UkFootSize,
} from '../types/insoleace';

type PdpTab = 'description' | 'specifications' | 'size-guide' | 'faqs' | 'reviews';

export interface ProductDetailPageProps {
  productKey?: ProductId;
}

export function ProductDetailPage({ productKey }: ProductDetailPageProps) {
  const { slug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { scrollTo } = useSmoothScroll();

  const product: Product | undefined = useMemo(() => {
    if (productKey) return PRODUCTS[productKey];
    if (slug) {
      return PRODUCTS_LIST.find((p) => p.slug === slug);
    }
    return undefined;
  }, [productKey, slug]);

  const [selectedSize, setSelectedSize] = useState<UkFootSize>('UK 8');
  const [selectedColour, setSelectedColour] = useState<'Black' | 'Brown'>(
    'Black'
  );
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<PdpTab>('description');
  const [addedReviewsByProduct, setAddedReviewsByProduct] = useState<
    Record<number, ReviewItem[]>
  >({});

  // Reset selections when switching between EVA and MCR PDPs
  useEffect(() => {
    setSelectedSize('UK 8');
    setSelectedColour(product?.colours?.[0] ?? 'Black');
    setQuantity(1);
    setActiveTab('description');
  }, [product?.id, product?.colours]);

  const baseProductReviews = useMemo(() => {
    if (!product) return [];
    const wcMatches = WC_PRODUCT_REVIEWS.filter(
      (r) => r.productId === product.id
    );
    if (wcMatches.length > 0) return wcMatches;
    return SITE_REVIEWS.filter((r) => r.reviewOfLabel?.includes('EVA'));
  }, [product]);

  const addedProductReviews = useMemo(() => {
    if (!product) return [];
    return addedReviewsByProduct[product.id] ?? [];
  }, [product, addedReviewsByProduct]);

  const totalReviewCount = baseProductReviews.length + addedProductReviews.length;

  if (!product) {
    return (
      <PageLayout
        title="Product Not Found | InsoleAce"
        description="Browse InsoleAce EVA and MCR handmade orthotic insoles."
      >
        <section className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
          <h1 className="font-display text-3xl font-semibold text-bone">
            Product Not Found
          </h1>
          <p className="mt-3 text-sm text-silver-muted">
            The orthotic insole you requested could not be found. Browse our EVA and MCR range below.
          </p>
          <Link
            to="/products/"
            className="mt-6 inline-flex items-center rounded-full bg-copper px-6 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
          >
            Browse All Insoles
          </Link>
        </section>
      </PageLayout>
    );
  }

  const isEva = product.key === 'eva';
  const reel = isEva
    ? MEDIA_MANIFEST.reels['eva-flex']
    : MEDIA_MANIFEST.reels['mcr-cushion'];
  const relatedProduct = isEva ? PRODUCTS.mcr : PRODUCTS.eva;

  const handleAddToCart = () => {
    const baseItem = resolveProductVariation(
      product.key,
      selectedSize,
      product.colours ? selectedColour : undefined
    );
    addItem({ ...baseItem, quantity }, true);
  };

  const handleBuyNow = () => {
    const baseItem = resolveProductVariation(
      product.key,
      selectedSize,
      product.colours ? selectedColour : undefined
    );
    addItem({ ...baseItem, quantity }, false);
    navigate('/1907-2/');
  };

  const handleJumpToReviews = () => {
    setActiveTab('reviews');
    scrollTo('#pdp-tabs', { offset: -88 });
  };

  const savings = Math.max(0, product.regularPriceInr - product.priceInr);

  const tabs: { id: PdpTab; label: string; icon: typeof FileText }[] = [
    { id: 'description', label: 'Description', icon: Layers },
    { id: 'specifications', label: 'Specifications', icon: FileText },
    { id: 'size-guide', label: 'Size Guide', icon: Ruler },
    { id: 'faqs', label: `FAQs (${product.faqs.length})`, icon: HelpCircle },
    {
      id: 'reviews',
      label: `Reviews (${totalReviewCount})`,
      icon: MessageSquare,
    },
  ];

  return (
    <PageLayout title={product.seoTitle} description={product.metaDescription}>
      {/* Breadcrumb + Primary Product Split */}
      <section className="border-b border-white/10 bg-obsidian ambient-glow-obsidian">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex flex-wrap items-center gap-2 font-mono text-xs text-silver-muted"
          >
            <Link to="/" className="hover:text-teal">
              Home
            </Link>
            <span>/</span>
            <Link to="/product-category/foot-orthotic/" className="hover:text-teal">
              {product.category.name}
            </Link>
            <span>/</span>
            <span className="text-bone">{product.homeCardName}</span>
          </nav>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Gallery & Studio Reel */}
            <div className="min-w-0 lg:col-span-6">
              <ProductGallery
                key={product.id}
                images={product.images}
                productName={product.homeCardName}
                reel={reel}
                onSale={product.onSale}
              />
            </div>

            {/* Right Buy Box */}
            <div className="min-w-0 space-y-6 lg:col-span-6">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {product.onSale && (
                    <span className="rounded-full bg-copper px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
                      Sale!
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald/35 bg-emerald/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-emerald">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Handmade in Meerut
                  </span>
                </div>

                <h1 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-bone sm:text-4xl">
                  {product.name}
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-1 text-copper">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-copper text-copper" />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleJumpToReviews}
                    className="font-mono text-xs text-teal underline decoration-teal/40 underline-offset-4 hover:text-alabaster"
                  >
                    ({totalReviewCount} customer reviews)
                  </button>
                </div>

                {/* Pricing */}
                <div className="mt-5 flex flex-wrap items-baseline gap-3">
                  <span
                    data-testid="pdp-sale-price"
                    className="font-display text-3xl font-semibold text-alabaster tabular-nums sm:text-4xl"
                  >
                    {formatInr(product.priceInr)}
                  </span>
                  {product.onSale && (
                    <span
                      data-testid="pdp-regular-price"
                      className="font-mono text-lg text-silver-muted line-through tabular-nums"
                    >
                      {formatInr(product.regularPriceInr)}
                    </span>
                  )}
                  {savings > 0 && (
                    <span className="rounded-full border border-emerald/40 bg-emerald/15 px-3 py-1 font-mono text-xs font-medium text-emerald tabular-nums">
                      Save {formatInr(savings)}
                    </span>
                  )}
                </div>

                <p className="mt-4 text-sm leading-relaxed text-silver-muted sm:text-base">
                  {product.shortDescription}
                </p>
              </div>

              <VariantSelector
                product={product}
                selectedSize={selectedSize}
                onSelectSize={setSelectedSize}
                selectedColour={product.colours ? selectedColour : undefined}
                onSelectColour={product.colours ? setSelectedColour : undefined}
                quantity={quantity}
                onChangeQuantity={setQuantity}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
              />

              {/* Category & Tags */}
              <div className="space-y-3 rounded-2xl border border-white/10 bg-[#15171E] p-4 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono uppercase tracking-[0.14em] text-silver-muted">
                    Category:
                  </span>
                  <Link
                    to="/product-category/foot-orthotic/"
                    className="font-medium text-teal hover:underline"
                  >
                    {product.category.name}
                  </Link>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 font-mono uppercase tracking-[0.14em] text-silver-muted">
                    <Tag className="h-3 w-3" />
                    Tags:
                  </span>
                  {product.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-white/10 bg-[#0D0E12] px-2.5 py-0.5 text-[11px] text-silver-muted"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Details Tabs */}
      <section
        id="pdp-tabs"
        className="scroll-mt-24 border-b border-white/10 bg-charcoal"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div
            role="tablist"
            aria-label="Product details tabs"
            className="mb-8 flex flex-wrap gap-2 border-b border-white/10 pb-4"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  data-testid={`pdp-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 font-mono text-xs transition ${
                    isSelected
                      ? 'border-teal bg-teal text-ink font-semibold'
                      : 'border-white/12 bg-[#15171E] text-bone/85 hover:border-white/30'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Description Tab */}
          {activeTab === 'description' && (
            <div className="space-y-8">
              <AnatomyLayers
                title={product.anatomyTitle}
                intro={product.anatomyIntro}
                layers={product.anatomyLayers}
                accent={isEva ? 'copper' : 'teal'}
              />

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {product.descriptionSections.map((sec) => (
                  <article
                    key={sec.heading}
                    className="rounded-3xl border border-white/10 bg-[#15171E] p-6"
                  >
                    <h3 className="font-display text-xl font-semibold text-bone">
                      {sec.heading}
                    </h3>
                    {sec.paragraphs.map((p) => (
                      <p
                        key={p}
                        className="mt-3 text-sm leading-relaxed text-silver-muted"
                      >
                        {p}
                      </p>
                    ))}
                    {sec.bullets && sec.bullets.length > 0 && (
                      <ul className="mt-3 space-y-2 text-sm leading-relaxed text-bone/90">
                        {sec.bullets.map((b) => (
                          <li key={b} className="flex items-start gap-2.5">
                            <span
                              className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                                isEva ? 'bg-copper' : 'bg-teal'
                              }`}
                            />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* Specifications Tab */}
          {activeTab === 'specifications' && (
            <SpecTable
              specifications={product.specifications}
              whatYouGet={product.whatYouGet}
              howToOrder={product.howToOrder}
              colours={product.colours}
            />
          )}

          {/* Size Guide Tab (synced with PDP selectedSize) */}
          {activeTab === 'size-guide' && (
            <SizeGuideSection
              selectedSize={selectedSize}
              onSelectSize={setSelectedSize}
            />
          )}

          {/* FAQs Tab (10 FAQs) */}
          {activeTab === 'faqs' && (
            <FaqAccordion
              items={product.faqs}
              title={`${product.homeCardName} — FAQs`}
              subtitle="Sizing, trimming, footwear compatibility, and Meerut craftsmanship answers."
            />
          )}

          {/* Reviews Tab */}
          {activeTab === 'reviews' && (
            <ReviewsPanel
              key={product.id}
              productId={product.id}
              productName={product.homeCardName}
              averageRating={product.averageRating}
              reviews={baseProductReviews}
              addedReviews={addedProductReviews}
              onAddReview={(review) =>
                setAddedReviewsByProduct((prev) => ({
                  ...prev,
                  [product.id]: [...(prev[product.id] ?? []), review],
                }))
              }
            />
          )}
        </div>
      </section>

      {/* Related Product */}
      <section className="bg-obsidian">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
          <div className="mb-8">
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-teal">
              Compare Our Other Formulation
            </span>
            <h2 className="mt-2 font-display text-2xl font-semibold text-bone sm:text-3xl">
              Related Orthotic Insole
            </h2>
          </div>

          <div className="max-w-2xl">
            <ProductCard
              product={relatedProduct}
              badgeLabel={
                relatedProduct.key === 'eva'
                  ? 'Sport & Sweat-Resistant'
                  : 'Diabetic & Pressure Relief'
              }
            />
          </div>
        </div>
      </section>
    </PageLayout>
  );
}
export default ProductDetailPage;
