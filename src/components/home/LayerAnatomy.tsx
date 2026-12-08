import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Leaf, Layers } from 'lucide-react';
import { useSmoothScroll } from '../motion';

gsap.registerPlugin(ScrollTrigger);

const LAYERS = [
  { label: 'FABRIC UPPER', desc: 'Soft breathable top layer for direct skin comfort' },
  { label: 'EVA CORE', desc: 'High-density foam absorbs shock and maintains structure' },
  { label: 'ARCH + HEEL SUPPORT', desc: 'Contoured shell holds the arch and cradles the heel' },
  { label: 'GRIP BASE', desc: 'Anti-slip textured base stays stable in the shoe' },
];

export function LayerAnatomy() {
  const { isReducedMotion } = useSmoothScroll();
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const insoleRef = useRef<HTMLImageElement>(null);
  const labelsRef = useRef<HTMLDivElement[]>([]);
  const cardsRef = useRef<HTMLDivElement[]>([]);

  useEffect(() => {
    if (isReducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      // Heading reveal
      gsap.fromTo(
        headingRef.current,
        { y: 30, opacity: 0 },
        {
          y: 0, opacity: 1, duration: 0.7, ease: 'power2.out',
          scrollTrigger: { trigger: headingRef.current, start: 'top 85%' },
        }
      );

      // Insole image
      gsap.fromTo(
        insoleRef.current,
        { y: 40, opacity: 0, scale: 0.95 },
        {
          y: 0, opacity: 1, scale: 1, duration: 0.9, ease: 'power2.out',
          scrollTrigger: { trigger: insoleRef.current, start: 'top 80%' },
        }
      );

      // Layer callouts stagger
      gsap.fromTo(
        labelsRef.current.filter(Boolean),
        { x: 20, opacity: 0 },
        {
          x: 0, opacity: 1, duration: 0.5, stagger: 0.12, ease: 'power2.out',
          scrollTrigger: {
            trigger: labelsRef.current[0],
            start: 'top 80%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      // Material cards stagger
      gsap.fromTo(
        cardsRef.current.filter(Boolean),
        { y: 32, opacity: 0 },
        {
          y: 0, opacity: 1, duration: 0.6, stagger: 0.15, ease: 'power2.out',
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
      id="how-it-works"
      className="relative overflow-hidden border-b border-white/10 bg-[#0d0e12] editorial-grid-bg"
      aria-label="How insole support layers come together"
    >
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">

        {/* Heading */}
        <div ref={headingRef} className="mb-14 text-center">
          <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#c8f231]">
            Construction
          </span>
          <h2 className="mt-3 font-sans text-4xl font-black uppercase tracking-tight text-white sm:text-5xl">
            How Support Comes Together
          </h2>
          <div className="mx-auto mt-3 h-0.5 w-16 bg-[#c8f231]" aria-hidden="true" />
        </div>

        {/* Anatomy layout */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">

          {/* Insole image */}
          <div className="flex justify-center lg:col-span-6">
            <div className="relative">
              <div className="absolute inset-0 rounded-full blur-3xl opacity-20" style={{ background: 'radial-gradient(circle, #c8f231 0%, transparent 70%)' }} aria-hidden="true" />
              <img
                ref={insoleRef}
                src="/assets/hero/insoleace-hero.png"
                alt="Exploded view of InsoleAce insole showing all support layers"
                className="relative z-10 w-80 max-w-full drop-shadow-[0_0_60px_rgba(200,242,49,0.1)] lg:w-96"
              />
            </div>
          </div>

          {/* Layer callouts */}
          <div className="flex flex-col gap-4 lg:col-span-6">
            {LAYERS.map((layer, i) => (
              <div
                key={i}
                ref={(el) => { if (el) labelsRef.current[i] = el; }}
                className="group flex cursor-default items-start gap-4 rounded-2xl border border-white/8 bg-[#1a1b22]/60 p-4 backdrop-blur-sm transition-all duration-300 hover:translate-x-1 hover:border-[#c8f231]/35 hover:bg-[#1f2130] hover:shadow-[0_0_24px_rgba(200,242,49,0.07)]"
              >
                {/* Animated dot ring */}
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#c8f231]/40 bg-[#c8f231]/10 transition-all duration-300 group-hover:border-[#c8f231]/80 group-hover:bg-[#c8f231]/20 group-hover:scale-110">
                  <div className="h-2 w-2 rounded-full bg-[#c8f231] transition-all duration-300 group-hover:scale-125 group-hover:shadow-[0_0_6px_#c8f231]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#c8f231] transition-colors duration-300 group-hover:text-white">
                      {layer.label}
                    </span>
                    {/* Arrow that slides in on hover */}
                    <span className="font-mono text-[10px] text-[#c8f231] opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 -translate-x-2">
                      ↗
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-gray-400 transition-colors duration-300 group-hover:text-gray-300">
                    {layer.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* EVA vs MCR material cards */}
        <div className="mt-20 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {/* EVA Card */}
          <div
            ref={(el) => { if (el) cardsRef.current[0] = el; }}
            className="group relative overflow-hidden rounded-3xl border border-white/10 bg-[#1a1b22] p-6 transition-all duration-500 hover:-translate-y-1 hover:border-[#c8f231]/30 hover:shadow-[0_8px_40px_rgba(200,242,49,0.12),0_0_0_1px_rgba(200,242,49,0.08)]"
          >
            {/* Top-edge glow sweep */}
            <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={{ background: 'radial-gradient(ellipse 80% 40% at 50% 0%, rgba(200,242,49,0.10) 0%, transparent 70%)' }} aria-hidden="true" />
            {/* Bottom shimmer line */}
            <div className="pointer-events-none absolute bottom-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-[#c8f231]/40 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" aria-hidden="true" />
            <div className="relative z-10">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#c8f231]">EVA</span>
                  <p className="mt-0.5 font-sans text-sm font-semibold uppercase tracking-[0.1em] text-white/60 transition-colors duration-300 group-hover:text-white/80">Light + Active</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#c8f231]/30 bg-[#c8f231]/10 text-[#c8f231] transition-all duration-300 group-hover:border-[#c8f231]/60 group-hover:bg-[#c8f231]/20 group-hover:scale-110">
                  <Leaf className="h-5 w-5" />
                </div>
              </div>
              <div className="aspect-[16/9] overflow-hidden rounded-2xl border border-white/10 bg-[#0d0e12] transition-all duration-500 group-hover:border-[#c8f231]/15">
                <img
                  src="/assets/hero/eva-photo.webp"
                  alt="EVA InsoleAce insole — white fabric upper with black base"
                  className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <p className="mt-4 text-sm leading-relaxed text-gray-400 transition-colors duration-300 group-hover:text-gray-300">
                Lightweight comfort for everyday movement. High shock absorption, waterproof surface, easy to trim.
              </p>
              <Link
                to="/product/eva-upper-corrective-orthotic-insoles/"
                className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.16em] text-[#c8f231] transition-all duration-200 hover:gap-2.5 hover:underline"
              >
                Shop EVA →
              </Link>
            </div>
          </div>

          {/* MCR Card */}
          <div
            ref={(el) => { if (el) cardsRef.current[1] = el; }}
            className="group relative overflow-hidden rounded-3xl border border-white/10 bg-[#1a1b22] p-6 transition-all duration-500 hover:-translate-y-1 hover:border-[#c8f231]/30 hover:shadow-[0_8px_40px_rgba(200,242,49,0.12),0_0_0_1px_rgba(200,242,49,0.08)]"
          >
            {/* Top-edge glow sweep */}
            <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={{ background: 'radial-gradient(ellipse 80% 40% at 50% 0%, rgba(200,242,49,0.10) 0%, transparent 70%)' }} aria-hidden="true" />
            {/* Bottom shimmer line */}
            <div className="pointer-events-none absolute bottom-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-[#c8f231]/40 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" aria-hidden="true" />
            <div className="relative z-10">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#c8f231]">MCR</span>
                  <p className="mt-0.5 font-sans text-sm font-semibold uppercase tracking-[0.1em] text-white/60 transition-colors duration-300 group-hover:text-white/80">Soft + Cushioned</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#c8f231]/30 bg-[#c8f231]/10 text-[#c8f231] transition-all duration-300 group-hover:border-[#c8f231]/60 group-hover:bg-[#c8f231]/20 group-hover:scale-110">
                  <Layers className="h-5 w-5" />
                </div>
              </div>
              <div className="aspect-[16/9] overflow-hidden rounded-2xl border border-white/10 bg-[#0d0e12] transition-all duration-500 group-hover:border-[#c8f231]/15">
                <img
                  src="/assets/hero/mcr-photo.png"
                  alt="MCR InsoleAce insole — dark charcoal cushioned footbed"
                  className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <p className="mt-4 text-sm leading-relaxed text-gray-400 transition-colors duration-300 group-hover:text-gray-300">
                Cushioned feel with responsive support. Ideal for diabetic, arthritic or sensitive feet.
              </p>
              <Link
                to="/product/mcr-upper-corrective-orthotic-insoles/"
                className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.16em] text-[#c8f231] transition-all duration-200 hover:gap-2.5 hover:underline"
              >
                Shop MCR →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
