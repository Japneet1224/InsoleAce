import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSmoothScroll } from './SmoothScrollProvider';

gsap.registerPlugin(ScrollTrigger);

export interface ScrollVideoChapter {
  at: number;
  label: string;
  detail: string;
}

export interface ScrollVideoCanvasProps {
  frameBaseUrl: string;
  frameCount: number;
  extension?: 'webp';
  posterUrl: string;
  title: string;
  chapters?: ScrollVideoChapter[];
  className?: string;
}

function buildFrameUrl(baseUrl: string, index1Based: number, extension: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const padded = String(index1Based).padStart(4, '0');
  return `${cleanBase}/frame_${padded}.${extension}`;
}

export function ScrollVideoCanvas({
  frameBaseUrl,
  frameCount,
  extension = 'webp',
  posterUrl,
  title,
  chapters = [],
  className = '',
}: ScrollVideoCanvasProps) {
  const { isReducedMotion, scrollTo } = useSmoothScroll();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const framesRef = useRef<(HTMLImageElement | null)[]>([]);
  const posterImageRef = useRef<HTMLImageElement | null>(null);
  const currentFrameRef = useRef<number>(1);
  const canvasReadyRef = useRef<boolean>(false);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);

  const initialFrame = isReducedMotion ? Math.min(frameCount, Math.max(1, Math.round(frameCount * 0.74))) : 1;
  const [activeFrame, setActiveFrame] = useState<number>(initialFrame);
  const [progress, setProgress] = useState<number>(
    isReducedMotion ? 0.74 : 0
  );
  const [loadedCount, setLoadedCount] = useState<number>(0);
  const [canvasReady, setCanvasReady] = useState<boolean>(false);
  const [allowPin, setAllowPin] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.innerHeight >= 680;
  });

  const drawFrame = useCallback(
    (requestedIndex: number) => {
      const canvas = canvasRef.current;
      const stage = stageRef.current;
      if (!canvas || !stage) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = stage.clientWidth || 1280;
      const height = stage.clientHeight || 720;
      const targetW = Math.max(1, Math.round(width * dpr));
      const targetH = Math.max(1, Math.round(height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const clamped = Math.max(1, Math.min(frameCount, requestedIndex));
      let img: HTMLImageElement | null = framesRef.current[clamped] ?? null;

      if (!img || !img.complete || img.naturalWidth === 0) {
        // Nearest loaded frame fallback
        let bestDist = Infinity;
        for (let idx = 1; idx <= frameCount; idx++) {
          const candidate = framesRef.current[idx];
          if (candidate && candidate.complete && candidate.naturalWidth > 0) {
            const dist = Math.abs(idx - clamped);
            if (dist < bestDist) {
              bestDist = dist;
              img = candidate;
            }
          }
        }
      }

      if (!img || !img.complete || img.naturalWidth === 0) {
        const posterImg = posterImageRef.current;
        if (posterImg && posterImg.complete && posterImg.naturalWidth > 0) {
          img = posterImg;
        }
      }

      if (!img || !img.complete || img.naturalWidth === 0) {
        return;
      }

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#0D0E12';
      ctx.fillRect(0, 0, targetW, targetH);

      const scale = Math.min(targetW / img.naturalWidth, targetH / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const offsetX = (targetW - drawW) / 2;
      const offsetY = (targetH - drawH) / 2;

      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      ctx.restore();
      if (!canvasReadyRef.current) {
        canvasReadyRef.current = true;
        setCanvasReady(true);
      }
    },
    [frameCount]
  );

  // Progressive 1-based frame preloading
  useEffect(() => {
    let cancelled = false;
    framesRef.current = new Array<HTMLImageElement | null>(frameCount + 1).fill(null);
    canvasReadyRef.current = false;
    setCanvasReady(false);
    let loaded = 0;

    const posterImg = new Image();
    posterImg.decoding = 'async';
    posterImg.onload = () => {
      if (!cancelled) {
        posterImageRef.current = posterImg;
        drawFrame(currentFrameRef.current);
      }
    };
    posterImg.src = posterUrl;

    const loadSingleFrame = (idx: number): Promise<void> =>
      new Promise((resolve) => {
        if (cancelled) {
          resolve();
          return;
        }
        const image = new Image();
        image.decoding = 'async';
        image.onload = () => {
          if (!cancelled) {
            framesRef.current[idx] = image;
            loaded += 1;
            setLoadedCount(loaded);
            if (
              idx === currentFrameRef.current ||
              idx === 1 ||
              !canvasReadyRef.current
            ) {
              drawFrame(currentFrameRef.current);
            }
          }
          resolve();
        };
        image.onerror = () => resolve();
        image.src = buildFrameUrl(frameBaseUrl, idx, extension);
      });

    const priorityIndices = Array.from(
      new Set([
        1,
        Math.max(1, Math.round(frameCount * 0.25)),
        Math.max(1, Math.round(frameCount * 0.5)),
        Math.max(1, Math.round(frameCount * 0.75)),
        frameCount,
      ])
    );

    const remainingIndices: number[] = [];
    for (let i = 1; i <= frameCount; i++) {
      if (!priorityIndices.includes(i)) {
        remainingIndices.push(i);
      }
    }

    const runPreload = async () => {
      await Promise.all(priorityIndices.map((idx) => loadSingleFrame(idx)));
      const batchSize = 6;
      for (let i = 0; i < remainingIndices.length; i += batchSize) {
        if (cancelled) break;
        const batch = remainingIndices.slice(i, i + batchSize);
        await Promise.all(batch.map((idx) => loadSingleFrame(idx)));
      }
    };

    void runPreload();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frameBaseUrl, frameCount, extension, posterUrl]);

  // Resize observer to keep DPR canvas crisp
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const observer = new ResizeObserver(() => {
      drawFrame(currentFrameRef.current);
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [drawFrame]);

  // Only pin when viewport height and component height fit comfortably below sticky header
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updatePinEligibility = () => {
      const rootHeight = rootRef.current?.offsetHeight ?? 0;
      const fitsPinned =
        window.innerHeight >= 680 &&
        (rootHeight === 0 || rootHeight <= window.innerHeight - 84);
      setAllowPin(fitsPinned);
    };
    updatePinEligibility();
    window.addEventListener('resize', updatePinEligibility);
    return () => window.removeEventListener('resize', updatePinEligibility);
  }, []);

  // GSAP ScrollTrigger pinning + scrub
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    if (isReducedMotion) {
      const staticFrame = Math.min(frameCount, Math.max(1, Math.round(frameCount * 0.74)));
      currentFrameRef.current = staticFrame;
      setActiveFrame(staticFrame);
      setProgress(0.74);
      drawFrame(staticFrame);
      return;
    }

    const handleTriggerUpdate = (self: ScrollTrigger) => {
      const p = Math.max(0, Math.min(1, self.progress));
      const frameIdx = Math.max(
        1,
        Math.min(frameCount, 1 + Math.round(p * (frameCount - 1)))
      );
      currentFrameRef.current = frameIdx;
      setProgress(p);
      setActiveFrame(frameIdx);
      drawFrame(frameIdx);
    };

    const ctx = gsap.context(() => {
      const st = ScrollTrigger.create(
        allowPin
          ? {
              trigger: root,
              start: 'top top+=76',
              end: () => `+=${Math.round(Math.max(520, window.innerHeight * 1.1))}`,
              pin: true,
              pinType: 'fixed',
              pinSpacing: true,
              scrub: true,
              anticipatePin: 1,
              invalidateOnRefresh: true,
              onUpdate: handleTriggerUpdate,
            }
          : {
              trigger: root,
              start: 'top 80%',
              end: 'bottom 20%',
              pin: false,
              scrub: true,
              invalidateOnRefresh: true,
              onUpdate: handleTriggerUpdate,
            }
      );
      scrollTriggerRef.current = st;
    }, rootRef);

    return () => {
      scrollTriggerRef.current = null;
      ctx.revert();
    };
  }, [allowPin, drawFrame, frameCount, isReducedMotion]);

  const activeChapterIndex = useMemo(() => {
    if (chapters.length === 0) return -1;
    let active = 0;
    for (let i = 0; i < chapters.length; i++) {
      if (progress >= chapters[i].at - 0.04) {
        active = i;
      }
    }
    return active;
  }, [chapters, progress]);

  const handleChapterSelect = (chapter: ScrollVideoChapter) => {
    const targetFrame = Math.max(
      1,
      Math.min(frameCount, 1 + Math.round(chapter.at * (frameCount - 1)))
    );
    const st = scrollTriggerRef.current;
    if (st && !isReducedMotion) {
      const clampedAt = Math.max(0, Math.min(1, chapter.at));
      const targetScroll = st.start + (st.end - st.start) * clampedAt;
      scrollTo(targetScroll, { duration: 0.6 });
    } else {
      currentFrameRef.current = targetFrame;
      setActiveFrame(targetFrame);
      setProgress(chapter.at);
      drawFrame(targetFrame);
    }
  };

  return (
    <div
      ref={rootRef}
      data-sequence-title={title}
      data-frame-index={activeFrame}
      data-total-frames={frameCount}
      data-progress={progress.toFixed(3)}
      data-frames-loaded={loadedCount}
      data-pinned={allowPin && !isReducedMotion ? 'true' : 'false'}
      className={`relative w-full rounded-3xl border border-white/10 bg-[#0D0E12] p-3 sm:p-6 shadow-2xl ${className}`}
    >
      {/* Top telemetry bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5 sm:mb-4 sm:gap-3 sm:pb-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald" />
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-silver-muted">
            {title}
          </span>
        </div>
        <div className="flex items-center gap-4 font-mono text-xs text-silver-muted tabular-nums">
          <span>
            FRAME {String(activeFrame).padStart(2, '0')}/{String(frameCount).padStart(2, '0')}
          </span>
          <span className="hidden sm:inline text-teal">
            {Math.round(progress * 100)}% SCRUB
          </span>
        </div>
      </div>

      {/* Canvas stage */}
      <div
        ref={stageRef}
        className="relative mx-auto aspect-video max-h-[56vh] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0D0E12]"
      >
        <img
          src={posterUrl}
          alt={title}
          className={`h-full w-full object-contain transition-opacity duration-300 ${
            canvasReady ? 'opacity-0' : 'opacity-100'
          }`}
        />
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={title}
          className="absolute inset-0 h-full w-full"
        />

        {/* Scrub progress hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-white/10"
        >
          <div
            className="h-full bg-gradient-to-r from-emerald via-teal to-copper transition-[width] duration-75"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      </div>

      {/* Synchronized chapters */}
      {chapters.length > 0 && (
        <div className="mt-3 grid grid-cols-1 gap-2 sm:mt-4 sm:gap-3 md:grid-cols-3">
          {chapters.map((chapter, idx) => {
            const isActive = idx === activeChapterIndex;
            return (
              <button
                key={chapter.label}
                type="button"
                onClick={() => handleChapterSelect(chapter)}
                className={`group rounded-2xl border px-3 py-2.5 text-left transition-all sm:px-4 sm:py-3 ${
                  isActive
                    ? 'border-teal/60 bg-[#1C1F28] text-bone shadow-lg'
                    : 'border-white/10 bg-[#15171E]/80 text-silver-muted hover:border-white/25 hover:text-bone'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[11px] uppercase tracking-[0.18em] ${
                      isActive ? 'text-teal' : 'text-silver-muted'
                    }`}
                  >
                    {chapter.label}
                  </span>
                  <span className="font-mono text-[10px] text-silver-muted tabular-nums">
                    {Math.round(chapter.at * 100)}%
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-bone/90 sm:text-sm">
                  {chapter.detail}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
