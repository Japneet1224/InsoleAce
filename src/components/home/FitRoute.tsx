import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ActivitySquare, Monitor, PersonStanding } from 'lucide-react';
import { useSmoothScroll } from '../motion';

gsap.registerPlugin(ScrollTrigger);

const ROUTES = [
  {
    id: 'everyday',
    label: 'EVERYDAY',
    sub: 'All-day comfort and support.',
    icon: PersonStanding,
    href: '/product/eva-upper-corrective-orthotic-insoles/',
  },
  {
    id: 'long-hours',
    label: 'LONG HOURS',
    sub: 'Lasting ease for extended wear.',
    icon: Monitor,
    href: '/product/mcr-upper-corrective-orthotic-insoles/',
  },
  {
    id: 'active-days',
    label: 'ACTIVE DAYS',
    sub: 'Stay ready for more movement.',
    icon: ActivitySquare,
    href: '/product/eva-upper-corrective-orthotic-insoles/',
  },
];

export function FitRoute() {
  const { isReducedMotion } = useSmoothScroll();
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLAnchorElement[]>([]);

  useEffect(() => {
    if (isReducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        headingRef.current,
        { y: 24, opacity: 0 },
        {
          y: 0, opacity: 1, duration: 0.7, ease: 'power2.out',
          scrollTrigger: { trigger: headingRef.current, start: 'top 85%' },
        }
      );

      gsap.fromTo(
        cardsRef.current.filter(Boolean),
        { y: 40, opacity: 0 },
        {
          y: 0, opacity: 1, duration: 0.65, stagger: 0.15, ease: 'power2.out',
          scrollTrigger: {
            trigger: cardsRef.current[0],
            start: 'top 85%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [isReducedMotion]);

  return (
    <section
      ref={sectionRef}
      id="fit-route"
      className="relative overflow-hidden border-b border-white/10 bg-[#09090f] editorial-grid-bg"
      aria-label="Find your next step — choose your insole use case"
    >
      {/* Background mountain silhouette */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 opacity-20" aria-hidden="true">
        <div className="mountain-clip h-full w-full" style={{ background: 'linear-gradient(to top, #1a1f10 0%, transparent 100%)' }} />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">

        {/* Heading */}
        <div ref={headingRef} className="mb-16 text-center">
          <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#c8f231]">
            Your Fit
          </span>
          <h2 className="mt-3 font-sans text-4xl font-black uppercase tracking-tight text-white sm:text-5xl">
            Find Your Next Step
          </h2>
          <div className="mx-auto mt-3 h-0.5 w-16 bg-[#c8f231]" aria-hidden="true" />
        </div>

        {/* Progress path SVG */}
        <div className="relative mb-10 hidden sm:block" aria-hidden="true">
          <svg viewBox="0 0 900 32" className="mx-auto w-full max-w-2xl" fill="none">
            <line x1="150" y1="16" x2="750" y2="16" stroke="#c8f231" strokeWidth="1" strokeDasharray="4 4" opacity="0.3" />
            {[150, 450, 750].map((cx, i) => (
              <circle key={i} cx={cx} cy="16" r="6" fill="#c8f231" opacity="0.7" />
            ))}
          </svg>
        </div>

        {/* Route cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {ROUTES.map((route, i) => {
            const Icon = route.icon;
            return (
              <Link
                key={route.id}
                to={route.href}
                ref={(el) => { if (el) cardsRef.current[i] = el; }}
                className="group flex flex-col items-center rounded-3xl border border-white/10 bg-[#1a1b22] p-8 text-center transition-all duration-300 hover:border-[#c8f231]/40 hover:shadow-[0_0_30px_rgba(200,242,49,0.1)] focus-visible:outline-2 focus-visible:outline-[#c8f231]"
                aria-label={`${route.label}: ${route.sub}`}
              >
                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-[#0d0e12] text-white/70 transition-colors duration-300 group-hover:border-[#c8f231]/40 group-hover:text-[#c8f231]">
                  <Icon className="h-7 w-7" />
                </div>
                <h3 className="font-sans text-xl font-black uppercase tracking-[0.1em] text-white">
                  {route.label}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-400">{route.sub}</p>
                <span className="mt-5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#c8f231] opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  Explore →
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
