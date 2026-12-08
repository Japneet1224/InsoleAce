import { Check, CheckCircle2, Minus, Plus, ShoppingBag, Zap } from 'lucide-react';
import { formatInr } from '../../context/CartContext';
import type { Product, UkFootSize } from '../../types/insoleace';

export interface VariantSelectorProps {
  product: Product;
  selectedSize: UkFootSize;
  onSelectSize: (size: UkFootSize) => void;
  selectedColour?: 'Black' | 'Brown';
  onSelectColour?: (colour: 'Black' | 'Brown') => void;
  quantity: number;
  onChangeQuantity: (qty: number) => void;
  onAddToCart: () => void;
  onBuyNow: () => void;
}

export function VariantSelector({
  product,
  selectedSize,
  onSelectSize,
  selectedColour,
  onSelectColour,
  quantity,
  onChangeQuantity,
  onAddToCart,
  onBuyNow,
}: VariantSelectorProps) {
  const isEva = product.key === 'eva';
  const activeVariation =
    product.variations.find((v) => v.footSize === selectedSize) ??
    product.variations[0];

  return (
    <div className="space-y-5 rounded-3xl border border-white/12 bg-[#15171E] p-5 shadow-xl sm:p-6">
      {/* Gender & SKU Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs uppercase tracking-[0.16em] text-silver-muted">
            Gender:
          </span>
          <span className="rounded-full border border-white/15 bg-[#0D0E12] px-3 py-1 font-mono text-xs font-medium text-bone">
            {activeVariation.gender}
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="inline-flex items-center gap-1 text-emerald">
            <CheckCircle2 className="h-3.5 w-3.5" />
            In Stock
          </span>
          <span className="text-white/25">|</span>
          <span className="text-silver-muted">SKU: {activeVariation.sku}</span>
        </div>
      </div>

      {/* Foot Size Selector */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs uppercase tracking-[0.16em] text-silver-muted">
            Foot Size (UK) *
          </span>
          <span className="font-mono text-xs font-semibold text-teal">
            Selected: {selectedSize}
          </span>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {product.sizes.map((size) => {
            const active = selectedSize === size;
            return (
              <button
                key={size}
                type="button"
                onClick={() => onSelectSize(size)}
                aria-pressed={active}
                data-testid={`size-option-${size.toLowerCase().replace(/\s+/g, '-')}`}
                className={`rounded-full border px-3.5 py-1.5 font-mono text-xs transition ${
                  active
                    ? isEva
                      ? 'border-copper bg-copper font-semibold text-ink'
                      : 'border-teal bg-teal font-semibold text-ink'
                    : 'border-white/15 bg-[#0D0E12] text-bone/85 hover:border-white/35'
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      {/* Colour Selector (MCR only) */}
      {product.colours && product.colours.length > 0 && onSelectColour && (
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs uppercase tracking-[0.16em] text-silver-muted">
              Colour *
            </span>
            <span className="font-mono text-xs font-semibold text-teal">
              {selectedColour ?? product.colours[0]}
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2.5">
            {product.colours.map((colour) => {
              const active = (selectedColour ?? product.colours?.[0]) === colour;
              return (
                <button
                  key={colour}
                  type="button"
                  onClick={() => onSelectColour(colour)}
                  aria-pressed={active}
                  data-testid={`colour-${colour.toLowerCase()}`}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 font-mono text-xs transition ${
                    active
                      ? 'border-teal bg-teal/15 font-semibold text-teal'
                      : 'border-white/15 bg-[#0D0E12] text-bone/85 hover:border-white/35'
                  }`}
                >
                  <span
                    className={`h-3 w-3 rounded-full border border-white/30 ${
                      colour === 'Black' ? 'bg-[#141414]' : 'bg-[#6F4E37]'
                    }`}
                  />
                  <span>{colour}</span>
                  {active && <Check className="h-3.5 w-3.5" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Quantity & Action Buttons */}
      <div className="flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center">
        <div className="inline-flex h-12 items-center justify-between rounded-full border border-white/15 bg-[#0D0E12] px-2 sm:w-36">
          <button
            type="button"
            onClick={() => onChangeQuantity(Math.max(1, quantity - 1))}
            aria-label="Decrease quantity"
            className="flex h-8 w-8 items-center justify-center rounded-full text-bone transition hover:bg-white/10"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span
            data-testid="pdp-qty-value"
            className="font-mono text-sm font-semibold text-alabaster tabular-nums"
          >
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => onChangeQuantity(quantity + 1)}
            aria-label="Increase quantity"
            className="flex h-8 w-8 items-center justify-center rounded-full text-bone transition hover:bg-white/10"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onAddToCart}
          data-testid="pdp-add-to-cart"
          className={`inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold text-ink transition ${
            isEva
              ? 'bg-copper hover:bg-[#ff7f50]'
              : 'bg-teal hover:bg-[#5eead4]'
          }`}
        >
          <ShoppingBag className="h-4 w-4" />
          <span>
            Add to Cart — {formatInr(activeVariation.priceInr * quantity)}
          </span>
        </button>

        <button
          type="button"
          onClick={onBuyNow}
          data-testid="pdp-buy-now"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 text-sm font-semibold text-bone transition hover:border-copper hover:text-copper"
        >
          <Zap className="h-4 w-4 text-copper" />
          <span>Buy Now</span>
        </button>
      </div>
    </div>
  );
}
