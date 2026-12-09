import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Layers,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PageLayout } from '../components/layout';
import {
  AmbientVideoReel,
  AnimatedCounter,
  KineticHeadline,
  ParallaxMedia,
  RevealSection,
} from '../components/motion';
import {
  ABOUT_CONTENT,
  BRAND_INFO,
  MEDIA_MANIFEST,
  PAGE_METADATA,
} from '../data';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AboutPage() {
  const meta = PAGE_METADATA['/about-us/'];
  const workshopReel = MEDIA_MANIFEST.reels['workshop-craft'];

  const [email, setEmail] = useState('');
  const [newsletterError, setNewsletterError] = useState<string | null>(null);
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  const handleNewsletterSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setNewsletterError(ABOUT_CONTENT.newsletter.errorMessage);
      setNewsletterSubscribed(false);
      return;
    }
    setNewsletterError(null);
    setNewsletterSubscribed(true);
    setEmail('');
  };

  return (
    <PageLayout title={meta.title} description={meta.description}>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/10 bg-obsidian ambient-glow-obsidian editorial-grid-bg">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex items-center gap-2 font-mono text-xs text-silver-muted"
          >
            <Link to="/" className="hover:text-teal">
              Home
            </Link>
            <span>/</span>
            <span className="text-bone">About Us</span>
          </nav>

          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal/35 bg-teal/10 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-teal">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Handcrafted in Meerut, Uttar Pradesh</span>
              </div>

              <KineticHeadline
                as="h1"
                triggerOnScroll={false}
                className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-bone sm:text-5xl"
              >
                {ABOUT_CONTENT.heroTitle}
              </KineticHeadline>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-silver-muted sm:text-lg">
                {ABOUT_CONTENT.heroSubtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/products/"
                  className="inline-flex items-center gap-2 rounded-full bg-copper px-6 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
                >
                  <span>{ABOUT_CONTENT.heroCta}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/contact-us/"
                  className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-bone transition hover:border-teal hover:text-teal"
                >
                  Speak with Our Makers
                </Link>
              </div>
            </div>

            {/* 3 Clinical Badges */}
            <div className="min-w-0 lg:col-span-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1">
                {ABOUT_CONTENT.badges.map((badge) => (
                  <div
                    key={badge.label}
                    className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#15171E]/90 p-4 shadow-lg"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-bone p-1.5">
                      <img
                        src={badge.iconUrl}
                        alt={badge.label}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <span className="font-display text-base font-semibold text-bone">
                      {badge.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Understanding Foot Pain + Our Mission + Animated Counters */}
      <RevealSection
        as="section"
        className="border-b border-black/10 bg-bone text-ink editorial-grid-light"
      >
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          {/* Understanding Pain */}
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="min-w-0 lg:col-span-6">
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-copper">
                Why Root-Cause Alignment Matters
              </span>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                {ABOUT_CONTENT.understandingPain.heading}
              </h2>
              <div className="mt-4 space-y-4 text-sm leading-relaxed text-ink/80 sm:text-base">
                {ABOUT_CONTENT.understandingPain.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <ParallaxMedia
                speed={6}
                scale={1.06}
                className="aspect-square max-h-[440px] w-full rounded-3xl border border-black/10 bg-alabaster shadow-xl"
              >
                <img
                  src={ABOUT_CONTENT.understandingPain.imageUrl}
                  alt={ABOUT_CONTENT.understandingPain.heading}
                  className="h-full w-full object-cover"
                />
              </ParallaxMedia>
            </div>
          </div>

          {/* Our Mission & Counters */}
          <div className="mt-14 grid grid-cols-1 items-center gap-8 border-t border-black/10 pt-14 lg:grid-cols-12 lg:gap-12">
            <div className="order-2 min-w-0 lg:order-1 lg:col-span-6">
              <ParallaxMedia
                speed={6}
                scale={1.06}
                className="aspect-square max-h-[440px] w-full rounded-3xl border border-black/10 bg-alabaster shadow-xl"
              >
                <img
                  src={ABOUT_CONTENT.mission.imageUrl}
                  alt={ABOUT_CONTENT.mission.heading}
                  className="h-full w-full object-cover"
                />
              </ParallaxMedia>
            </div>

            <div className="order-1 min-w-0 lg:order-2 lg:col-span-6">
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#0F766E]">
                Our Standard
              </span>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                {ABOUT_CONTENT.mission.heading}
              </h2>
              <div className="mt-4 space-y-4 text-sm leading-relaxed text-ink/80 sm:text-base">
                {ABOUT_CONTENT.mission.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

              <div className="mt-8 grid grid-cols-2 gap-4">
                {ABOUT_CONTENT.counters.map((counter) => (
                  <AnimatedCounter
                    key={counter.label}
                    toValue={counter.value}
                    suffix={counter.suffix}
                    label={counter.label}
                    className="rounded-2xl border border-black/10 bg-alabaster p-5 shadow-sm"
                    valueClassName="font-display text-3xl font-semibold text-ink sm:text-4xl"
                    labelClassName="mt-1 font-mono text-xs uppercase tracking-[0.16em] text-slate-muted"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* Workshop Craft Videography Reel & Commitment */}
      <RevealSection as="section" className="border-b border-white/10 bg-charcoal">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="min-w-0 lg:col-span-6">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-teal">
                Meerut Orthotic Craft &amp; Comfort Study
              </span>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-bone sm:text-4xl">
                {ABOUT_CONTENT.commitment.heading}
              </h2>
              <div className="mt-4 space-y-4 text-sm leading-relaxed text-silver-muted sm:text-base">
                {ABOUT_CONTENT.commitment.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to={ABOUT_CONTENT.commitment.ctaHref}
                  className="inline-flex items-center gap-2 rounded-full bg-copper px-6 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
                >
                  <span>{ABOUT_CONTENT.commitment.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <span className="font-mono text-xs text-silver-muted">
                  Direct from {BRAND_INFO.phoneDisplay}
                </span>
              </div>
            </div>

            <div className="min-w-0 space-y-4 lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-white/12 bg-obsidian p-2 shadow-2xl">
                <AmbientVideoReel
                  mp4Url={workshopReel.mp4Url}
                  webmUrl={workshopReel.webmUrl}
                  posterUrl={workshopReel.posterUrl}
                  ariaLabel={workshopReel.ariaLabel}
                  className="aspect-video w-full"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 font-mono text-xs text-silver-muted">
                  <span className="text-teal">Meerut Workshop &amp; Mobility Reel</span>
                  <span>Handmade 3-Layer Engineering</span>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-white/10 bg-obsidian">
                <img
                  src={ABOUT_CONTENT.commitment.imageUrl}
                  alt={ABOUT_CONTENT.commitment.heading}
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* Core Value Cards + Three Layer Technology */}
      <RevealSection
        as="section"
        className="border-b border-white/10 bg-obsidian editorial-grid-bg"
      >
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {ABOUT_CONTENT.valueCards.map((card) => (
              <div
                key={card.title}
                className="min-w-0 rounded-3xl border border-white/10 bg-charcoal p-6 shadow-lg"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-bone p-2">
                  <img
                    src={card.iconUrl}
                    alt={card.title}
                    className="h-full w-full object-contain"
                  />
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold text-bone">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-silver-muted">
                  {card.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-14 border-t border-white/10 pt-14">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-copper">
                <Layers className="h-3.5 w-3.5" />
                <span>Multi-Density Engineering</span>
              </div>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-bone sm:text-4xl">
                {ABOUT_CONTENT.threeLayerTech.heading}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-silver-muted sm:text-base">
                {ABOUT_CONTENT.threeLayerTech.intro}
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
              {ABOUT_CONTENT.threeLayerTech.layers.map((layer, index) => (
                <div
                  key={layer.title}
                  className="min-w-0 rounded-3xl border border-white/10 bg-[#15171E] p-6"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs uppercase tracking-[0.16em] text-teal">
                      Layer 0{index + 1} • {layer.subtitle}
                    </span>
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald" />
                  </div>
                  <h3 className="mt-3 font-display text-xl font-semibold text-bone">
                    {layer.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-silver-muted">
                    {layer.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </RevealSection>

      {/* I-N-S-O-L-E Acrostic */}
      <RevealSection
        as="section"
        className="border-b border-black/10 bg-bone text-ink editorial-grid-light"
      >
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-copper">
              The I-N-S-O-L-E Blueprint
            </span>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              {ABOUT_CONTENT.insoleAcrostic.heading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-muted sm:text-base">
              {ABOUT_CONTENT.insoleAcrostic.intro}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ABOUT_CONTENT.insoleAcrostic.items.map((item) => (
              <div
                key={item.letter}
                className="min-w-0 rounded-3xl border border-black/10 bg-alabaster p-6 shadow-sm"
              >
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-obsidian font-display text-2xl font-bold text-teal">
                  {item.letter}
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold text-ink">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-muted">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </RevealSection>

      {/* Newsletter Subscription */}
      <RevealSection
        as="section"
        id="newsletter"
        className="scroll-mt-24 bg-charcoal"
      >
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="rounded-3xl border border-white/12 bg-obsidian p-6 shadow-2xl sm:p-10">
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-teal">
              <Mail className="h-3.5 w-3.5" />
              <span>Foot Health &amp; Offers</span>
            </div>

            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-bone sm:text-4xl">
              {ABOUT_CONTENT.newsletter.heading}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-silver-muted sm:text-base">
              {ABOUT_CONTENT.newsletter.subtext}
            </p>

            <form
              onSubmit={handleNewsletterSubmit}
              noValidate
              data-testid="newsletter-form"
              className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-start"
            >
              <div className="min-w-0 flex-1">
                <label htmlFor="newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  value={email}
                  aria-invalid={Boolean(newsletterError)}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (newsletterError) setNewsletterError(null);
                  }}
                  placeholder="Enter your email address"
                  className="w-full rounded-full border border-white/15 bg-charcoal px-5 py-3 text-sm text-bone placeholder:text-silver-muted/60 focus:border-teal focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-copper px-7 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
              >
                <span>{ABOUT_CONTENT.newsletter.buttonLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {newsletterError && (
              <div
                role="alert"
                data-testid="newsletter-error"
                className="mt-4 rounded-2xl border border-copper/50 bg-copper/15 px-4 py-3 text-sm text-bone"
              >
                {newsletterError}
              </div>
            )}

            {newsletterSubscribed && (
              <div
                role="status"
                data-testid="newsletter-success"
                className="mt-4 flex items-center gap-2.5 rounded-2xl border border-emerald/45 bg-emerald/15 px-4 py-3 text-sm text-bone"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald" />
                <span>{ABOUT_CONTENT.newsletter.successMessage}</span>
              </div>
            )}
          </div>
        </div>
      </RevealSection>
    </PageLayout>
  );
}

export default AboutPage;
