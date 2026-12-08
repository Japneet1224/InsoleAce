import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSmoothScroll } from './SmoothScrollProvider';

gsap.registerPlugin(ScrollTrigger);

export interface RevealSectionProps {
  children: ReactNode;
  as?: 'section' | 'div' | 'article';
  id?: string;
  delay?: number;
  y?: number;
  className?: string;
}

export function RevealSection({
  children,
  as: Tag = 'section',
  id,
  delay = 0,
  y = 28,
  className = '',
}: RevealSectionProps) {
  const { isReducedMotion } = useSmoothScroll();
  const elRef = useRef<HTMLDivElement | null>(null);
  const revealedRef = useRef(false);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;

    if (isReducedMotion) {
      revealedRef.current = true;
      gsap.set(el, { opacity: 1, y: 0, clearProps: 'transform,opacity' });
      return;
    }

    const reveal = () => {
      if (revealedRef.current) return;
      revealedRef.current = true;
      gsap.to(el, {
        opacity: 1,
        y: 0,
        duration: 0.72,
        delay,
        ease: 'power3.out',
        overwrite: true,
        clearProps: 'transform,opacity',
      });
    };

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      revealedRef.current = true;
      gsap.set(el, { opacity: 1, y: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.set(el, { opacity: 0, y });
      ScrollTrigger.create({
        trigger: el,
        start: 'top 92%',
        once: true,
        onEnter: reveal,
        onEnterBack: reveal,
      });
    }, elRef);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            reveal();
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.04 }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      ctx.revert();
    };
  }, [delay, isReducedMotion, y]);

  return (
    <Tag ref={elRef as never} id={id} className={className}>
      {children}
    </Tag>
  );
}
