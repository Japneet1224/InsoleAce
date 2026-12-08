import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { useSmoothScroll } from './SmoothScrollProvider';

export interface AmbientVideoReelProps {
  mp4Url: string;
  webmUrl: string;
  posterUrl: string;
  ariaLabel: string;
  className?: string;
}

export function AmbientVideoReel({
  mp4Url,
  webmUrl,
  posterUrl,
  ariaLabel,
  className = '',
}: AmbientVideoReelProps) {
  const { isReducedMotion } = useSmoothScroll();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [hasError, setHasError] = useState(false);
  const [isPlaying, setIsPlaying] = useState(!isReducedMotion);
  const [userPaused, setUserPaused] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    if (!video || !container || hasError) return;

    const tryPlay = () => {
      if (isReducedMotion || userPaused) return;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    };

    if (isReducedMotion) {
      video.pause();
      setIsPlaying(false);
    } else if (!userPaused) {
      tryPlay();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !isReducedMotion && !userPaused) {
            tryPlay();
          } else {
            video.pause();
            setIsPlaying(false);
          }
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, [hasError, isReducedMotion, userPaused]);

  const handleTogglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      setUserPaused(false);
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      setUserPaused(true);
      video.pause();
      setIsPlaying(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-[#0D0E12] ${className}`}
    >
      {hasError ? (
        <img
          src={posterUrl}
          alt={ariaLabel}
          className="h-full w-full object-cover"
        />
      ) : (
        <video
          ref={videoRef}
          autoPlay={!isReducedMotion}
          muted
          loop
          playsInline
          preload="auto"
          poster={posterUrl}
          aria-label={ariaLabel}
          onError={() => setHasError(true)}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          className="h-full w-full object-cover"
        >
          <source src={mp4Url} type="video/mp4" />
          <source src={webmUrl} type="video/webm" />
        </video>
      )}

      {!hasError && (
        <button
          type="button"
          onClick={handleTogglePlayback}
          aria-label={isPlaying ? `Pause ${ariaLabel}` : `Play ${ariaLabel}`}
          className="absolute bottom-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-[#0D0E12]/75 text-bone backdrop-blur-md transition hover:border-teal hover:text-teal"
        >
          {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </button>
      )}
    </div>
  );
}
