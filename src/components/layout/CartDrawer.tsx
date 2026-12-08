import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import {
  formatInr,
  getCartLineKey,
  useCart,
} from '../../context/CartContext';

export function CartDrawer() {
  const {
    items,
    updateQty,
    removeItem,
    totalItems,
    subtotalInr,
    isDrawerOpen,
    closeDrawer,
  } = useCart();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeDrawer();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [closeDrawer, isDrawerOpen]);

  if (!isDrawerOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={closeDrawer}
        className="fixed inset-0 bg-black/65 backdrop-blur-sm transition-opacity"
      />

      {/* Drawer Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Cart"
        data-lenis-prevent
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/12 bg-[#111319] text-bone shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div className="flex items-center gap-3">
            <ShoppingBag className="h-5 w-5 text-copper" />
            <div>
              <h2 className="font-display text-lg font-semibold text-bone">
                Your Orthotic Bag
              </h2>
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-silver-muted">
                {totalItems} {totalItems === 1 ? 'pair' : 'pairs'} selected
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close shopping cart"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/5 text-bone transition hover:border-copper hover:text-copper"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div
          data-lenis-prevent
          className="flex-1 overflow-y-auto px-6 py-5"
        >
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full border border-white/12 bg-[#1C1F28] text-silver-muted">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p className="font-display text-xl text-bone">
                Your cart is empty
              </p>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-silver-muted">
                Explore handmade medical-grade EVA and MCR corrective insoles built in Meerut.
              </p>
              <Link
                to="/products/"
                onClick={closeDrawer}
                className="mt-6 inline-flex items-center justify-center rounded-full bg-copper px-6 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
              >
                Shop Insoles
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => {
                const lineKey = getCartLineKey(item);
                const lineTotal = item.priceInr * item.quantity;

                return (
                  <li
                    key={lineKey}
                    data-testid={`cart-item-${lineKey}`}
                    className="rounded-2xl border border-white/10 bg-[#15171E] p-4"
                  >
                    <div className="flex gap-4">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-20 w-20 shrink-0 rounded-xl border border-white/10 bg-[#0D0E12] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/product/${item.slug}/`}
                            onClick={closeDrawer}
                            className="text-sm font-semibold leading-snug text-bone hover:text-teal"
                          >
                            {item.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeItem(lineKey)}
                            aria-label={`Remove ${item.name}`}
                            className="shrink-0 rounded-lg p-1 text-silver-muted transition hover:bg-white/5 hover:text-copper"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Variant pills — Unisex displayed from ProductVariation contract */}
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <span className="rounded-full border border-white/12 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-bone/90">
                            {item.footSize}
                          </span>
                          <span className="rounded-full border border-white/12 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-silver-muted">
                            Unisex
                          </span>
                          {item.colour && (
                            <span className="rounded-full border border-teal/35 bg-teal/10 px-2 py-0.5 font-mono text-[11px] text-teal">
                              {item.colour}
                            </span>
                          )}
                        </div>

                        {/* Quantity + Price */}
                        <div className="mt-3 flex items-center justify-between gap-3">
                          <div className="inline-flex items-center rounded-full border border-white/12 bg-[#0D0E12]">
                            <button
                              type="button"
                              onClick={() => updateQty(lineKey, item.quantity - 1)}
                              aria-label={`Decrease quantity of ${item.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center text-bone/80 transition hover:text-copper"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span
                              data-testid="cart-item-qty"
                              className="min-w-7 text-center font-mono text-xs text-bone tabular-nums"
                            >
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(lineKey, item.quantity + 1)}
                              aria-label={`Increase quantity of ${item.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center text-bone/80 transition hover:text-teal"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="text-right">
                            <div className="font-mono text-sm font-medium text-bone tabular-nums">
                              {formatInr(lineTotal)}
                            </div>
                            {item.regularPriceInr > item.priceInr && (
                              <div className="font-mono text-[11px] text-silver-muted line-through tabular-nums">
                                {formatInr(item.regularPriceInr * item.quantity)}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-white/10 bg-[#0D0E12] px-6 py-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-silver-muted">Subtotal</span>
              <span
                data-testid="cart-subtotal"
                className="font-display text-2xl font-semibold text-bone tabular-nums"
              >
                {formatInr(subtotalInr)}
              </span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-emerald">
              Handmade in Meerut • Pan-India shipping
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Link
                to="/cart/"
                onClick={closeDrawer}
                className="inline-flex items-center justify-center rounded-full border border-white/20 px-4 py-3 text-sm font-semibold text-bone transition hover:border-teal hover:text-teal"
              >
                View Cart
              </Link>
              <Link
                to="/1907-2/"
                onClick={closeDrawer}
                className="inline-flex items-center justify-center rounded-full bg-copper px-4 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
              >
                Checkout
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
