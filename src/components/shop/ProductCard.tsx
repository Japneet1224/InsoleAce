import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag, Star } from 'lucide-react';
import {
  formatInr,
  resolveProductVariation,
  useCart,
} from '../../context/CartContext';
import type { Product } from '../../types/insoleace';

export interface ProductCardProps {
  product: Product;
  badgeLabel?: string;
  showQuickAdd?: boolean;
}

export function ProductCard({
  product,
  badgeLabel,
  showQuickAdd = true,
}: ProductCardProps) {
  const { addItem } = useCart();
  const isEva = product.key === 'eva';
  const savings = Math.max(0, product.regularPriceInr - product.priceInr);
  const coverImage = product.images[0]?.src ?? product.studioCutoutUrl;

  const handleQuickAdd = () => {
    addItem(
      resolveProductVariation(
        product.key,
        'UK 8',
        product.colours ? product.colours[0] : undefined
      ),
      true
    );
  };

  return (
    <article
      data-testid={`product-card-${product.key}`}
      className="group flex min-w-0 flex-col justify-between overflow-hidden rounded-3xl border border-white/12 bg-[#15171E] p-5 shadow-2xl transition duration-300 hover:border-teal/50 sm:p-6"
    >
      <div>
        {/* Image Stage */}
        <Link
          to={product.permalinkPath}
          className="relative block aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-[#F6F2EA]"
        >
          <img
            src={coverImage}
            alt={product.images[0]?.alt ?? product.name}
            className="h-full w-full object-contain p-4 transition duration-500 group-hover:scale-105"
          />

          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            {product.onSale && (
              <span className="rounded-full bg-copper px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink shadow">
                Sale!
              </span>
            )}
            {badgeLabel && (
              <span className="rounded-full border border-white/15 bg-obsidian/85 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-teal backdrop-blur-md">
                {badgeLabel}
              </span>
            )}
          </div>

          {savings > 0 && (
            <span className="absolute bottom-3 right-3 rounded-full border border-emerald/40 bg-obsidian/90 px-2.5 py-1 font-mono text-[11px] font-medium text-emerald tabular-nums">
              Save {formatInr(savings)}
            </span>
          )}
        </Link>

        {/* Category & Rating */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full border border-white/12 bg-[#0D0E12] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-teal">
            {product.category.name}
          </span>
          <div className="inline-flex items-center gap-1.5 font-mono text-xs text-silver-muted tabular-nums">
            <Star className="h-3.5 w-3.5 fill-copper text-copper" />
            <span className="font-semibold text-bone">
              {product.averageRating.toFixed(1)}
            </span>
            <span>({product.reviewCount})</span>
          </div>
        </div>

        {/* Title & Summary */}
        <Link to={product.permalinkPath} className="mt-3 block">
          <h2 className="font-display text-2xl font-semibold text-bone transition group-hover:text-teal">
            {product.homeCardName}
          </h2>
        </Link>
        <p className="mt-1 font-mono text-xs text-silver-muted">
          {product.name}
        </p>

        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-silver-muted">
          {product.shortDescription}
        </p>

        {/* Variant Metadata Pills */}
        <div className="mt-4 flex flex-wrap gap-1.5 font-mono text-[11px] text-silver-muted">
          <span className="rounded-full border border-white/10 bg-[#0D0E12] px-2.5 py-0.5">
            Unisex
          </span>
          <span className="rounded-full border border-white/10 bg-[#0D0E12] px-2.5 py-0.5">
            UK 3 – UK 12
          </span>
          {product.colours && (
            <span className="rounded-full border border-white/10 bg-[#0D0E12] px-2.5 py-0.5">
              {product.colours.join(' / ')}
            </span>
          )}
        </div>
      </div>

      {/* Pricing & CTAs */}
      <div className="mt-6 border-t border-white/10 pt-5">
        <div className="flex items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <span
              data-testid={`product-price-${product.key}`}
              className="font-display text-2xl font-semibold text-alabaster tabular-nums"
            >
              {formatInr(product.priceInr)}
            </span>
            {product.onSale && (
              <span className="font-mono text-sm text-silver-muted line-through tabular-nums">
                {formatInr(product.regularPriceInr)}
              </span>
            )}
          </div>
          <span className="font-mono text-[11px] text-emerald">
            Free Shipping
          </span>
        </div>

        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <Link
            to={product.permalinkPath}
            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-ink transition ${
              isEva
                ? 'bg-copper hover:bg-[#ff7f50]'
                : 'bg-teal hover:bg-[#5eead4]'
            }`}
          >
            <span>Select Options</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          {showQuickAdd && (
            <button
              type="button"
              onClick={handleQuickAdd}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-3 text-sm font-semibold text-bone transition hover:border-teal hover:text-teal"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Quick Add (UK 8)</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
