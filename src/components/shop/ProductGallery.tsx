import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Film } from 'lucide-react';
import type { ProductImage, VideoReelAsset } from '../../types/insoleace';
import { AmbientVideoReel } from '../motion';

export interface ProductGalleryProps {
  images: ProductImage[];
  productName: string;
  reel?: VideoReelAsset;
  onSale?: boolean;
}

export function ProductGallery({
  images,
  productName,
  reel,
  onSale = false,
}: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [images]);

  const safeImages = images.length > 0 ? images : [];
  const safeIndex = activeIndex < safeImages.length ? activeIndex : 0;
  const current = safeImages[safeIndex] ?? safeImages[0];

  const handlePrev = () => {
    if (safeImages.length <= 1) return;
    setActiveIndex((idx) => (idx - 1 + safeImages.length) % safeImages.length);
  };

  const handleNext = () => {
    if (safeImages.length <= 1) return;
    setActiveIndex((idx) => (idx + 1) % safeImages.length);
  };

  return (
    <div className="space-y-4">
      {/* Main Studio Stage */}
      <div className="relative aspect-square overflow-hidden rounded-3xl border border-white/12 bg-[#F6F2EA] shadow-2xl">
        {current && (
          <img
            src={current.src}
            alt={current.alt || productName}
            data-testid="pdp-main-image"
            className="h-full w-full object-contain p-6 transition-all duration-300"
          />
        )}

        {onSale && (
          <span className="absolute left-4 top-4 rounded-full bg-copper px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-ink shadow">
            Sale!
          </span>
        )}

        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous product image"
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-black/15 bg-obsidian/80 text-bone backdrop-blur-md transition hover:bg-obsidian"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next product image"
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-black/15 bg-obsidian/80 text-bone backdrop-blur-md transition hover:bg-obsidian"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <div className="absolute bottom-3 right-3 rounded-full bg-obsidian/80 px-3 py-1 font-mono text-[11px] text-bone backdrop-blur-md tabular-nums">
              {safeIndex + 1} / {safeImages.length}
            </div>
          </>
        )}
      </div>

      {/* Thumbnail Strip */}
      {safeImages.length > 1 && (
        <div
          role="list"
          aria-label="Product gallery thumbnails"
          className="grid grid-cols-4 gap-2.5 sm:grid-cols-6"
        >
          {safeImages.map((img, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`View image ${idx + 1} of ${productName}`}
                aria-pressed={isSelected}
                data-testid={`gallery-thumb-${idx}`}
                className={`aspect-square overflow-hidden rounded-2xl border bg-[#F6F2EA] p-1.5 transition ${
                  isSelected
                    ? 'border-teal ring-2 ring-teal/40'
                    : 'border-white/15 opacity-75 hover:opacity-100'
                }`}
              >
                <img
                  src={img.src}
                  alt={img.alt || `${productName} view ${idx + 1}`}
                  className="h-full w-full object-contain"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Product Videography Motion Reel (always 16:9 aspect-video) */}
      {reel && (
        <div className="rounded-3xl border border-white/12 bg-[#15171E] p-3.5 shadow-xl">
          <div className="mb-2.5 flex items-center justify-between px-1 font-mono text-[11px] uppercase tracking-[0.18em] text-silver-muted">
            <span className="inline-flex items-center gap-1.5 text-teal">
              <Film className="h-3.5 w-3.5" />
              Studio Biomechanics Reel
            </span>
            <span>16:9 Motion Study</span>
          </div>
          <AmbientVideoReel
            mp4Url={reel.mp4Url}
            webmUrl={reel.webmUrl}
            posterUrl={reel.posterUrl}
            ariaLabel={reel.ariaLabel}
            className="aspect-video w-full"
          />
        </div>
      )}
    </div>
  );
}
