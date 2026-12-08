import { useState, type FormEvent } from 'react';
import { CheckCircle2, MessageSquarePlus, Quote, Star } from 'lucide-react';
import {
  SITE_REVIEWS,
  SITE_REVIEWS_SUMMARY,
  TESTIMONIALS,
} from '../../data';
import type { ReviewItem } from '../../types/insoleace';
import { RevealSection } from '../motion';

function StarRow({ rating }: { rating: number }) {
  return (
    <div
      className="inline-flex items-center gap-0.5 text-copper"
      aria-label={`${rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, idx) => (
        <Star
          key={idx}
          className={`h-4 w-4 ${
            idx < rating ? 'fill-copper text-copper' : 'text-white/20'
          }`}
        />
      ))}
    </div>
  );
}

export function TestimonialsAndReviews() {
  const [submittedReviews, setSubmittedReviews] = useState<ReviewItem[]>([]);
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const allReviews = [...SITE_REVIEWS, ...submittedReviews];
  const totalReviewCount = SITE_REVIEWS_SUMMARY.count + submittedReviews.length;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmittedNotice(null);

    if (!title.trim() || !body.trim() || !name.trim() || !email.trim()) {
      setFormError('Please fill in all required review fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!agreed) {
      setFormError(
        'Please confirm that this review is based on your own genuine experience.'
      );
      return;
    }

    const newReview: ReviewItem = {
      id: Date.now(),
      title: title.trim(),
      body: body.trim(),
      author: name.trim(),
      dateFormatted: new Intl.DateTimeFormat('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date()),
      rating,
      reviewOfLabel:
        'Review of Buy EVA Upper-Corrective Orthotic Insoles Online and MCR Upper – Corrective Orthotic Insoles',
    };

    setSubmittedReviews((prev) => [...prev, newReview]);
    setTitle('');
    setBody('');
    setName('');
    setEmail('');
    setRating(5);
    setAgreed(false);
    setFormError(null);
    setSubmittedNotice(
      'Thank you! Your review has been added to the customer feedback section.'
    );
  };

  return (
    <RevealSection
      as="section"
      id="reviews"
      className="scroll-mt-24 border-b border-white/10 bg-charcoal"
    >
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        {/* Header & Rating Summary */}
        <div className="flex flex-col gap-4 border-b border-white/10 pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-teal">
              Verified Shopper Feedback
            </span>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-bone sm:text-4xl">
              Trusted by Thousands Across India
            </h2>
          </div>
          <div className="inline-flex flex-wrap items-center gap-3 rounded-2xl border border-copper/30 bg-[#15171E] px-4 py-3">
            <StarRow rating={5} />
            <span className="font-mono text-xs text-bone">
              {submittedReviews.length === 0
                ? SITE_REVIEWS_SUMMARY.label
                : `5.0 out of 5 stars (based on ${totalReviewCount} reviews)`}
            </span>
          </div>
        </div>

        {/* 4 Customer Testimonials (Clean initials monogram avatar — zero placeholder.png) */}
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {TESTIMONIALS.map((item) => (
            <article
              key={item.id}
              className="flex min-w-0 flex-col justify-between rounded-3xl border border-white/10 bg-[#15171E] p-6 shadow-xl"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <StarRow rating={item.rating} />
                  <Quote className="h-4 w-4 text-teal/50" />
                </div>
                <span className="mt-3 inline-block rounded-full border border-emerald/30 bg-emerald/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-emerald">
                  {item.conditionTag}
                </span>
                <h3 className="mt-3 font-display text-lg font-semibold text-bone">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-silver-muted">
                  “{item.quote}”
                </p>
              </div>

              <div className="mt-6 flex items-center gap-3 border-t border-white/10 pt-4">
                {item.avatarUrl ? (
                  <img
                    src={item.avatarUrl}
                    alt={item.author}
                    className="h-10 w-10 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-teal/40 bg-teal/15 font-mono text-xs font-semibold text-teal"
                  >
                    {item.initials}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-bone">
                    {item.author}
                  </div>
                  <div className="font-mono text-[11px] text-silver-muted">
                    {item.timeAgoOrDate}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Site Reviews + Interactive Review Form */}
        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Site Reviews List */}
          <div className="min-w-0 space-y-4 lg:col-span-7">
            <h3 className="font-display text-2xl font-semibold text-bone">
              Recent Customer Reviews
            </h3>
            {allReviews.map((review) => (
              <article
                key={review.id}
                className="rounded-2xl border border-white/10 bg-[#15171E] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StarRow rating={review.rating} />
                  <span className="font-mono text-xs text-silver-muted">
                    {review.dateFormatted}
                  </span>
                </div>
                <h4 className="mt-3 font-display text-lg font-semibold text-bone">
                  {review.title}
                </h4>
                {review.reviewOfLabel && (
                  <p className="mt-1 font-mono text-[11px] text-teal">
                    {review.reviewOfLabel}
                  </p>
                )}
                <p className="mt-2.5 text-sm leading-relaxed text-silver-muted">
                  {review.body}
                </p>
                <div className="mt-3 font-mono text-xs font-medium text-bone">
                  — {review.author}
                </div>
              </article>
            ))}
          </div>

          {/* Interactive Review Form */}
          <div className="min-w-0 lg:col-span-5">
            <form
              onSubmit={handleSubmit}
              noValidate
              data-testid="home-review-form"
              className="rounded-3xl border border-white/12 bg-[#0D0E12] p-6 shadow-2xl"
            >
              <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-copper">
                <MessageSquarePlus className="h-4 w-4" />
                <span>Share Your Experience</span>
              </div>
              <h3 className="mt-2 font-display text-2xl font-semibold text-bone">
                Submit a Customer Review
              </h3>

              {formError && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-copper/50 bg-copper/15 px-3.5 py-2.5 text-xs text-bone"
                >
                  {formError}
                </div>
              )}

              {submittedNotice && (
                <div
                  role="status"
                  className="mt-4 flex items-center gap-2 rounded-xl border border-emerald/50 bg-emerald/15 px-3.5 py-2.5 text-xs text-emerald"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{submittedNotice}</span>
                </div>
              )}

              <div className="mt-5 space-y-4">
                <div>
                  <span className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted">
                    Your overall rating
                  </span>
                  <div className="mt-2 flex items-center gap-1.5">
                    {([1, 2, 3, 4, 5] as const).map((starValue) => (
                      <button
                        key={starValue}
                        type="button"
                        onClick={() => setRating(starValue)}
                        aria-label={`Rate ${starValue} star${starValue > 1 ? 's' : ''}`}
                        aria-pressed={rating === starValue}
                        className="rounded-lg border border-white/10 bg-[#15171E] p-1.5 transition hover:border-copper"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            starValue <= rating
                              ? 'fill-copper text-copper'
                              : 'text-white/25'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="home-review-title"
                    className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                  >
                    Title of your review *
                  </label>
                  <input
                    id="home-review-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Summarize your experience"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15171E] px-3.5 py-2.5 text-sm text-bone placeholder:text-silver-muted/60 focus:border-teal focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="home-review-body"
                    className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                  >
                    Your review *
                  </label>
                  <textarea
                    id="home-review-body"
                    rows={3}
                    required
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Tell us how InsoleAce insoles helped your comfort"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15171E] px-3.5 py-2.5 text-sm text-bone placeholder:text-silver-muted/60 focus:border-teal focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="home-review-name"
                      className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                    >
                      Your name *
                    </label>
                    <input
                      id="home-review-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name"
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15171E] px-3.5 py-2.5 text-sm text-bone placeholder:text-silver-muted/60 focus:border-teal focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="home-review-email"
                      className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
                    >
                      Your email *
                    </label>
                    <input
                      id="home-review-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15171E] px-3.5 py-2.5 text-sm text-bone placeholder:text-silver-muted/60 focus:border-teal focus:outline-none"
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-silver-muted">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-white/25 bg-[#15171E] accent-teal"
                  />
                  <span>
                    This review is based on my own experience and is my genuine opinion.
                  </span>
                </label>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center rounded-full bg-copper px-5 py-3 text-sm font-semibold text-ink transition hover:bg-[#ff7f50]"
                >
                  Submit Review
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </RevealSection>
  );
}
