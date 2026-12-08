import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { useSmoothScroll } from '../motion';

const LAYERS = [
  { label: 'FABRIC UPPER', yPct: '18%' },
  { label: 'EVA CORE', yPct: '36%' },
  { label: 'ARCH + HEEL SUPPORT', yPct: '56%' },
  { label: 'GRIP BASE', yPct: '74%' },
];

export function HeroStage() {
  const { isReducedMotion } = useSmoothScroll();

  const sectionRef = useRef<HTMLElement>(null);
  const insoleRef = useRef<HTMLImageElement>(null);
  const labelsRef = useRef<HTMLDivElement[]>([]);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isReducedMotion) return;

    // Hide elements before animating them (safe — only runs when JS/GSAP is active)
    if (insoleRef.current) gsap.set(insoleRef.current, { opacity: 0, y: 60 });
    labelsRef.current.forEach((el) => { if (el) gsap.set(el, { opacity: 0, x: 24 }); });
    if (headlineRef.current) gsap.set(headlineRef.current.querySelectorAll('.word'), { opacity: 0, y: 30 });
    if (subRef.current) gsap.set(subRef.current, { opacity: 0, y: 16 });
    if (ctaRef.current) gsap.set(ctaRef.current, { opacity: 0, y: 16 });

    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });

    // 2. Insole slides up
    if (insoleRef.current) {
      tl.to(
        insoleRef.current,
        { y: 0, opacity: 1, duration: 1.2 },
      );
    }

    // 3. Layer labels stagger in
    labelsRef.current.forEach((el, i) => {
      if (!el) return;
      tl.to(el, { x: 0, opacity: 1, duration: 0.5 }, `-=${i === 0 ? 0.4 : 0.2}`);
    });

    // 4. Headline words stagger up
    if (headlineRef.current) {
      const words = headlineRef.current.querySelectorAll('.word');
      tl.to(words, { y: 0, opacity: 1, duration: 0.6, stagger: 0.08 }, '-=0.6');
    }

    // 5. Sub + CTA fade in
    tl.to([subRef.current, ctaRef.current], { y: 0, opacity: 1, duration: 0.5, stagger: 0.1 }, '-=0.3');

    // 6. Ambient glow pulse
    if (glowRef.current) {
      gsap.to(glowRef.current, {
        opacity: 0.7,
        scale: 1.08,
        duration: 2.5,
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut',
      });
    }

    return () => { tl.kill(); };
  }, [isReducedMotion]);

  const headline = 'COMFORT, BUILT FOR YOUR EVERYDAY.';
  const words = headline.split(' ');

  return (
    <section
      ref={sectionRef}
      className="relative min-h-screen overflow-hidden bg-[#09090f] cinema-grain ambient-glow-hero editorial-grid-bg"
      aria-label="InsoleAce hero — handmade insoles from Meerut"
    >
      {/* Mountain terrain background */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-72 opacity-30"
        aria-hidden="true"
      >
        <div
          className="mountain-clip h-full w-full"
          style={{
            background: 'linear-gradient(to top, #1a1f10 0%, #0d1206 60%, transparent 100%)',
          }}
        />
      </div>

      {/* Animated glowing trail SVG */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full trail-glow"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path
          d="M 0 750 Q 150 600 220 480 Q 320 320 400 350 Q 500 380 560 260 Q 640 120 760 180 Q 880 240 960 140 Q 1060 60 1200 100"
          fill="none"
          stroke="#f5a623"
          strokeWidth="2.5"
          opacity="0.65"
          strokeLinecap="round"
        />
        {/* Glow dots along path */}
        {[0.15, 0.4, 0.65, 0.88].map((pos, i) => (
          <circle
            key={i}
            r="5"
            fill="#c8f231"
            opacity="0.9"
            style={{
              offsetPath: "path('M 0 750 Q 150 600 220 480 Q 320 320 400 350 Q 500 380 560 260 Q 640 120 760 180 Q 880 240 960 140 Q 1060 60 1200 100')",
              offsetDistance: `${pos * 100}%`,
            } as React.CSSProperties}
          >
            <animate
              attributeName="opacity"
              values="0.9;0.3;0.9"
              dur={`${1.5 + i * 0.4}s`}
              repeatCount="indefinite"
            />
          </circle>
        ))}
      </svg>

      {/* Ambient glow orb */}
      <div
        ref={glowRef}
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[40rem] w-[40rem] rounded-full opacity-40"
        aria-hidden="true"
        style={{
          background: 'radial-gradient(circle, rgba(200,242,49,0.12) 0%, rgba(245,166,35,0.06) 40%, transparent 70%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-28 sm:px-6 lg:px-8 lg:pb-24 lg:pt-32">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">

          {/* Copy side */}
          <div className="lg:col-span-5">
            <p className="mb-5 font-mono text-xs uppercase tracking-[0.22em] text-[#c8f231]">
              Handmade support from Meerut.
            </p>

            <h1
              ref={headlineRef}
              className="font-sans text-[2.6rem] font-black uppercase leading-[1.0] tracking-tight text-white sm:text-6xl lg:text-7xl"
            >
              {words.map((word, i) => (
                <span key={i} className="word mr-[0.22em] inline-block last:mr-0">
                  {word}
                </span>
              ))}
            </h1>

            <p
              ref={subRef}
              className="mt-6 max-w-md text-sm leading-relaxed text-gray-400 sm:text-base"
            >
              Properly designed handmade insoles that redistribute pressure, provide structural support and improve foot alignment — in EVA or MCR, shipped across India.
            </p>

            <div ref={ctaRef} className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/products/"
                className="btn-accent text-sm uppercase tracking-[0.08em]"
              >
                Explore the Insoles →
              </Link>
              <Link
                to="/products/"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold uppercase tracking-[0.06em] text-white transition hover:border-white/40 hover:bg-white/10"
              >
                Enter the Shop
              </Link>
            </div>

            {/* Slide counter */}
            <div className="mt-14 font-mono text-xs tracking-[0.2em] text-white/30">
              01 / 04
            </div>
          </div>

          {/* Product stage */}
          <div className="flex items-center justify-center gap-4 lg:col-span-7 lg:gap-6">
            {/* Insole image with MCR badge */}
            <div className="relative shrink-0">
              <img
                ref={insoleRef}
                src="/assets/hero/insoleace-hero.png"
                alt="InsoleAce handcrafted orthotic insole showing layered construction"
                className="w-56 max-w-full drop-shadow-[0_0_40px_rgba(200,242,49,0.15)] sm:w-72 lg:w-80"
              />
              {/* MCR badge */}
              <div className="absolute -bottom-3 right-2 rounded-full border border-white/20 bg-[#1a1b22]/90 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-white backdrop-blur-sm">
                MCR
              </div>
            </div>

            {/* Layer labels column */}
            <div className="flex flex-col gap-4">
              {LAYERS.map((layer, i) => (
                <div
                  key={i}
                  ref={(el) => { if (el) labelsRef.current[i] = el; }}
                  className="flex items-center gap-2"
                >
                  <div className="h-px w-6 shrink-0 bg-[#c8f231]/60" />
                  <span className="rounded-sm border border-white/10 bg-[#1a1b22]/80 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/90 backdrop-blur-sm sm:text-[11px]">
                    {layer.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
