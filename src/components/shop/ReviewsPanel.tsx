import { useState, type FormEvent } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import type { ReviewItem } from '../../types/insoleace';

export interface ReviewsPanelProps {
  productId: number;
  productName: string;
  averageRating: number;
  reviews: ReviewItem[];
  addedReviews?: ReviewItem[];
  onAddReview?: (review: ReviewItem) => void;
}

export function ReviewsPanel({
  productId,
  productName,
  averageRating,
  reviews,
  addedReviews,
  onAddReview,
}: ReviewsPanelProps) {
  const [internalAddedReviews, setInternalAddedReviews] = useState<ReviewItem[]>([]);
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [author, setAuthor] = useState('');
  const [email, setEmail] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const activeAddedReviews = onAddReview
    ? (addedReviews ?? [])
    : internalAddedReviews;
  const combinedReviews = [...reviews, ...activeAddedReviews];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSuccess(null);

    if (!author.trim() || !email.trim() || !body.trim()) {
      setError('Please complete your name, email, and review text.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    const newReview: ReviewItem = {
      id: Date.now(),
      productId,
      title: author.trim(),
      author: author.trim(),
      dateFormatted: new Intl.DateTimeFormat('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date()),
      rating,
      body: body.trim(),
      verified: false,
    };

    if (onAddReview) {
      onAddReview(newReview);
    } else {
      setInternalAddedReviews((prev) => [...prev, newReview]);
    }
    setAuthor('');
    setEmail('');
    setBody('');
    setRating(5);
    setError(null);
    setSuccess('Your product review has been submitted.');
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Review List */}
      <div className="space-y-4 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0D0E12] p-5">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.18em] text-teal">
              Verified Customer Rating
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-display text-3xl font-semibold text-alabaster tabular-nums">
                {averageRating.toFixed(1)}
              </span>
              <span className="font-mono text-xs text-silver-muted">
                out of 5 ({combinedReviews.length} reviews)
              </span>
            </div>
          </div>
          <div className="inline-flex items-center gap-1 text-copper">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Star key={idx} className="h-5 w-5 fill-copper text-copper" />
            ))}
          </div>
        </div>

        {combinedReviews.map((review) => (
          <article
            key={review.id}
            data-testid="pdp-review-item"
            className="rounded-2xl border border-white/10 bg-[#0D0E12] p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star
                    key={idx}
                    className={`h-4 w-4 ${
                      idx < review.rating
                        ? 'fill-copper text-copper'
                        : 'text-white/20'
                    }`}
                  />
                ))}
              </div>
              <span className="font-mono text-xs text-silver-muted">
                {review.dateFormatted}
              </span>
            </div>
            <div className="mt-2 font-semibold text-bone">{review.author}</div>
            <p className="mt-2 text-sm leading-relaxed text-silver-muted">
              {review.body}
            </p>
          </article>
        ))}
      </div>

      {/* Add Review Form */}
      <div className="lg:col-span-5">
        <form
          onSubmit={handleSubmit}
          noValidate
          data-testid="pdp-review-form"
          className="rounded-3xl border border-white/12 bg-[#0D0E12] p-6"
        >
          <h3 className="font-display text-xl font-semibold text-bone">
            Add a Review for {productName}
          </h3>
          <p className="mt-1 text-xs text-silver-muted">
            Your email address will not be published. Required fields are marked *
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-copper/50 bg-copper/15 px-3.5 py-2.5 text-xs text-bone"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              className="mt-4 flex items-center gap-2 rounded-xl border border-emerald/50 bg-emerald/15 px-3.5 py-2.5 text-xs text-emerald"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <div className="mt-4 space-y-4">
            <div>
              <span className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted">
                Your rating *
              </span>
              <div className="mt-2 flex items-center gap-1.5">
                {([1, 2, 3, 4, 5] as const).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setRating(val)}
                    aria-label={`Rate ${val} out of 5`}
                    aria-pressed={rating === val}
                    className="rounded-lg border border-white/10 bg-[#15171E] p-1.5"
                  >
                    <Star
                      className={`h-4 w-4 ${
                        val <= rating ? 'fill-copper text-copper' : 'text-white/25'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="pdp-review-body"
                className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
              >
                Your review *
              </label>
              <textarea
                id="pdp-review-body"
                rows={4}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15171E] px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="pdp-review-name"
                className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
              >
                Name *
              </label>
              <input
                id="pdp-review-name"
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15171E] px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="pdp-review-email"
                className="block font-mono text-xs uppercase tracking-[0.14em] text-silver-muted"
              >
                Email *
              </label>
              <input
                id="pdp-review-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15171E] px-3.5 py-2.5 text-sm text-bone focus:border-teal focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center rounded-full bg-teal px-5 py-3 text-sm font-semibold text-ink transition hover:bg-[#5eead4]"
            >
              Submit Review
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
