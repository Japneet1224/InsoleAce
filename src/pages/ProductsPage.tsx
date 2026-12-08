import { useMemo } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowDownUp, ShieldCheck, Sparkles } from 'lucide-react';
import { PageLayout } from '../components/layout';
import { ComparisonTable } from '../components/shared';
import { ProductCard } from '../components/shop';
import { PAGE_METADATA, PRODUCTS_LIST } from '../data';

export type ShopOrderBy =
  | 'menu_order'
  | 'popularity'
  | 'rating'
  | 'date'
  | 'price'
  | 'price-desc';

const ORDER_OPTIONS: { value: ShopOrderBy; label: string }[] = [
  { value: 'menu_order', label: 'Default sorting' },
  { value: 'popularity', label: 'Sort by popularity' },
  { value: 'rating', label: 'Sort by average rating' },
  { value: 'date', label: 'Sort by latest' },
  { value: 'price', label: 'Sort by price: low to high' },
  { value: 'price-desc', label: 'Sort by price: high to low' },
];

function isShopOrderBy(value: string | null): value is ShopOrderBy {
  return ORDER_OPTIONS.some((opt) => opt.value === value);
}

export function ProductsPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const isCategoryRoute = location.pathname.includes(
    '/product-category/foot-orthotic'
  );
  const meta = isCategoryRoute
    ? PAGE_METADATA['/product-category/foot-orthotic/']
    : PAGE_METADATA['/products/'];

  const rawOrder = searchParams.get('orderby');
  const orderBy: ShopOrderBy = isShopOrderBy(rawOrder) ? rawOrder : 'menu_order';

  const sortedProducts = useMemo(() => {
    const list = [...PRODUCTS_LIST];
    switch (orderBy) {
      case 'popularity':
        return list.sort((a, b) => {
          if (b.reviewCount !== a.reviewCount) {
            return b.reviewCount - a.reviewCount;
          }
          return a.id - b.id; // MCR (364) first, EVA (375) second
        });
      case 'rating':
        return list.sort((a, b) => {
          if (b.averageRating !== a.averageRating) {
            return b.averageRating - a.averageRating;
          }
          return b.priceInr - a.priceInr;
        });
      case 'date':
        return list.sort((a, b) => b.id - a.id); // Latest ID 375 (EVA) first
      case 'price':
        return list.sort((a, b) => a.priceInr - b.priceInr);
      case 'price-desc':
        return list.sort((a, b) => b.priceInr - a.priceInr);
      case 'menu_order':
      default:
        return list; // EVA then MCR
    }
  }, [orderBy]);

  const handleOrderChange = (nextOrder: ShopOrderBy) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextOrder === 'menu_order') {
      nextParams.delete('orderby');
    } else {
      nextParams.set('orderby', nextOrder);
    }
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <PageLayout title={meta.title} description={meta.description}>
      {/* Storefront Header */}
      <section className="border-b border-white/10 bg-obsidian ambient-glow-obsidian editorial-grid-bg">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex items-center gap-2 font-mono text-xs text-silver-muted"
          >
            <Link to="/" className="hover:text-teal">
              Home
            </Link>
            <span>/</span>
            <span className="text-bone">
              {isCategoryRoute ? 'Foot Orthotic' : 'Products'}
            </span>
          </nav>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald/35 bg-emerald/10 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-emerald">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Handmade in Meerut • Pan-India Free Shipping</span>
              </div>
              <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-bone sm:text-5xl">
                {isCategoryRoute
                  ? 'Foot Orthotic'
                  : 'Orthotic Insoles — EVA & MCR'}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-silver-muted sm:text-base">
                {meta.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to="/products/"
                className={`rounded-full border px-4 py-2 font-mono text-xs transition ${
                  !isCategoryRoute
                    ? 'border-teal bg-teal/15 text-teal font-semibold'
                    : 'border-white/15 bg-[#15171E] text-bone/85 hover:border-white/35'
                }`}
              >
                All Insoles (2)
              </Link>
              <Link
                to="/product-category/foot-orthotic/"
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 font-mono text-xs transition ${
                  isCategoryRoute
                    ? 'border-teal bg-teal/15 text-teal font-semibold'
                    : 'border-white/15 bg-[#15171E] text-bone/85 hover:border-white/35'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>Foot Orthotic (2)</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Toolbar & Product Grid */}
      <section className="border-b border-white/10 bg-charcoal">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="mb-8 flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#15171E] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="font-mono text-xs text-silver-muted">
              Showing all {sortedProducts.length} results
            </p>

            <div className="flex items-center gap-2.5">
              <ArrowDownUp className="h-4 w-4 shrink-0 text-teal" />
              <label htmlFor="shop-orderby" className="sr-only">
                Shop order
              </label>
              <select
                id="shop-orderby"
                aria-label="Shop order"
                data-testid="orderby-select"
                value={orderBy}
                onChange={(e) => handleOrderChange(e.target.value as ShopOrderBy)}
                className="w-full rounded-xl border border-white/15 bg-[#0D0E12] px-3.5 py-2 font-mono text-xs text-bone focus:border-teal focus:outline-none sm:w-auto"
              >
                {ORDER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            data-testid="products-grid"
            className="grid grid-cols-1 gap-8 lg:grid-cols-2"
          >
            {sortedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                badgeLabel={
                  product.key === 'eva'
                    ? 'Sport & Sweat-Resistant'
                    : 'Diabetic & Pressure Relief'
                }
              />
            ))}
          </div>
        </div>
      </section>

      {/* Embedded 13-Row EVA vs MCR Clinical Comparison */}
      <section className="bg-obsidian">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
          <ComparisonTable />
        </div>
      </section>
    </PageLayout>
  );
}
export default ProductsPage;
