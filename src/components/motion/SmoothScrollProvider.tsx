import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export interface ScrollTargetOptions {
  offset?: number;
  immediate?: boolean;
  duration?: number;
}

export interface SmoothScrollContextValue {
  scrollTo: (target: number | string | HTMLElement, options?: ScrollTargetOptions) => void;
  isReducedMotion: boolean;
  refreshScrollTriggers: () => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue | null>(null);

function getInitialReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const [isReducedMotion, setIsReducedMotion] = useState<boolean>(getInitialReducedMotion);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => {
      setIsReducedMotion(mediaQuery.matches);
    };
    handleChange();
    mediaQuery.addEventListener('change', handleChange);
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    if (isReducedMotion) {
      lenisRef.current?.destroy();
      lenisRef.current = null;
      ScrollTrigger.refresh();
      return;
    }

    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      autoRaf: false,
      anchors: true,
      respectReducedMotion: true,
      prevent: (node) => node.closest('[data-lenis-prevent]') !== null,
    });

    lenisRef.current = lenis;

    const unsubscribeScroll = lenis.on('scroll', () => {
      ScrollTrigger.update();
    });

    const tick = (timeSeconds: number) => {
      lenis.raf(timeSeconds * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    let cancelled = false;
    const handleSettled = () => {
      if (cancelled) return;
      lenis.resize();
      ScrollTrigger.refresh();
    };

    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      document.fonts.ready.then(handleSettled).catch(() => {});
    }
    window.addEventListener('load', handleSettled, { once: true });

    const refreshTimeout = window.setTimeout(handleSettled, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(refreshTimeout);
      window.removeEventListener('load', handleSettled);
      unsubscribeScroll();
      gsap.ticker.remove(tick);
      lenis.destroy();
      if (lenisRef.current === lenis) {
        lenisRef.current = null;
      }
    };
  }, [isReducedMotion]);

  const scrollTo = useCallback(
    (target: number | string | HTMLElement, options?: ScrollTargetOptions) => {
      const lenis = lenisRef.current;
      if (lenis && !isReducedMotion) {
        lenis.scrollTo(target, {
          offset: options?.offset ?? 0,
          immediate: options?.immediate ?? false,
          ...(options?.duration !== undefined ? { duration: options.duration } : {}),
        });
        return;
      }

      if (typeof target === 'number') {
        window.scrollTo({ top: target + (options?.offset ?? 0), behavior: 'auto' });
        return;
      }

      const element =
        typeof target === 'string'
          ? document.querySelector<HTMLElement>(target)
          : target;
      if (element) {
        const top =
          element.getBoundingClientRect().top +
          window.scrollY +
          (options?.offset ?? 0);
        window.scrollTo({ top, behavior: 'auto' });
      }
    },
    [isReducedMotion]
  );

  const refreshScrollTriggers = useCallback(() => {
    lenisRef.current?.resize();
    ScrollTrigger.refresh();
  }, []);

  const value = useMemo<SmoothScrollContextValue>(
    () => ({
      scrollTo,
      isReducedMotion,
      refreshScrollTriggers,
    }),
    [scrollTo, isReducedMotion, refreshScrollTriggers]
  );

  return (
    <SmoothScrollContext.Provider value={value}>
      {children}
    </SmoothScrollContext.Provider>
  );
}

export function useSmoothScroll(): SmoothScrollContextValue {
  const context = useContext(SmoothScrollContext);
  if (!context) {
    throw new Error('useSmoothScroll must be used within a SmoothScrollProvider');
  }
  return context;
}
