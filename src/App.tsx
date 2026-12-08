import { Suspense, lazy } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { PageLayout } from './components/layout';
import { CONDITIONS, PAGE_METADATA } from './data';
import { HomePage } from './pages/HomePage';

const ProductsPage = lazy(() => import('./pages/ProductsPage'));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const AccountPage = lazy(() => import('./pages/AccountPage'));

function RouteSuspenseFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-obsidian px-4 text-center">
      <div className="font-mono text-xs uppercase tracking-[0.22em] text-teal">
        Loading InsoleAce Studio...
      </div>
    </div>
  );
}

function M3PendingRoutePage() {
  const { pathname } = useLocation();
  const normalized = pathname.endsWith('/') ? pathname : `${pathname}/`;
  const slug = normalized.replace(/^\/|\/$/g, '');

  const staticMeta = PAGE_METADATA[normalized];
  const conditionData = slug ? CONDITIONS[slug] : undefined;

  const title =
    staticMeta?.title ??
    conditionData?.seoTitle ??
    'InsoleAce | Handmade Orthotic Insoles';
  const description =
    staticMeta?.description ??
    conditionData?.metaDescription ??
    'Handcrafted EVA and MCR orthotic arch-support insoles made in Meerut, India.';
  const heading =
    conditionData?.headline ??
    staticMeta?.title.split('|')[0].trim() ??
    'InsoleAce Storefront';

  return (
    <PageLayout title={title} description={description}>
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="rounded-3xl border border-white/12 bg-[#15171E] p-8 shadow-2xl sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal/35 bg-teal/10 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-teal">
            <Sparkles className="h-3.5 w-3.5" />
            <span>InsoleAce Editorial &amp; Storefront</span>
          </div>

          <h1 className="mt-4 font-display text-3xl font-semibold text-bone sm:text-4xl">
            {heading}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-silver-muted sm:text-base">
            {description}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full bg-copper px-5 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
            >
              <span>Return Home</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/products/"
              className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-bone transition hover:border-teal hover:text-teal"
            >
              Shop EVA &amp; MCR
            </Link>
            <Link
              to="/product/eva-upper-corrective-orthotic-insoles/"
              className="inline-flex items-center rounded-full border border-white/15 bg-[#0D0E12] px-5 py-3 text-sm font-medium text-bone/90 transition hover:border-copper/60"
            >
              EVA Orthotic
            </Link>
            <Link
              to="/product/mcr-upper-corrective-orthotic-insoles/"
              className="inline-flex items-center rounded-full border border-white/15 bg-[#0D0E12] px-5 py-3 text-sm font-medium text-bone/90 transition hover:border-teal/60"
            >
              MCR Orthotic
            </Link>
          </div>
        </div>
      </section>
    </PageLayout>
  );
}

export default function App() {
  return (
    <Suspense fallback={<RouteSuspenseFallback />}>
      <Routes>
        <Route path="/" element={<HomePage />} />

        {/* Storefront Archive & Category */}
        <Route path="/products/" element={<ProductsPage />} />
        <Route
          path="/product-category/foot-orthotic/"
          element={<ProductsPage />}
        />
        <Route path="/shop/" element={<ProductsPage />} />

        {/* Product Detail Pages */}
        <Route
          path="/product/eva-upper-corrective-orthotic-insoles/"
          element={<ProductDetailPage productKey="eva" />}
        />
        <Route
          path="/product/mcr-upper-corrective-orthotic-insoles/"
          element={<ProductDetailPage productKey="mcr" />}
        />
        <Route path="/product/:slug/" element={<ProductDetailPage />} />

        {/* Cart, Checkout & My Account */}
        <Route path="/cart/" element={<CartPage />} />
        <Route path="/1907-2/" element={<CheckoutPage />} />
        <Route path="/checkout/" element={<CheckoutPage />} />
        <Route
          path="/my-account/"
          element={<AccountPage mode="account" />}
        />
        <Route
          path="/my-account/lost-password/"
          element={<AccountPage mode="lost-password" />}
        />

        {/* Graceful M3 Fallback for M4 Condition, Editorial & Legal Routes */}
        <Route path="*" element={<M3PendingRoutePage />} />
      </Routes>
    </Suspense>
  );
}
