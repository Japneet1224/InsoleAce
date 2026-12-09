import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/HomePage';

const ProductsPage = lazy(() => import('./pages/ProductsPage'));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const AccountPage = lazy(() => import('./pages/AccountPage'));
const ConditionPage = lazy(() => import('./pages/ConditionPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const BlogsPage = lazy(() => import('./pages/BlogsPage'));
const BlogPostPage = lazy(() => import('./pages/BlogPostPage'));
const LegalPage = lazy(() => import('./pages/LegalPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function RouteSuspenseFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-obsidian px-4 text-center">
      <div className="font-mono text-xs uppercase tracking-[0.22em] text-teal">
        Loading InsoleAce Studio...
      </div>
    </div>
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

        {/* 7 Medical Condition Landing Pages */}
        <Route
          path="/adult-acquired-flat-foot/"
          element={<ConditionPage slug="adult-acquired-flat-foot" />}
        />
        <Route
          path="/arthritis-foot-pain/"
          element={<ConditionPage slug="arthritis-foot-pain" />}
        />
        <Route
          path="/diabetic-foot-pain-sensitive-feet/"
          element={<ConditionPage slug="diabetic-foot-pain-sensitive-feet" />}
        />
        <Route
          path="/flat-feet-fallen-arches/"
          element={<ConditionPage slug="flat-feet-fallen-arches" />}
        />
        <Route
          path="/heel-pain-plantar-fasciitis/"
          element={<ConditionPage slug="heel-pain-plantar-fasciitis" />}
        />
        <Route
          path="/long-standing-hours/"
          element={<ConditionPage slug="long-standing-hours" />}
        />
        <Route
          path="/mortons-neuroma/"
          element={<ConditionPage slug="mortons-neuroma" />}
        />

        {/* Brand & Support */}
        <Route path="/about-us/" element={<AboutPage />} />
        <Route path="/contact-us/" element={<ContactPage />} />

        {/* Editorial Blogs (paginated archive route MUST precede post slug route) */}
        <Route path="/blogs/" element={<BlogsPage />} />
        <Route path="/blogs/page/:page/" element={<BlogsPage />} />
        <Route path="/blogs/:slug/" element={<BlogPostPage />} />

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

        {/* Legal Pages */}
        <Route
          path="/privacy-policy/"
          element={<LegalPage docKey="privacy" />}
        />
        <Route
          path="/terms-and-conditions/"
          element={<LegalPage docKey="terms" />}
        />

        {/* 404 Fallback */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
