import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSmoothScroll } from '../motion';

gsap.registerPlugin(ScrollTrigger);

export function CtaBanner() {
  const { isReducedMotion } = useSmoothScroll();
  const sectionRef = useRef<HTMLElement>(null);
  const mountainRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isReducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      // Content reveal
      gsap.fromTo(
        contentRef.current,
        { y: 30, opacity: 0 },
        {
          y: 0, opacity: 1, duration: 0.8, ease: 'power2.out',
          scrollTrigger: { trigger: contentRef.current, start: 'top 80%' },
        }
      );

      // Parallax mountain on scroll
      gsap.to(mountainRef.current, {
        y: -40,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [isReducedMotion]);

  return (
    <section
      ref={sectionRef}
      className="relative min-h-[60vh] overflow-hidden bg-[#09090f]"
      aria-label="Call to action — enter the shop"
    >
      {/* Mountain silhouette background */}
      <div
        ref={mountainRef}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-80 opacity-40"
        aria-hidden="true"
      >
        <div
          className="mountain-clip h-full w-full"
          style={{ background: 'linear-gradient(to top, #1a2010 0%, #0f1a08 50%, transparent 100%)' }}
        />
      </div>

      {/* Atmospheric glow */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{ background: 'radial-gradient(ellipse 60% 40% at 50% 60%, rgba(200,242,49,0.07) 0%, transparent 70%)' }}
      />

      {/* Horizon sun glow */}
      <div
        className="pointer-events-none absolute bottom-20 left-1/2 h-32 w-96 -translate-x-1/2 blur-3xl opacity-30"
        aria-hidden="true"
        style={{ background: 'radial-gradient(circle, rgba(245,166,35,0.6) 0%, rgba(200,242,49,0.2) 50%, transparent 70%)' }}
      />

      <div ref={contentRef} className="relative z-10 flex min-h-[60vh] flex-col items-center justify-center px-4 py-24 text-center sm:px-6 lg:px-8">
        <span className="font-mono text-xs uppercase tracking-[0.3em] text-[#c8f231]">
          Pan-India Delivery • Handmade in Meerut
        </span>
        <h2 className="mt-4 max-w-3xl font-sans text-5xl font-black uppercase leading-[1.0] tracking-tight text-white sm:text-6xl lg:text-7xl">
          Ready for Your<br />Next Step?
        </h2>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-gray-400">
          Join thousands of customers who found relief with InsoleAce handmade EVA and MCR orthotic insoles. Order online, delivered across India.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            to="/products/"
            className="btn-accent px-8 py-4 text-base uppercase tracking-[0.1em]"
          >
            Enter the Shop →
          </Link>
          <a
            href="https://wa.me/918923993526"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-8 py-4 text-base font-semibold text-white transition hover:border-white/40 hover:bg-white/10"
          >
            Ask the Maker
          </a>
        </div>
      </div>
    </section>
  );
}
