import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FileText, Mail, ShieldCheck } from 'lucide-react';
import { PageLayout } from '../components/layout';
import { KineticHeadline, RevealSection, useSmoothScroll } from '../components/motion';
import {
  BRAND_INFO,
  PAGE_METADATA,
  PRIVACY_POLICY,
  TERMS_CONDITIONS,
} from '../data';
import type { LegalDocument } from '../types/insoleace';

export interface LegalPageProps {
  docType?: 'privacy' | 'terms';
  docKey?: 'privacy' | 'terms';
}

function renderParagraphWithEmailLink(text: string, email: string) {
  if (!text.includes(email)) {
    return text;
  }
  const parts = text.split(email);
  return (
    <>
      {parts.map((part, idx) => (
        <Fragment key={idx}>
          {part}
          {idx < parts.length - 1 && (
            <a
              href={`mailto:${email}`}
              className="font-semibold text-[#0F766E] underline decoration-[#0F766E]/50 underline-offset-4 hover:text-copper"
            >
              {email}
            </a>
          )}
        </Fragment>
      ))}
    </>
  );
}

export function LegalPage({ docType, docKey }: LegalPageProps) {
  const { scrollTo } = useSmoothScroll();
  const resolvedType = docType ?? docKey ?? 'privacy';
  const doc: LegalDocument =
    resolvedType === 'terms' ? TERMS_CONDITIONS : PRIVACY_POLICY;
  const meta =
    resolvedType === 'terms'
      ? PAGE_METADATA['/terms-and-conditions/']
      : PAGE_METADATA['/privacy-policy/'];

  const siblingPath =
    resolvedType === 'terms' ? '/privacy-policy/' : '/terms-and-conditions/';
  const siblingLabel =
    resolvedType === 'terms' ? 'Read Privacy Policy' : 'Read Terms & Conditions';

  return (
    <PageLayout title={meta?.title ?? doc.seoTitle} description={meta?.description ?? doc.metaDescription}>
      {/* Hero */}
      <section className="border-b border-white/10 bg-obsidian ambient-glow-obsidian editorial-grid-bg">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-2 font-mono text-xs text-silver-muted"
          >
            <Link to="/" className="hover:text-teal">
              Home
            </Link>
            <span>/</span>
            <span className="text-bone">{doc.title}</span>
          </nav>

          <div className="inline-flex items-center gap-2 rounded-full border border-teal/35 bg-teal/10 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-teal">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>InsoleAce Legal &amp; Policy</span>
          </div>

          <KineticHeadline
            as="h1"
            triggerOnScroll={false}
            className="mt-4 font-display text-3xl font-semibold tracking-tight text-bone sm:text-5xl"
          >
            {doc.title}
          </KineticHeadline>

          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-silver-muted sm:text-base">
            {doc.intro}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={siblingPath}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-bone transition hover:border-teal hover:text-teal"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{siblingLabel}</span>
            </Link>
            <Link
              to="/contact-us/"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-charcoal px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-silver-muted transition hover:border-copper hover:text-copper"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Contact Support</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Policy Body with Jump TOC */}
      <section className="border-b border-black/10 bg-bone text-ink editorial-grid-light">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Jump TOC */}
            <aside className="min-w-0 lg:col-span-4">
              <div className="rounded-3xl border border-black/10 bg-alabaster p-5 shadow-sm lg:sticky lg:top-24 sm:p-6">
                <div className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-copper">
                  Quick Navigation
                </div>
                <h2 className="mt-1 font-display text-xl font-semibold text-ink">
                  {doc.sections.length} Sections
                </h2>

                <nav aria-label="Document sections" className="mt-4 space-y-1.5">
                  {doc.sections.map((section) => {
                    const anchorId = `section-${section.number}`;
                    return (
                      <a
                        key={section.number}
                        href={`#${anchorId}`}
                        onClick={(e) => {
                          e.preventDefault();
                          scrollTo(`#${anchorId}`, { offset: -96, duration: 0.55 });
                        }}
                        className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm text-ink/80 transition hover:bg-bone hover:text-ink"
                      >
                        <span className="min-w-0 truncate">
                          <span className="mr-2 font-mono text-xs font-semibold text-copper">
                            0{section.number}.
                          </span>
                          {section.heading}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-muted" />
                      </a>
                    );
                  })}
                </nav>

                <div className="mt-6 border-t border-black/10 pt-4 text-xs text-slate-muted">
                  <div className="font-semibold text-ink">
                    {BRAND_INFO.brandName} ({BRAND_INFO.legalOwner})
                  </div>
                  <p className="mt-1 leading-relaxed">{BRAND_INFO.address}</p>
                  <a
                    href={`mailto:${BRAND_INFO.email}`}
                    className="mt-2 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#0F766E] underline"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>{BRAND_INFO.email}</span>
                  </a>
                </div>
              </div>
            </aside>

            {/* Sections */}
            <div className="min-w-0 space-y-6 lg:col-span-8">
              {doc.sections.map((section) => {
                const anchorId = `section-${section.number}`;
                return (
                  <RevealSection
                    key={section.number}
                    as="section"
                    id={anchorId}
                    className="scroll-mt-24 rounded-3xl border border-black/10 bg-alabaster p-6 shadow-sm sm:p-8"
                  >
                    <div className="flex items-baseline gap-3 border-b border-black/10 pb-3">
                      <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-copper">
                        Section {section.number}
                      </span>
                      <h2 className="font-display text-2xl font-semibold text-ink">
                        {section.heading}
                      </h2>
                    </div>

                    <div className="mt-4 space-y-3 text-sm leading-relaxed text-ink/85 sm:text-base">
                      {section.intro && <p>{section.intro}</p>}

                      {section.paragraphs?.map((paragraph, pIdx) => (
                        <p key={pIdx}>
                          {renderParagraphWithEmailLink(paragraph, BRAND_INFO.email)}
                        </p>
                      ))}

                      {section.bullets && section.bullets.length > 0 && (
                        <ul className="list-disc space-y-2 pl-5">
                          {section.bullets.map((bullet, bIdx) => (
                            <li key={bIdx}>{bullet}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </RevealSection>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </PageLayout>
  );
}

export default LegalPage;
