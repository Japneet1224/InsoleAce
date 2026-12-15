import { useMemo, type MouseEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  ShoppingBag,
} from 'lucide-react';
import { PageLayout } from '../components/layout';
import {
  KineticHeadline,
  RevealSection,
  useSmoothScroll,
} from '../components/motion';
import { formatInr } from '../context/CartContext';
import { BLOG_CATEGORIES, BLOG_POSTS, PRODUCTS } from '../data';
import NotFoundPage from './NotFoundPage';

export function BlogPostPage() {
  const { slug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();
  const { scrollTo } = useSmoothScroll();

  const post = useMemo(
    () => (slug ? BLOG_POSTS.find((entry) => entry.slug === slug) : undefined),
    [slug]
  );

  const postCategories = useMemo(() => {
    if (!post) return [];
    return BLOG_CATEGORIES.filter((cat) => post.categoryIds.includes(cat.id));
  }, [post]);

  const relatedPosts = useMemo(() => {
    if (!post) return [];
    const sameCategory = BLOG_POSTS.filter(
      (candidate) =>
        candidate.id !== post.id &&
        candidate.categoryIds.some((id) => post.categoryIds.includes(id))
    );
    const others = BLOG_POSTS.filter(
      (candidate) =>
        candidate.id !== post.id &&
        !sameCategory.some((match) => match.id === candidate.id)
    );
    return [...sameCategory, ...others].slice(0, 3);
  }, [post]);

  if (!post) {
    return <NotFoundPage />;
  }

  const handleContentClick = (event: MouseEvent<HTMLElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const target = event.target as HTMLElement | null;
    const anchor = target?.closest('a');
    if (!anchor) return;

    const href = anchor.getAttribute('href')?.trim();
    if (!href) return;
    if (anchor.hasAttribute('download')) return;
    if (/^(mailto:|tel:|sms:|javascript:)/i.test(href)) return;

    if (href.startsWith('#')) {
      event.preventDefault();
      const targetId = href.slice(1);
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (targetEl) {
        scrollTo(targetEl, { offset: -92, duration: 0.55 });
      }
      return;
    }

    let targetPath: string | null = null;
    if (/^(https?:)?\/\//i.test(href)) {
      try {
        const url = new URL(href, window.location.href);
        if (url.origin !== window.location.origin) return;
        targetPath = `${url.pathname}${url.search}${url.hash}`;
      } catch {
        return;
      }
    } else if (href.startsWith('/')) {
      targetPath = href;
    }

    if (targetPath && targetPath.startsWith('/')) {
      event.preventDefault();
      navigate(targetPath);
      return;
    }

    if (anchor.target && anchor.target !== '_self') return;
  };

  return (
    <PageLayout
      title={`${post.title} | InsoleAce Blog`}
      description={post.excerpt}
    >
      {/* Hero */}
      <section className="border-b border-white/10 bg-obsidian ambient-glow-obsidian editorial-grid-bg">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-2 font-mono text-xs text-silver-muted"
          >
            <Link to="/" className="hover:text-teal">
              Home
            </Link>
            <span>/</span>
            <Link to="/blogs/" className="hover:text-teal">
              Blogs
            </Link>
            <span>/</span>
            <span className="min-w-0 break-words text-bone">{post.title}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            {postCategories.map((cat) => (
              <Link
                key={cat.id}
                to={`/blogs/?category=${encodeURIComponent(cat.slug)}`}
                className="rounded-full border border-teal/35 bg-teal/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-teal transition hover:bg-teal/20"
              >
                {cat.name}
              </Link>
            ))}
          </div>

          <KineticHeadline
            as="h1"
            triggerOnScroll={false}
            className="mt-4 break-words font-display text-3xl font-semibold leading-tight tracking-tight text-bone sm:text-4xl lg:text-5xl"
          >
            {post.title}
          </KineticHeadline>

          <div className="mt-4 flex flex-wrap items-center gap-4 font-mono text-xs text-silver-muted">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-copper" />
              {post.formattedDate}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-teal" />
              {post.readingTimeMinutes} min read
            </span>
          </div>

          <div className="mt-8 overflow-hidden rounded-3xl border border-white/12 bg-charcoal p-2 shadow-2xl sm:p-3">
            <img
              src={post.featuredImageUrl}
              alt={post.featuredImageAlt}
              className="mx-auto h-auto max-h-[540px] w-full object-contain"
            />
          </div>
        </div>
      </section>

      {/* Article Body + Sidebar */}
      <section className="border-b border-black/10 bg-bone text-ink editorial-grid-light">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Prose Content */}
            <div className="min-w-0 lg:col-span-8">
              <article
                data-testid="blog-article-body"
                onClick={handleContentClick}
                className="min-w-0 max-w-full break-words rounded-3xl border border-black/10 bg-alabaster p-5 shadow-sm sm:p-8 lg:p-10 [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:leading-snug [&_h2]:text-ink first:[&_h2]:mt-0 [&_h2]:sm:text-3xl [&_h3]:mt-6 [&_h3]:mb-2.5 [&_h3]:font-display [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-ink [&_p]:mb-4 [&_p]:text-sm [&_p]:leading-relaxed [&_p]:text-ink/85 [&_p]:sm:text-base [&_strong]:font-semibold [&_strong]:text-ink [&_ul]:mb-5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_ul]:text-sm [&_ul]:leading-relaxed [&_ul]:text-ink/85 [&_ul]:sm:text-base [&_ol]:mb-5 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_ol]:text-sm [&_ol]:leading-relaxed [&_ol]:text-ink/85 [&_ol]:sm:text-base [&_li]:pl-1 [&_a]:font-medium [&_a]:text-[#0F766E] [&_a]:underline [&_a]:decoration-[#0F766E]/45 [&_a]:underline-offset-4 hover:[&_a]:text-copper [&_figure]:my-6 [&_figure]:w-full [&_figure]:max-w-full [&_figure]:overflow-x-auto [&_figure]:rounded-2xl [&_figure]:border [&_figure]:border-black/10 [&_figure]:bg-alabaster [&_figure]:shadow-sm [&_table]:w-full [&_table]:min-w-[440px] [&_table]:border-collapse [&_table]:text-left [&_table]:text-sm [&_thead_th]:bg-obsidian [&_thead_th]:px-4 [&_thead_th]:py-3 [&_thead_th]:font-mono [&_thead_th]:text-xs [&_thead_th]:uppercase [&_thead_th]:tracking-[0.14em] [&_thead_th]:text-bone [&_tbody_tr]:border-b [&_tbody_tr]:border-black/10 even:[&_tbody_tr]:bg-[#F9F7F2] [&_td]:px-4 [&_td]:py-3 [&_td]:align-top [&_td]:text-ink/85 [&_th]:px-4 [&_th]:py-3 [&_th]:align-top"
                dangerouslySetInnerHTML={{ __html: post.contentHtml }}
              />

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                <Link
                  to="/blogs/"
                  className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-alabaster px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-copper hover:text-copper"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to All Articles</span>
                </Link>

                <Link
                  to="/products/"
                  className="inline-flex items-center gap-2 rounded-full bg-copper px-6 py-2.5 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Shop EVA &amp; MCR Insoles</span>
                </Link>
              </div>
            </div>

            {/* Sidebar Product & Consultation Cards */}
            <aside className="min-w-0 space-y-5 lg:col-span-4">
              <div className="rounded-3xl border border-black/10 bg-obsidian p-6 text-bone shadow-xl lg:sticky lg:top-24">
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-teal">
                  Handcrafted Orthotic Support
                </span>
                <h2 className="mt-2 font-display text-2xl font-semibold text-bone">
                  Choose Your Insole Build
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-silver-muted">
                  Medical-grade 3-layer arch support made in Meerut with pan-India free shipping.
                </p>

                <div className="mt-5 space-y-3">
                  {[PRODUCTS.eva, PRODUCTS.mcr].map((product) => (
                    <Link
                      key={product.id}
                      to={product.permalinkPath}
                      className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-charcoal p-3 transition hover:border-teal/60"
                    >
                      <img
                        src={product.studioCutoutUrl}
                        alt={product.name}
                        className="h-14 w-14 shrink-0 rounded-xl bg-obsidian object-contain p-1"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-bone group-hover:text-teal">
                          {product.homeCardName}
                        </div>
                        <div className="mt-0.5 flex items-baseline gap-2 font-mono text-xs">
                          <span className="font-semibold text-alabaster">
                            {formatInr(product.priceInr)}
                          </span>
                          <span className="text-silver-muted line-through">
                            {formatInr(product.regularPriceInr)}
                          </span>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-silver-muted group-hover:text-teal" />
                    </Link>
                  ))}
                </div>

                <Link
                  to="/contact-us/"
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-bone transition hover:border-copper hover:text-copper"
                >
                  <span>Need Sizing Help? Contact Us</span>
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Related Articles */}
      {relatedPosts.length > 0 && (
        <RevealSection as="section" className="bg-charcoal">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-teal">
              Continue Reading
            </span>
            <h2 className="mt-2 font-display text-2xl font-semibold text-bone sm:text-3xl">
              Related Foot Health Guides
            </h2>

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedPosts.map((rel) => (
                <Link
                  key={rel.id}
                  to={rel.path}
                  className="group flex min-w-0 flex-col overflow-hidden rounded-3xl border border-white/10 bg-obsidian transition hover:-translate-y-1 hover:border-teal/50"
                >
                  <div className="flex aspect-[16/10] items-center justify-center overflow-hidden bg-[#12161F] p-2">
                    <img
                      src={rel.featuredImageUrl}
                      alt={rel.featuredImageAlt}
                      className="h-full w-full object-contain transition duration-300 group-hover:brightness-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="font-mono text-[11px] text-silver-muted">
                        {rel.formattedDate} • {rel.readingTimeMinutes} min read
                      </div>
                      <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-bone group-hover:text-teal">
                        {rel.title}
                      </h3>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-copper">
                      Read Guide
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </RevealSection>
      )}
    </PageLayout>
  );
}

export default BlogPostPage;
