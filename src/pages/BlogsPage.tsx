import { useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Filter,
  Tag,
} from 'lucide-react';
import { PageLayout } from '../components/layout';
import {
  KineticHeadline,
  RevealSection,
  useSmoothScroll,
} from '../components/motion';
import { BLOG_CATEGORIES, BLOG_POSTS, PAGE_METADATA } from '../data';
import NotFoundPage from './NotFoundPage';

const POSTS_PER_PAGE = 9;

function buildBlogPageHref(page: number, categorySlug?: string | null): string {
  const basePath = page <= 1 ? '/blogs/' : `/blogs/page/${page}/`;
  return categorySlug
    ? `${basePath}?category=${encodeURIComponent(categorySlug)}`
    : basePath;
}

export function BlogsPage() {
  const { page: pageParam } = useParams<{ page?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { scrollTo } = useSmoothScroll();

  const categorySlug = searchParams.get('category');

  const activeCategory = useMemo(() => {
    if (!categorySlug) return undefined;
    return BLOG_CATEGORIES.find((cat) => cat.slug === categorySlug);
  }, [categorySlug]);

  const filteredPosts = useMemo(() => {
    if (!categorySlug) return BLOG_POSTS;
    if (!activeCategory) return [];
    return BLOG_POSTS.filter((post) =>
      post.categoryIds.includes(activeCategory.id)
    );
  }, [activeCategory, categorySlug]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / POSTS_PER_PAGE));

  const parsedPage = useMemo(() => {
    if (pageParam === undefined) return 1;
    if (!/^\d+$/.test(pageParam)) return null;
    const num = Number(pageParam);
    if (!Number.isInteger(num) || num < 1 || num > totalPages) return null;
    return num;
  }, [pageParam, totalPages]);

  const currentPage = parsedPage ?? 1;

  useEffect(() => {
    scrollTo(0, { immediate: true });
  }, [currentPage, categorySlug, scrollTo]);

  if (parsedPage === null) {
    return <NotFoundPage />;
  }

  const startIndex = (currentPage - 1) * POSTS_PER_PAGE;
  const pagePosts = filteredPosts.slice(startIndex, startIndex + POSTS_PER_PAGE);

  const baseMeta = PAGE_METADATA['/blogs/'];
  const pageTitle = activeCategory
    ? currentPage > 1
      ? `${activeCategory.name} — Page ${currentPage} | InsoleAce Blog`
      : `${activeCategory.name} | InsoleAce Blog`
    : currentPage > 1
      ? `Page ${currentPage} | ${baseMeta.title}`
      : baseMeta.title;

  const pageDescription = activeCategory
    ? `Browse ${filteredPosts.length} InsoleAce foot health and orthotic insole guides in ${activeCategory.name}${currentPage > 1 ? ` (Page ${currentPage} of ${totalPages})` : ''}.`
    : currentPage > 1
      ? `Page ${currentPage} of ${totalPages} — Explore all ${BLOG_POSTS.length} InsoleAce guides on plantar fasciitis, flat feet, diabetic care, EVA and MCR insoles.`
      : baseMeta.description;

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <PageLayout title={pageTitle} description={pageDescription}>
      {/* Hero */}
      <section className="border-b border-white/10 bg-obsidian ambient-glow-obsidian editorial-grid-bg">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-2 font-mono text-xs text-silver-muted"
          >
            <Link to="/" className="hover:text-teal">
              Home
            </Link>
            <span>/</span>
            {activeCategory || currentPage > 1 ? (
              <>
                <Link to="/blogs/" className="hover:text-teal">
                  Blogs
                </Link>
                <span>/</span>
                <span className="text-bone">
                  {activeCategory
                    ? `${activeCategory.name}${currentPage > 1 ? ` (Page ${currentPage})` : ''}`
                    : `Page ${currentPage}`}
                </span>
              </>
            ) : (
              <span className="text-bone">Blogs</span>
            )}
          </nav>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal/35 bg-teal/10 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-teal">
                <BookOpen className="h-3.5 w-3.5" />
                <span>
                  Foot Health Journal • {BLOG_POSTS.length} Guides
                </span>
              </div>

              <KineticHeadline
                as="h1"
                triggerOnScroll={false}
                className="mt-4 font-display text-3xl font-semibold tracking-tight text-bone sm:text-5xl"
              >
                {activeCategory
                  ? activeCategory.name
                  : 'Insole Guides & Foot Health Tips'}
              </KineticHeadline>

              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-silver-muted sm:text-base">
                Evidence-informed guides from our Meerut orthotic workshop covering plantar fasciitis, flat feet, diabetic care, sizing, and EVA vs MCR selection.
              </p>
            </div>

            <div className="shrink-0 font-mono text-xs text-silver-muted">
              Showing{' '}
              <span className="font-semibold text-bone">
                {filteredPosts.length === 0 ? 0 : startIndex + 1}–
                {Math.min(startIndex + POSTS_PER_PAGE, filteredPosts.length)}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-teal">
                {filteredPosts.length}
              </span>{' '}
              articles
            </div>
          </div>

          {/* Category Filter Strip (All + 12 Categories) */}
          <div className="mt-8 border-t border-white/10 pt-6">
            <div className="mb-3 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-silver-muted">
              <Filter className="h-3.5 w-3.5 text-teal" />
              <span>Filter by Category</span>
            </div>

            <div
              role="navigation"
              aria-label="Blog categories"
              className="flex flex-wrap gap-2"
            >
              <button
                type="button"
                onClick={() => navigate('/blogs/')}
                aria-pressed={!categorySlug}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  !categorySlug
                    ? 'border-copper bg-copper text-ink font-semibold'
                    : 'border-white/15 bg-charcoal text-bone/85 hover:border-teal hover:text-teal'
                }`}
              >
                <span>All Articles</span>
                <span className="font-mono text-[11px] opacity-80">
                  ({BLOG_POSTS.length})
                </span>
              </button>

              {BLOG_CATEGORIES.map((category) => {
                const isActive = activeCategory?.id === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    data-testid={`blog-category-${category.slug}`}
                    aria-pressed={isActive}
                    onClick={() =>
                      navigate(
                        isActive
                          ? '/blogs/'
                          : `/blogs/?category=${encodeURIComponent(category.slug)}`
                      )
                    }
                    className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-left text-xs font-medium transition ${
                      isActive
                        ? 'border-teal bg-teal text-ink font-semibold'
                        : 'border-white/15 bg-charcoal text-bone/85 hover:border-teal hover:text-teal'
                    }`}
                  >
                    <span className="truncate">{category.name}</span>
                    <span className="shrink-0 font-mono text-[11px] opacity-75">
                      ({category.count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Articles Grid */}
      <section className="border-b border-black/10 bg-bone text-ink editorial-grid-light">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          {pagePosts.length === 0 ? (
            <div className="mx-auto max-w-xl rounded-3xl border border-black/10 bg-alabaster p-8 text-center shadow-sm sm:p-10">
              <Tag className="mx-auto h-8 w-8 text-copper" />
              <h2 className="mt-4 font-display text-2xl font-semibold text-ink">
                No articles match this category
              </h2>
              <p className="mt-2 text-sm text-slate-muted">
                Reset the filter to explore all {BLOG_POSTS.length} InsoleAce foot health and orthotic guides.
              </p>
              <Link
                to="/blogs/"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-copper px-6 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
              >
                <span>View All Articles</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div
              data-testid="blog-posts-grid"
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
            >
              {pagePosts.map((post) => (
                <article
                  key={post.id}
                  className="group flex min-w-0 flex-col overflow-hidden rounded-3xl border border-black/10 bg-alabaster shadow-sm transition duration-300 hover:-translate-y-1 hover:border-copper/60 hover:shadow-xl"
                >
                  <Link
                    to={post.path}
                    className="relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-[#12161F] p-2"
                  >
                    <img
                      src={post.featuredImageUrl}
                      alt={post.featuredImageAlt}
                      className="h-full w-full object-contain transition duration-300 group-hover:brightness-105"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-muted">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-copper" />
                          {post.formattedDate}
                        </span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-[#0F766E]" />
                          {post.readingTimeMinutes} min read
                        </span>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {post.categories.map((catName) => (
                          <span
                            key={catName}
                            className="rounded-full border border-black/10 bg-bone px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink/80"
                          >
                            {catName}
                          </span>
                        ))}
                      </div>

                      <h2 className="mt-3 font-display text-xl font-semibold leading-snug text-ink transition group-hover:text-copper">
                        <Link to={post.path}>{post.title}</Link>
                      </h2>

                      <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-slate-muted">
                        {post.excerpt}
                      </p>
                    </div>

                    <div className="mt-5 border-t border-black/8 pt-4">
                      <Link
                        to={post.path}
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#0F766E] transition group-hover:text-copper"
                      >
                        <span>Read Article</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Blog pagination"
              data-testid="blog-pagination"
              className="mt-12 flex flex-wrap items-center justify-center gap-2"
            >
              {currentPage > 1 && (
                <Link
                  to={buildBlogPageHref(currentPage - 1, activeCategory?.slug)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-alabaster px-4 py-2 font-mono text-xs font-semibold text-ink transition hover:border-copper hover:text-copper"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Previous</span>
                </Link>
              )}

              {pageNumbers.map((pageNum) => {
                const isCurrent = pageNum === currentPage;
                return (
                  <Link
                    key={pageNum}
                    to={buildBlogPageHref(pageNum, activeCategory?.slug)}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={`inline-flex h-10 min-w-10 items-center justify-center rounded-full border px-3 font-mono text-xs font-semibold transition ${
                      isCurrent
                        ? 'border-obsidian bg-obsidian text-bone'
                        : 'border-black/15 bg-alabaster text-ink hover:border-copper hover:text-copper'
                    }`}
                  >
                    {pageNum}
                  </Link>
                );
              })}

              {currentPage < totalPages && (
                <Link
                  to={buildBlogPageHref(currentPage + 1, activeCategory?.slug)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-alabaster px-4 py-2 font-mono text-xs font-semibold text-ink transition hover:border-copper hover:text-copper"
                >
                  <span>Next</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </nav>
          )}
        </div>
      </section>

      {/* Bottom Storefront CTA */}
      <RevealSection as="section" className="bg-charcoal">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-teal">
              Ready for Everyday Relief?
            </span>
            <h2 className="mt-1 font-display text-2xl font-semibold text-bone sm:text-3xl">
              Compare Handmade EVA &amp; MCR Orthotic Insoles
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/products/"
              className="inline-flex items-center gap-2 rounded-full bg-copper px-6 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
            >
              <span>Shop All Insoles</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/contact-us/"
              className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-bone transition hover:border-teal hover:text-teal"
            >
              Ask a Specialist
            </Link>
          </div>
        </div>
      </RevealSection>
    </PageLayout>
  );
}

export default BlogsPage;
