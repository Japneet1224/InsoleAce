import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
} from 'lucide-react';
import { PageLayout } from '../components/layout';
import {
  formatInr,
  getCartLineKey,
  useCart,
} from '../context/CartContext';
import { PAGE_METADATA } from '../data';

export function CartPage() {
  const { items, totalItems, subtotalInr, updateQty, removeItem } = useCart();
  const [couponCode, setCouponCode] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);

  const meta = PAGE_METADATA['/cart/'];

  const totalSavings = useMemo(
    () =>
      items.reduce(
        (sum, item) =>
          sum +
          Math.max(0, item.regularPriceInr - item.priceInr) * item.quantity,
        0
      ),
    [items]
  );

  const handleCouponSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = couponCode.trim();
    if (!code) {
      setCouponFeedback('Please enter a coupon code.');
      return;
    }
    setCouponFeedback(
      `Coupon "${code.toUpperCase()}" is not valid or has expired — direct-from-maker sale pricing is already applied.`
    );
  };

  return (
    <PageLayout title={meta.title} description={meta.description}>
      <section className="border-b border-white/10 bg-obsidian ambient-glow-obsidian">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex items-center gap-2 font-mono text-xs text-silver-muted"
          >
            <Link to="/" className="hover:text-teal">
              Home
            </Link>
            <span>/</span>
            <span className="text-bone">Cart</span>
          </nav>

          <h1 className="font-display text-3xl font-semibold tracking-tight text-bone sm:text-5xl">
            Shopping Cart
          </h1>
          <p className="mt-2 font-mono text-xs text-silver-muted">
            {totalItems > 0
              ? `${totalItems} item${totalItems > 1 ? 's' : ''} ready for handmade dispatch from Meerut`
              : 'Review your orthotic insole selections'}
          </p>
        </div>
      </section>

      <section className="bg-charcoal">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          {items.length === 0 ? (
            <div
              data-testid="empty-cart-state"
              className="mx-auto max-w-xl rounded-3xl border border-white/12 bg-[#15171E] p-8 text-center shadow-2xl sm:p-12"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-[#0D0E12] text-teal">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-semibold text-bone">
                Your cart is currently empty.
              </h2>
              <p className="mt-2 text-sm text-silver-muted">
                Browse our handmade EVA and MCR Upper-Corrective orthotic insoles to get started.
              </p>
              <Link
                to="/products/"
                data-testid="return-to-shop"
                className="mt-7 inline-flex items-center gap-2 rounded-full bg-copper px-6 py-3.5 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
              >
                <span>Return to shop</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Line Items & Coupon */}
              <div className="min-w-0 space-y-5 lg:col-span-8">
                <div className="space-y-4">
                  {items.map((item) => {
                    const lineKey = getCartLineKey(item);
                    const lineTotal = item.priceInr * item.quantity;
                    return (
                      <article
                        key={lineKey}
                        data-testid={`cart-line-${lineKey}`}
                        className="flex flex-col gap-4 rounded-3xl border border-white/12 bg-[#15171E] p-4 shadow-xl sm:flex-row sm:items-center sm:p-5"
                      >
                        <Link
                          to={`/product/${item.slug}/`}
                          className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#F6F2EA] p-2"
                        >
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-full w-full object-contain"
                          />
                        </Link>

                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/product/${item.slug}/`}
                            className="font-display text-lg font-semibold text-bone hover:text-teal"
                          >
                            {item.name}
                          </Link>

                          <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[11px] text-silver-muted">
                            <span className="rounded-full border border-white/10 bg-[#0D0E12] px-2.5 py-0.5 text-bone">
                              {item.footSize}
                            </span>
                            <span className="rounded-full border border-white/10 bg-[#0D0E12] px-2.5 py-0.5">
                              Unisex
                            </span>
                            {item.colour && (
                              <span className="rounded-full border border-teal/35 bg-teal/10 px-2.5 py-0.5 text-teal">
                                {item.colour}
                              </span>
                            )}
                          </div>

                          <div className="mt-2 flex items-baseline gap-2 font-mono text-xs tabular-nums">
                            <span className="text-bone">
                              {formatInr(item.priceInr)} each
                            </span>
                            {item.regularPriceInr > item.priceInr && (
                              <span className="text-silver-muted line-through">
                                {formatInr(item.regularPriceInr)}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Qty & Line Total */}
                        <div className="flex flex-wrap items-center justify-between gap-4 sm:flex-col sm:items-end">
                          <div className="font-display text-xl font-semibold text-alabaster tabular-nums">
                            {formatInr(lineTotal)}
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="inline-flex h-9 items-center rounded-full border border-white/15 bg-[#0D0E12] px-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQty(lineKey, item.quantity - 1)
                                }
                                aria-label={`Decrease quantity of ${item.name}`}
                                data-testid={`cart-qty-dec-${lineKey}`}
                                className="flex h-7 w-7 items-center justify-center rounded-full text-bone transition hover:bg-white/10"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span
                                data-testid={`cart-qty-val-${lineKey}`}
                                className="min-w-7 text-center font-mono text-xs font-semibold text-alabaster tabular-nums"
                              >
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQty(lineKey, item.quantity + 1)
                                }
                                aria-label={`Increase quantity of ${item.name}`}
                                data-testid={`cart-qty-inc-${lineKey}`}
                                className="flex h-7 w-7 items-center justify-center rounded-full text-bone transition hover:bg-white/10"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeItem(lineKey)}
                              aria-label={`Remove ${item.name}`}
                              data-testid={`cart-remove-${lineKey}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#0D0E12] text-silver-muted transition hover:border-copper/60 hover:text-copper"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Coupon Form */}
                <form
                  onSubmit={handleCouponSubmit}
                  className="rounded-3xl border border-white/10 bg-[#15171E] p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                      <Tag className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-muted" />
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        placeholder="Coupon code"
                        aria-label="Coupon code"
                        className="w-full rounded-full border border-white/15 bg-[#0D0E12] py-2.5 pl-10 pr-4 text-sm text-bone placeholder:text-silver-muted/60 focus:border-teal focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-semibold text-bone transition hover:border-teal hover:text-teal"
                    >
                      Apply coupon
                    </button>
                  </div>
                  {couponFeedback && (
                    <p
                      role="status"
                      className="mt-3 font-mono text-xs text-silver-muted"
                    >
                      {couponFeedback}
                    </p>
                  )}
                </form>

                <Link
                  to="/products/"
                  className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-teal hover:text-alabaster"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Continue Shopping</span>
                </Link>
              </div>

              {/* Cart Totals Card */}
              <div className="min-w-0 lg:col-span-4">
                <div className="sticky top-24 rounded-3xl border border-white/12 bg-[#15171E] p-6 shadow-2xl">
                  <h2 className="font-display text-2xl font-semibold text-bone">
                    Cart Totals
                  </h2>

                  <dl className="mt-5 space-y-3 border-b border-white/10 pb-5 text-sm">
                    <div className="flex items-center justify-between">
                      <dt className="text-silver-muted">Subtotal</dt>
                      <dd
                        data-testid="cart-subtotal"
                        className="font-mono font-semibold text-bone tabular-nums"
                      >
                        {formatInr(subtotalInr)}
                      </dd>
                    </div>
                    {totalSavings > 0 && (
                      <div className="flex items-center justify-between">
                        <dt className="text-silver-muted">Savings from MRP</dt>
                        <dd className="font-mono font-medium text-emerald tabular-nums">
                          -{formatInr(totalSavings)}
                        </dd>
                      </div>
                    )}
                    <div className="flex items-start justify-between gap-4">
                      <dt className="text-silver-muted">Shipping</dt>
                      <dd className="text-right font-mono text-xs text-emerald">
                        Free Pan-India Shipping — dispatched from Meerut
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 flex items-baseline justify-between">
                    <span className="font-display text-lg font-semibold text-bone">
                      Total
                    </span>
                    <span
                      data-testid="cart-total"
                      className="font-display text-2xl font-semibold text-alabaster tabular-nums"
                    >
                      {formatInr(subtotalInr)}
                    </span>
                  </div>

                  <Link
                    to="/1907-2/"
                    data-testid="proceed-to-checkout"
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-copper px-6 py-3.5 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
                  >
                    <span>Proceed to checkout</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>

                  <div className="mt-4 flex items-center justify-center gap-2 font-mono text-[11px] text-silver-muted">
                    <ShieldCheck className="h-4 w-4 text-emerald" />
                    <span>7-Day Size &amp; Fit Exchange • Razorpay Secured</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </PageLayout>
  );
}
export default CartPage;
