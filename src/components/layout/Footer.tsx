import { Link } from 'react-router-dom';
import {
  ArrowUp,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Youtube,
} from 'lucide-react';
import { useSmoothScroll } from '../motion';
import { BRAND_INFO, FOOTER_LINKS } from '../../data';

function WhatsAppIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.04 2C6.54 2 2.08 6.46 2.08 11.96c0 1.75.46 3.46 1.33 4.97L2 22l5.2-1.36a9.92 9.92 0 0 0 4.84 1.24h.01c5.5 0 9.96-4.46 9.96-9.96A9.95 9.95 0 0 0 12.04 2Zm5.8 14.12c-.25.7-1.44 1.33-2 1.41-.51.08-1.15.11-1.85-.11-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.29-5.06-4.49-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.25.6.85 2.07.92 2.22.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.44.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.13 1.01 2.09 1.32 2.39 1.47.3.15.47.13.65-.08.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.74.82 2.04.97.3.15.5.22.57.35.08.13.08.73-.17 1.43Z" />
    </svg>
  );
}

export function Footer() {
  const { scrollTo } = useSmoothScroll();

  const quickLinks = FOOTER_LINKS.filter((link) => link.group === 'quick');
  const conditionLinks = FOOTER_LINKS.filter((link) => link.group === 'conditions');
  const legalLinks = FOOTER_LINKS.filter((link) => link.group === 'legal');

  return (
    <>
      <footer className="relative border-t border-[#c8f231]/10 bg-[#0A0B0E] text-bone">
        <div className="mx-auto max-w-7xl px-4 pt-14 pb-32 sm:px-6 sm:pb-36 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
            {/* Brand Column */}
            <div className="lg:col-span-4">
              <Link to="/" className="inline-flex items-center gap-3">
                <img
                  src={BRAND_INFO.logoFullUrl}
                  alt={BRAND_INFO.logoAlt}
                  className="h-10 w-auto object-contain"
                />
                <div>
                  <span className="font-display text-xl font-semibold text-bone">
                    {BRAND_INFO.brandName}
                  </span>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal">
                    Handmade in Meerut, India
                  </p>
                </div>
              </Link>

              <p className="mt-4 max-w-sm text-sm leading-relaxed text-silver-muted">
                {BRAND_INFO.footerBlurb}
              </p>

              {/* Social Icons */}
              <div className="mt-6 flex items-center gap-3">
                <a
                  href={BRAND_INFO.socials.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="InsoleAce on Facebook"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/5 text-bone/80 transition hover:border-teal hover:text-teal"
                >
                  <Facebook className="h-4 w-4" />
                </a>
                <a
                  href={BRAND_INFO.socials.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="InsoleAce on Instagram"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/5 text-bone/80 transition hover:border-copper hover:text-copper"
                >
                  <Instagram className="h-4 w-4" />
                </a>
                <a
                  href={BRAND_INFO.socials.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="InsoleAce on YouTube"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/5 text-bone/80 transition hover:border-copper hover:text-copper"
                >
                  <Youtube className="h-4 w-4" />
                </a>
              </div>
            </div>

            {/* Quick Links */}
            <div className="lg:col-span-2">
              <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-silver-muted">
                Quick Links
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {quickLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      to={link.href}
                      className="text-bone/80 transition hover:text-teal"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Medical Conditions */}
            <div className="lg:col-span-3">
              <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-silver-muted">
                Medical Conditions
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {conditionLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      to={link.href}
                      className="text-bone/80 transition hover:text-teal"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Legal & Contact */}
            <div className="lg:col-span-3">
              <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-silver-muted">
                Legal &amp; Studio
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {legalLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      to={link.href}
                      className="text-bone/80 transition hover:text-teal"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="mt-5 space-y-2.5 border-t border-white/10 pt-4 text-xs text-silver-muted">
                <a
                  href={`mailto:${BRAND_INFO.email}`}
                  className="flex items-center gap-2 text-bone/80 transition hover:text-teal"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0 text-teal" />
                  <span>{BRAND_INFO.email}</span>
                </a>
                <a
                  href={`tel:${BRAND_INFO.whatsappNumber}`}
                  className="flex items-center gap-2 text-bone/80 transition hover:text-teal"
                >
                  <Phone className="h-3.5 w-3.5 shrink-0 text-emerald" />
                  <span>{BRAND_INFO.phoneDisplay}</span>
                </a>
                <div className="flex items-start gap-2 leading-relaxed">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-copper" />
                  <span>{BRAND_INFO.address}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-silver-muted sm:flex-row sm:items-center">
            <p>{BRAND_INFO.copyright}</p>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-silver-muted/80">
              Owned by {BRAND_INFO.legalOwner} • Meerut, UP
            </p>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp & Scroll-to-Top Dock */}
      <div className="fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={() => scrollTo(0)}
          aria-label="Scroll to top"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#15171E]/90 text-bone shadow-lg backdrop-blur-md transition hover:border-teal hover:text-teal sm:h-10 sm:w-10"
        >
          <ArrowUp className="h-4 w-4" />
        </button>

        <a
          href={BRAND_INFO.whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Chat on WhatsApp (${BRAND_INFO.whatsappNumber})`}
          className="inline-flex h-11 w-11 items-center justify-center gap-2 rounded-full border border-emerald/40 bg-emerald text-sm font-semibold text-ink shadow-xl transition hover:bg-[#34d399] sm:h-12 sm:w-auto sm:px-3.5"
        >
          <WhatsAppIcon className="h-5 w-5 shrink-0" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      </div>
    </>
  );
}
