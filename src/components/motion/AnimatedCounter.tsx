import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSmoothScroll } from './SmoothScrollProvider';

gsap.registerPlugin(ScrollTrigger);

export interface AnimatedCounterProps {
  toValue: number;
  fromValue?: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
  decimals?: number;
  label?: string;
  className?: string;
  valueClassName?: string;
  labelClassName?: string;
}

export function AnimatedCounter({
  toValue,
  fromValue = 0,
  suffix = '',
  prefix = '',
  duration = 1.25,
  decimals = 0,
  label,
  className = '',
  valueClassName = '',
  labelClassName = '',
}: AnimatedCounterProps) {
  const { isReducedMotion } = useSmoothScroll();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const hasAnimatedRef = useRef(false);
  const [displayValue, setDisplayValue] = useState<number>(
    isReducedMotion ? toValue : fromValue
  );

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    if (isReducedMotion) {
      hasAnimatedRef.current = true;
      setDisplayValue(toValue);
      return;
    }

    const proxy = { val: fromValue };

    const runAnimation = () => {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;
      gsap.to(proxy, {
        val: toValue,
        duration,
        ease: 'power2.out',
        overwrite: true,
        onUpdate: () => {
          const next =
            decimals > 0
              ? Number(proxy.val.toFixed(decimals))
              : Math.round(proxy.val);
          setDisplayValue(next);
        },
        onComplete: () => {
          setDisplayValue(toValue);
        },
      });
    };

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 95%',
        once: true,
        onEnter: runAnimation,
        onEnterBack: runAnimation,
      });
    }, rootRef);

    // Immediate viewport check so counters visible on load or jumped to never stay at fromValue
    const rect = el.getBoundingClientRect();
    if (
      ScrollTrigger.isInViewport(el, 0.05) ||
      rect.top < window.innerHeight * 0.98
    ) {
      runAnimation();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            runAnimation();
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      ctx.revert();
    };
  }, [decimals, duration, fromValue, isReducedMotion, toValue]);

  const formattedValue =
    decimals > 0 ? displayValue.toFixed(decimals) : String(displayValue);

  return (
    <div
      ref={rootRef}
      data-counter-target={`${prefix}${toValue}${suffix}`}
      className={className}
    >
      <div className={`tabular-nums ${valueClassName}`}>
        {prefix}
        {formattedValue}
        {suffix}
      </div>
      {label && <div className={labelClassName}>{label}</div>}
    </div>
  );
}
