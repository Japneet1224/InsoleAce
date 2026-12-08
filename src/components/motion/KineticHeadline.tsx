import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSmoothScroll } from './SmoothScrollProvider';

gsap.registerPlugin(ScrollTrigger);

export interface KineticHeadlineProps {
  children?: ReactNode;
  lines?: string[];
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'div';
  delay?: number;
  stagger?: number;
  triggerOnScroll?: boolean;
  className?: string;
  lineClassName?: string;
}

export function KineticHeadline({
  children,
  lines,
  as: Tag = 'h2',
  delay = 0,
  stagger = 0.1,
  triggerOnScroll = true,
  className = '',
  lineClassName = '',
}: KineticHeadlineProps) {
  const { isReducedMotion } = useSmoothScroll();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const targets = container.querySelectorAll<HTMLElement>('[data-kinetic-line]');
    if (targets.length === 0) return;

    if (isReducedMotion) {
      hasPlayedRef.current = true;
      gsap.set(targets, { yPercent: 0, opacity: 1, clearProps: 'transform' });
      return;
    }

    const play = () => {
      if (hasPlayedRef.current) return;
      hasPlayedRef.current = true;
      gsap.fromTo(
        targets,
        { yPercent: 85, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.78,
          delay,
          stagger,
          ease: 'power3.out',
          overwrite: true,
          clearProps: 'transform,opacity',
        }
      );
    };

    const ctx = gsap.context(() => {
      if (!triggerOnScroll) {
        play();
        return;
      }

      const rect = container.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        play();
        return;
      }

      gsap.set(targets, { yPercent: 85, opacity: 0 });
      ScrollTrigger.create({
        trigger: container,
        start: 'top 92%',
        once: true,
        onEnter: play,
        onEnterBack: play,
      });
    }, containerRef);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            play();
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.05 }
    );
    if (triggerOnScroll) {
      observer.observe(container);
    }

    return () => {
      observer.disconnect();
      ctx.revert();
    };
  }, [delay, isReducedMotion, stagger, triggerOnScroll]);

  return (
    <div ref={containerRef}>
      <Tag className={className}>
        {lines && lines.length > 0 ? (
          lines.map((line, index) => (
            <span key={`${line}-${index}`} className="block overflow-hidden pb-1">
              <span
                data-kinetic-line
                className={`inline-block will-change-transform ${lineClassName}`}
              >
                {line}
              </span>
            </span>
          ))
        ) : (
          <span className="block overflow-hidden pb-1">
            <span
              data-kinetic-line
              className={`inline-block will-change-transform ${lineClassName}`}
            >
              {children}
            </span>
          </span>
        )}
      </Tag>
    </div>
  );
}
