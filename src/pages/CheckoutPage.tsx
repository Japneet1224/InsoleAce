import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { PageLayout } from '../components/layout';
import { useSmoothScroll } from '../components/motion';
import {
  formatInr,
  getCartLineKey,
  useCart,
} from '../context/CartContext';
import { BRAND_INFO, PAGE_METADATA } from '../data';
import type { CartItem } from '../types/insoleace';

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

interface CompletedOrderSnapshot {
  orderId: string;
  customerName: string;
  email: string;
  phone: string;
  addressSummary: string;
  items: CartItem[];
  totalInr: number;
  paymentMethod: string;
}

interface BillingFormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  pin: string;
  orderNotes: string;
  shipDifferent: boolean;
  shipStreet: string;
  shipCity: string;
  shipState: string;
  shipPin: string;
  termsAccepted: boolean;
}

const INITIAL_FORM: BillingFormState = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  street: '',
  city: '',
  state: 'Uttar Pradesh',
  pin: '',
  orderNotes: '',
  shipDifferent: false,
  shipStreet: '',
  shipCity: '',
  shipState: 'Uttar Pradesh',
  shipPin: '',
  termsAccepted: false,
};

export function CheckoutPage() {
  const { items, subtotalInr, clearCart } = useCart();
  const { scrollTo } = useSmoothScroll();
  const [form, setForm] = useState<BillingFormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [completedOrder, setCompletedOrder] =
    useState<CompletedOrderSnapshot | null>(null);

  const meta = PAGE_METADATA['/1907-2/'];

  const updateField = <K extends keyof BillingFormState>(
    key: K,
    value: BillingFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const validate = (): Record<string, string> => {
    const nextErrors: Record<string, string> = {};
    if (!form.firstName.trim()) {
      nextErrors.firstName = 'Billing first name is required.';
    }
    if (!form.lastName.trim()) {
      nextErrors.lastName = 'Billing last name is required.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid billing email address.';
    }
    const cleanPhone = form.phone.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanPhone.slice(-10)) || cleanPhone.length < 10) {
      nextErrors.phone = 'Please enter a valid 10-digit Indian phone number.';
    }
    if (!form.street.trim()) {
      nextErrors.street = 'Street address is required.';
    }
    if (!form.city.trim()) {
      nextErrors.city = 'Town / City is required.';
    }
    if (!form.state.trim()) {
      nextErrors.state = 'State is required.';
    }
    if (!/^\d{6}$/.test(form.pin.trim())) {
      nextErrors.pin = 'Please enter a valid 6-digit PIN code.';
    }

    if (form.shipDifferent) {
      if (!form.shipStreet.trim()) {
        nextErrors.shipStreet = 'Shipping street address is required.';
      }
      if (!form.shipCity.trim()) {
        nextErrors.shipCity = 'Shipping city is required.';
      }
      if (!form.shipState.trim()) {
        nextErrors.shipState = 'Shipping state is required.';
      }
      if (!/^\d{6}$/.test(form.shipPin.trim())) {
        nextErrors.shipPin = 'Please enter a valid 6-digit shipping PIN code.';
      }
    }

    if (!form.termsAccepted) {
      nextErrors.termsAccepted =
        'Please read and accept the website terms and conditions.';
    }
    return nextErrors;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const orderNum = `IA-${Date.now().toString().slice(-6)}`;
    const addressSummary = form.shipDifferent
      ? `${form.shipStreet.trim()}, ${form.shipCity.trim()}, ${form.shipState} - ${form.shipPin.trim()}`
      : `${form.street.trim()}, ${form.city.trim()}, ${form.state} - ${form.pin.trim()}`;

    setCompletedOrder({
      orderId: orderNum,
      customerName: `${form.firstName.trim()} ${form.lastName.trim()}`,
      email: form.email.trim(),
      phone: form.phone.trim(),
      addressSummary,
      items: [...items],
      totalInr: subtotalInr,
      paymentMethod: 'Razorpay (Cards, UPI, NetBanking, Wallets)',
    });
    clearCart();
    scrollTo(0, { duration: 0.45 });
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
            <Link to="/cart/" className="hover:text-teal">
              Cart
            </Link>
            <span>/</span>
            <span className="text-bone">Checkout</span>
          </nav>

          <h1 className="font-display text-3xl font-semibold tracking-tight text-bone sm:text-5xl">
            Checkout
          </h1>
          <p className="mt-2 font-mono text-xs text-silver-muted">
            Direct dispatch from InsoleAce Meerut workshop • Free Pan-India shipping
          </p>
        </div>
      </section>

      <section className="bg-charcoal">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          {/* Empty-Cart Guard */}
          {items.length === 0 && !completedOrder && (
            <div
              data-testid="checkout-empty-guard"
              className="mx-auto max-w-xl rounded-3xl border border-white/12 bg-[#15171E] p-8 text-center shadow-2xl sm:p-12"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-[#0D0E12] text-copper">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-semibold text-bone">
                Your cart is currently empty.
              </h2>
              <p className="mt-2 text-sm text-silver-muted">
                Checkout is not available while your cart is empty. Add EVA or MCR insoles before proceeding to checkout.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/products/"
                  className="inline-flex items-center gap-2 rounded-full bg-copper px-6 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
                >
                  <span>Browse Products</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/cart/"
                  className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-bone transition hover:border-teal hover:text-teal"
                >
                  Return to Cart
                </Link>
              </div>
            </div>
          )}

          {/* Completed Order Confirmation Receipt */}
          {completedOrder && (
            <div
              id="checkout-confirmation"
              data-testid="checkout-confirmation"
              className="scroll-mt-24 mx-auto max-w-3xl rounded-3xl border border-emerald/40 bg-[#15171E] p-6 shadow-2xl sm:p-10"
            >
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald/15 text-emerald">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <span className="font-mono text-xs uppercase tracking-[0.18em] text-emerald">
                    Order Confirmed • {completedOrder.orderId}
                  </span>
                  <h2 className="font-display text-2xl font-semibold text-bone sm:text-3xl">
                    Thank you, {completedOrder.customerName}
                  </h2>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-white/10 bg-[#0D0E12] p-5 text-sm sm:grid-cols-2">
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-silver-muted">
                    Payment Gateway
                  </div>
                  <div className="mt-1 font-medium text-teal">
                    {completedOrder.paymentMethod}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-silver-muted">
                    Total Paid
                  </div>
                  <div className="mt-1 font-display text-xl font-semibold text-alabaster tabular-nums">
                    {formatInr(completedOrder.totalInr)}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-silver-muted">
                    Delivery Destination
                  </div>
                  <div className="mt-1 text-bone/90">
                    {completedOrder.addressSummary} • {completedOrder.phone} •{' '}
                    {completedOrder.email}
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-2 border-t border-white/10 pt-5 text-sm">
                <div className="font-mono text-xs uppercase tracking-[0.16em] text-silver-muted">
                  Ordered Pairs
                </div>
                {completedOrder.items.map((item) => (
                  <div
                    key={getCartLineKey(item)}
                    className="flex items-center justify-between gap-3 text-bone/90"
                  >
                    <span>
                      {item.name} ({item.footSize}, Unisex
                      {item.colour ? `, ${item.colour}` : ''}) × {item.quantity}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatInr(item.priceInr * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <p className="mt-6 text-xs leading-relaxed text-silver-muted">
                Dispatched directly from our Meerut unit ({BRAND_INFO.address}). Includes our 7-day size &amp; fit exchange policy. For urgent sizing questions call {BRAND_INFO.phoneDisplay}.
              </p>

              <Link
                to="/products/"
                className="mt-7 inline-flex items-center gap-2 rounded-full bg-copper px-6 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
              >
                <span>Continue Shopping</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}

          {/* Active Checkout Form */}
          {items.length > 0 && !completedOrder && (
            <form
              onSubmit={handleSubmit}
              noValidate
              data-testid="checkout-form"
              className="grid grid-cols-1 gap-8 lg:grid-cols-12"
            >
              {/* Left Billing & Shipping */}
              <div className="min-w-0 space-y-6 lg:col-span-7">
                {Object.keys(errors).length > 0 && (
                  <div
                    role="alert"
                    data-testid="checkout-error-summary"
                    className="rounded-2xl border border-copper/60 bg-copper/15 p-4 text-sm text-bone"
                  >
                    Please review the highlighted checkout fields below before placing your order.
                  </div>
                )}

                <div className="rounded-3xl border border-white/12 bg-[#15171E] p-6 shadow-xl">
                  <h2 className="font-display text-2xl font-semibold text-bone">
                    Billing Details
                  </h2>

                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="billing-first-name"
                        className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                      >
                        First Name *
                      </label>
                      <input
                        id="billing-first-name"
                        type="text"
                        value={form.firstName}
                        aria-invalid={Boolean(errors.firstName)}
                        onChange={(e) => updateField('firstName', e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0D0E12] px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
                      />
                      {errors.firstName && (
                        <p className="mt-1 text-xs text-copper">
                          {errors.firstName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="billing-last-name"
                        className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                      >
                        Last Name *
                      </label>
                      <input
                        id="billing-last-name"
                        type="text"
                        value={form.lastName}
                        aria-invalid={Boolean(errors.lastName)}
                        onChange={(e) => updateField('lastName', e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0D0E12] px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
                      />
                      {errors.lastName && (
                        <p className="mt-1 text-xs text-copper">
                          {errors.lastName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="billing-email"
                        className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                      >
                        Email Address *
                      </label>
                      <input
                        id="billing-email"
                        type="email"
                        value={form.email}
                        aria-invalid={Boolean(errors.email)}
                        onChange={(e) => updateField('email', e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0D0E12] px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
                      />
                      {errors.email && (
                        <p className="mt-1 text-xs text-copper">{errors.email}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="billing-phone"
                        className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                      >
                        Phone (10-digit Indian mobile) *
                      </label>
                      <input
                        id="billing-phone"
                        type="tel"
                        value={form.phone}
                        aria-invalid={Boolean(errors.phone)}
                        onChange={(e) => updateField('phone', e.target.value)}
                        placeholder="9876543210"
                        className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0D0E12] px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
                      />
                      {errors.phone && (
                        <p className="mt-1 text-xs text-copper">{errors.phone}</p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="billing-street"
                        className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                      >
                        Street Address *
                      </label>
                      <input
                        id="billing-street"
                        type="text"
                        value={form.street}
                        aria-invalid={Boolean(errors.street)}
                        onChange={(e) => updateField('street', e.target.value)}
                        placeholder="House number, street name, locality"
                        className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0D0E12] px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
                      />
                      {errors.street && (
                        <p className="mt-1 text-xs text-copper">
                          {errors.street}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="billing-city"
                        className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                      >
                        Town / City *
                      </label>
                      <input
                        id="billing-city"
                        type="text"
                        value={form.city}
                        aria-invalid={Boolean(errors.city)}
                        onChange={(e) => updateField('city', e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0D0E12] px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
                      />
                      {errors.city && (
                        <p className="mt-1 text-xs text-copper">{errors.city}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="billing-state"
                        className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                      >
                        State *
                      </label>
                      <select
                        id="billing-state"
                        value={form.state}
                        onChange={(e) => updateField('state', e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0D0E12] px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
                      >
                        {INDIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="billing-pin"
                        className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                      >
                        PIN Code (6 digits) *
                      </label>
                      <input
                        id="billing-pin"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={form.pin}
                        aria-invalid={Boolean(errors.pin)}
                        onChange={(e) => updateField('pin', e.target.value)}
                        placeholder="250002"
                        className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0D0E12] px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
                      />
                      {errors.pin && (
                        <p className="mt-1 text-xs text-copper">{errors.pin}</p>
                      )}
                    </div>

                    <div>
                      <span className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted">
                        Country / Region
                      </span>
                      <div className="mt-1.5 rounded-xl border border-white/10 bg-[#0D0E12]/60 px-3.5 py-2.5 text-sm text-silver-muted">
                        India
                      </div>
                    </div>
                  </div>

                  {/* Alternate Shipping Toggle */}
                  <div className="mt-6 border-t border-white/10 pt-5">
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-bone">
                      <input
                        type="checkbox"
                        checked={form.shipDifferent}
                        onChange={(e) =>
                          updateField('shipDifferent', e.target.checked)
                        }
                        className="h-4 w-4 rounded border-white/25 bg-[#0D0E12] accent-teal"
                      />
                      <span>Ship to a different address?</span>
                    </label>

                    {form.shipDifferent && (
                      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="ship-street"
                            className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                          >
                            Shipping Street Address *
                          </label>
                          <input
                            id="ship-street"
                            type="text"
                            value={form.shipStreet}
                            aria-invalid={Boolean(errors.shipStreet)}
                            onChange={(e) =>
                              updateField('shipStreet', e.target.value)
                            }
                            className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0D0E12] px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
                          />
                          {errors.shipStreet && (
                            <p className="mt-1 text-xs text-copper">
                              {errors.shipStreet}
                            </p>
                          )}
                        </div>
                        <div>
                          <label
                            htmlFor="ship-city"
                            className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                          >
                            Shipping City *
                          </label>
                          <input
                            id="ship-city"
                            type="text"
                            value={form.shipCity}
                            aria-invalid={Boolean(errors.shipCity)}
                            onChange={(e) =>
                              updateField('shipCity', e.target.value)
                            }
                            className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0D0E12] px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
                          />
                          {errors.shipCity && (
                            <p className="mt-1 text-xs text-copper">
                              {errors.shipCity}
                            </p>
                          )}
                        </div>
                        <div>
                          <label
                            htmlFor="ship-state"
                            className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                          >
                            Shipping State *
                          </label>
                          <select
                            id="ship-state"
                            value={form.shipState}
                            aria-invalid={Boolean(errors.shipState)}
                            onChange={(e) =>
                              updateField('shipState', e.target.value)
                            }
                            className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0D0E12] px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
                          >
                            {INDIAN_STATES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                          {errors.shipState && (
                            <p className="mt-1 text-xs text-copper">
                              {errors.shipState}
                            </p>
                          )}
                        </div>
                        <div>
                          <label
                            htmlFor="ship-pin"
                            className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                          >
                            Shipping PIN *
                          </label>
                          <input
                            id="ship-pin"
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={form.shipPin}
                            aria-invalid={Boolean(errors.shipPin)}
                            onChange={(e) =>
                              updateField('shipPin', e.target.value)
                            }
                            className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0D0E12] px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
                          />
                          {errors.shipPin && (
                            <p className="mt-1 text-xs text-copper">
                              {errors.shipPin}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-5">
                    <label
                      htmlFor="order-notes"
                      className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                    >
                      Order Notes (optional)
                    </label>
                    <textarea
                      id="order-notes"
                      rows={3}
                      value={form.orderNotes}
                      onChange={(e) => updateField('orderNotes', e.target.value)}
                      placeholder="Shoe type or fitting notes for our Meerut workshop"
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0D0E12] px-3.5 py-2.5 text-sm text-bone placeholder:text-silver-muted/60 focus:border-teal focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Right Order Summary & Razorpay */}
              <div className="min-w-0 lg:col-span-5">
                <div className="sticky top-24 space-y-5 rounded-3xl border border-white/12 bg-[#15171E] p-6 shadow-2xl">
                  <h2 className="font-display text-2xl font-semibold text-bone">
                    Your Order
                  </h2>

                  <div className="divide-y divide-white/10 border-y border-white/10">
                    {items.map((item) => (
                      <div
                        key={getCartLineKey(item)}
                        className="flex items-start justify-between gap-3 py-3.5 text-sm"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-bone">
                            {item.name} × {item.quantity}
                          </div>
                          <div className="mt-0.5 font-mono text-xs text-silver-muted">
                            {item.footSize} • Unisex
                            {item.colour ? ` • ${item.colour}` : ''}
                          </div>
                        </div>
                        <span className="shrink-0 font-mono font-semibold text-alabaster tabular-nums">
                          {formatInr(item.priceInr * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <dl className="space-y-2.5 text-sm">
                    <div className="flex items-center justify-between">
                      <dt className="text-silver-muted">Subtotal</dt>
                      <dd className="font-mono text-bone tabular-nums">
                        {formatInr(subtotalInr)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-silver-muted">Shipping</dt>
                      <dd className="font-mono text-xs text-emerald">
                        Free Pan-India Shipping
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between border-t border-white/10 pt-3">
                      <dt className="font-display text-lg font-semibold text-bone">
                        Total
                      </dt>
                      <dd
                        data-testid="checkout-total"
                        className="font-display text-2xl font-semibold text-alabaster tabular-nums"
                      >
                        {formatInr(subtotalInr)}
                      </dd>
                    </div>
                  </dl>

                  {/* Razorpay Payment Card */}
                  <div className="rounded-2xl border border-teal/35 bg-[#0D0E12] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-semibold text-bone">
                        <CreditCard className="h-4 w-4 text-teal" />
                        <span>Razorpay</span>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-teal">
                        <Lock className="h-3 w-3" />
                        Selected
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-silver-muted">
                      Cards, UPI, NetBanking, Wallets — Secured by Razorpay. Your personal data is handled in accordance with our{' '}
                      <Link
                        to="/privacy-policy/"
                        className="text-teal underline"
                      >
                        Privacy Policy
                      </Link>
                      .
                    </p>
                  </div>

                  <div>
                    <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-silver-muted">
                      <input
                        type="checkbox"
                        checked={form.termsAccepted}
                        onChange={(e) =>
                          updateField('termsAccepted', e.target.checked)
                        }
                        data-testid="checkout-terms-checkbox"
                        className="mt-0.5 h-4 w-4 rounded border-white/25 bg-[#0D0E12] accent-teal"
                      />
                      <span>
                        I have read and agree to the website{' '}
                        <Link
                          to="/terms-and-conditions/"
                          className="text-teal underline"
                        >
                          terms and conditions
                        </Link>{' '}
                        *
                      </span>
                    </label>
                    {errors.termsAccepted && (
                      <p className="mt-1 text-xs text-copper">
                        {errors.termsAccepted}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    data-testid="place-order-button"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-copper px-6 py-3.5 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Place Order — {formatInr(subtotalInr)}</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </section>
    </PageLayout>
  );
}
export default CheckoutPage;
