import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Compass, Home, Mail, ShoppingBag } from 'lucide-react';
import { PageLayout } from '../components/layout';
import { KineticHeadline, RevealSection } from '../components/motion';
import { CONDITIONS_LIST } from '../data';

export function NotFoundPage() {
  return (
    <PageLayout
      title="Page Not Found | InsoleAce"
      description="The page you requested could not be found. Explore InsoleAce handcrafted EVA and MCR orthotic insoles, foot condition guides, and foot health articles."
    >
      <section className="relative overflow-hidden border-b border-white/10 bg-obsidian ambient-glow-obsidian editorial-grid-bg">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-copper/35 bg-copper/10 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-copper">
            <Compass className="h-3.5 w-3.5" />
            <span>404 • Route Not Found</span>
          </div>

          <KineticHeadline
            as="h1"
            triggerOnScroll={false}
            className="mt-5 font-display text-4xl font-semibold tracking-tight text-bone sm:text-5xl lg:text-6xl"
          >
            Page Not Found
          </KineticHeadline>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-silver-muted sm:text-lg">
            We couldn’t find the page you were looking for. It may have moved, or the URL may be typed incorrectly. Jump back into our handcrafted EVA &amp; MCR orthotic storefront, medical condition guides, or foot health articles below.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full bg-copper px-6 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
            >
              <Home className="h-4 w-4" />
              <span>Return Home</span>
            </Link>
            <Link
              to="/products/"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-bone transition hover:border-teal hover:text-teal"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Shop EVA &amp; MCR Insoles</span>
            </Link>
            <Link
              to="/blogs/"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-charcoal px-6 py-3 text-sm font-medium text-bone/90 transition hover:border-teal/60 hover:text-teal"
            >
              <BookOpen className="h-4 w-4" />
              <span>Read Foot Health Blog</span>
            </Link>
            <Link
              to="/contact-us/"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-charcoal px-6 py-3 text-sm font-medium text-bone/90 transition hover:border-copper/60 hover:text-copper"
            >
              <Mail className="h-4 w-4" />
              <span>Contact Support</span>
            </Link>
          </div>
        </div>
      </section>

      <RevealSection as="section" className="bg-charcoal">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <span className="font-mono text-xs uppercase tracking-[0.22em] text-teal">
            Popular Destinations
          </span>
          <h2 className="mt-2 font-display text-2xl font-semibold text-bone sm:text-3xl">
            Explore Foot Condition Guides
          </h2>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CONDITIONS_LIST.map((cond) => (
              <Link
                key={cond.slug}
                to={cond.path}
                className="group flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0D0E12] p-4 transition hover:border-teal/50"
              >
                <div className="min-w-0">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-teal">
                    {cond.recommendedMaterial}
                  </div>
                  <div className="mt-1 truncate text-sm font-semibold text-bone group-hover:text-teal">
                    {cond.navLabel}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-silver-muted transition-transform group-hover:translate-x-0.5 group-hover:text-teal" />
              </Link>
            ))}
          </div>
        </div>
      </RevealSection>
    </PageLayout>
  );
}

export default NotFoundPage;
