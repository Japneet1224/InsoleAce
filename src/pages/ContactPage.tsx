import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { PageLayout } from '../components/layout';
import { KineticHeadline, RevealSection } from '../components/motion';
import { BRAND_INFO, CONTACT_CONTENT, PAGE_METADATA } from '../data';

interface ContactFormState {
  firstName: string;
  lastName: string;
  email: string;
  message: string;
}

const INITIAL_CONTACT_FORM: ContactFormState = {
  firstName: '',
  lastName: '',
  email: '',
  message: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactPage() {
  const meta = PAGE_METADATA['/contact-us/'];
  const [form, setForm] = useState<ContactFormState>(INITIAL_CONTACT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedSender, setSubmittedSender] = useState<string | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState(false);

  const googleMapsDirectUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    CONTACT_CONTENT.address
  )}`;

  const updateField = <K extends keyof ContactFormState>(
    key: K,
    value: ContactFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!form.firstName.trim()) {
      nextErrors.firstName = 'Please enter your first name.';
    }
    if (!form.lastName.trim()) {
      nextErrors.lastName = 'Please enter your last name.';
    }
    if (!EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!form.message.trim()) {
      nextErrors.message = 'Please enter your comment or message.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSubmittedSender(null);
      return;
    }

    setErrors({});
    setSubmittedSender(`${form.firstName.trim()} ${form.lastName.trim()}`);
    setForm(INITIAL_CONTACT_FORM);
  };

  return (
    <PageLayout title={meta.title} description={meta.description}>
      {/* Hero */}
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
            <span className="text-bone">Contact Us</span>
          </nav>

          <div className="inline-flex items-center gap-2 rounded-full border border-emerald/35 bg-emerald/10 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-emerald">
            <Clock className="h-3.5 w-3.5" />
            <span>24-Hour Support Response SLA</span>
          </div>

          <KineticHeadline
            as="h1"
            triggerOnScroll={false}
            className="mt-4 font-display text-3xl font-semibold tracking-tight text-bone sm:text-5xl"
          >
            {CONTACT_CONTENT.heading}
          </KineticHeadline>

          <p className="mt-3 font-display text-xl text-teal">
            {CONTACT_CONTENT.lead}
          </p>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-silver-muted sm:text-base">
            {CONTACT_CONTENT.slaText}
          </p>
        </div>
      </section>

      {/* Contact Channels + Map + Form */}
      <RevealSection as="section" className="bg-charcoal">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left Info & Map */}
            <div className="min-w-0 space-y-5 lg:col-span-5">
              <div className="rounded-3xl border border-white/10 bg-[#0D0E12] p-6 shadow-xl">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-teal/30 bg-teal/10 text-teal">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-xs uppercase tracking-[0.16em] text-silver-muted">
                      {CONTACT_CONTENT.addressLabel}
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-bone">
                      {CONTACT_CONTENT.address}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-start gap-3.5 border-t border-white/10 pt-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-copper/30 bg-copper/10 text-copper">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-xs uppercase tracking-[0.16em] text-silver-muted">
                      {CONTACT_CONTENT.emailLabel}
                    </div>
                    <a
                      href={`mailto:${CONTACT_CONTENT.email}`}
                      className="mt-1 inline-block break-all text-sm font-semibold text-teal underline underline-offset-4 hover:text-bone"
                    >
                      {CONTACT_CONTENT.email}
                    </a>
                  </div>
                </div>

                <div className="mt-5 flex items-start gap-3.5 border-t border-white/10 pt-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald/30 bg-emerald/10 text-emerald">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-xs uppercase tracking-[0.16em] text-silver-muted">
                      {CONTACT_CONTENT.phoneLabel}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3">
                      <a
                        href={`tel:${BRAND_INFO.whatsappNumber}`}
                        className="font-mono text-sm font-semibold text-bone hover:text-teal"
                      >
                        {CONTACT_CONTENT.phone}
                      </a>
                      <a
                        href={BRAND_INFO.whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald/40 bg-emerald/15 px-3 py-1 font-mono text-xs font-medium text-emerald transition hover:bg-emerald/25"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive Meerut Workshop Map Card (opt-in iframe) */}
              <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#0D0E12] shadow-xl">
                {!mapLoaded || mapError ? (
                  <div className="editorial-grid-bg p-6">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-teal">
                        Meerut Workshop Pin • 250002
                      </span>
                      <MapPin className="h-4 w-4 text-copper" />
                    </div>
                    <h2 className="mt-2 font-display text-xl font-semibold text-bone">
                      InsoleAce Meerut Workshop
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-silver-muted">
                      {CONTACT_CONTENT.address}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        data-testid="load-contact-map"
                        onClick={() => {
                          setMapError(false);
                          setMapLoaded(true);
                        }}
                        className="inline-flex items-center gap-2 rounded-full bg-teal px-4 py-2 text-xs font-semibold text-ink transition hover:bg-emerald"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span>Load Interactive Map</span>
                      </button>
                      <a
                        href={googleMapsDirectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-bone transition hover:border-teal hover:text-teal"
                      >
                        <span>Open in Google Maps</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                ) : (
                  <div>
                    <iframe
                      src={CONTACT_CONTENT.mapsEmbedUrl}
                      title="InsoleAce Meerut Workshop Location Map"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      data-lenis-prevent
                      onError={() => setMapError(true)}
                      className="h-64 w-full border-0"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-3 text-xs text-silver-muted">
                      <span>Meerut, Uttar Pradesh 250002</span>
                      <a
                        href={googleMapsDirectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-teal hover:underline"
                      >
                        <span>Open in Google Maps</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Contact Form */}
            <div className="min-w-0 lg:col-span-7">
              <div className="rounded-3xl border border-white/12 bg-[#0D0E12] p-6 shadow-2xl sm:p-8">
                <h2 className="font-display text-2xl font-semibold text-bone sm:text-3xl">
                  {CONTACT_CONTENT.formTitle}
                </h2>
                <p className="mt-1.5 text-sm text-silver-muted">
                  Share your foot condition, shoe type, or sizing question for personalized guidance.
                </p>

                {Object.keys(errors).length > 0 && (
                  <div
                    role="alert"
                    data-testid="contact-error-summary"
                    className="mt-5 rounded-2xl border border-copper/55 bg-copper/15 p-4 text-sm text-bone"
                  >
                    Please fill in all required fields marked with * before submitting.
                  </div>
                )}

                {submittedSender && (
                  <div
                    role="status"
                    data-testid="contact-success"
                    className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald/45 bg-emerald/15 p-4 text-sm text-bone"
                  >
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald" />
                    <div>
                      <div className="font-semibold">
                        Message received from {submittedSender}
                      </div>
                      <p className="mt-1 text-silver-muted">
                        {CONTACT_CONTENT.successMessage}
                      </p>
                    </div>
                  </div>
                )}

                <form
                  onSubmit={handleSubmit}
                  noValidate
                  data-testid="contact-form"
                  className="mt-6 space-y-5"
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="min-w-0">
                      <label
                        htmlFor="contact-first-name"
                        className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                      >
                        First Name *
                      </label>
                      <input
                        id="contact-first-name"
                        type="text"
                        value={form.firstName}
                        aria-invalid={Boolean(errors.firstName)}
                        onChange={(e) => updateField('firstName', e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-white/15 bg-charcoal px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
                      />
                      {errors.firstName && (
                        <p className="mt-1 text-xs text-copper">
                          {errors.firstName}
                        </p>
                      )}
                    </div>

                    <div className="min-w-0">
                      <label
                        htmlFor="contact-last-name"
                        className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                      >
                        Last Name *
                      </label>
                      <input
                        id="contact-last-name"
                        type="text"
                        value={form.lastName}
                        aria-invalid={Boolean(errors.lastName)}
                        onChange={(e) => updateField('lastName', e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-white/15 bg-charcoal px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
                      />
                      {errors.lastName && (
                        <p className="mt-1 text-xs text-copper">
                          {errors.lastName}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                    >
                      Email *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={form.email}
                      aria-invalid={Boolean(errors.email)}
                      onChange={(e) => updateField('email', e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-charcoal px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-copper">{errors.email}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                    >
                      Comment or Message *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      value={form.message}
                      aria-invalid={Boolean(errors.message)}
                      onChange={(e) => updateField('message', e.target.value)}
                      placeholder="Tell us about your foot pain, UK shoe size, or order question..."
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-charcoal px-3.5 py-2.5 text-sm text-bone placeholder:text-silver-muted/60 focus:border-teal focus:outline-none"
                    />
                    {errors.message && (
                      <p className="mt-1 text-xs text-copper">
                        {errors.message}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    data-testid="contact-submit-button"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-copper px-7 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
                  >
                    <Send className="h-4 w-4" />
                    <span>{CONTACT_CONTENT.submitLabel}</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </RevealSection>
    </PageLayout>
  );
}

export default ContactPage;
