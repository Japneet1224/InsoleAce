import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSmoothScroll } from '../motion';

gsap.registerPlugin(ScrollTrigger);

export function MakersStory() {
  const { isReducedMotion } = useSmoothScroll();
  const sectionRef = useRef<HTMLElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isReducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        leftRef.current,
        { x: -30, opacity: 0 },
        {
          x: 0, opacity: 1, duration: 0.8, ease: 'power2.out',
          scrollTrigger: { trigger: leftRef.current, start: 'top 80%', toggleActions: 'play none none reverse' },
        }
      );
      gsap.fromTo(
        rightRef.current,
        { x: 30, opacity: 0 },
        {
          x: 0, opacity: 1, duration: 0.8, ease: 'power2.out',
          scrollTrigger: { trigger: rightRef.current, start: 'top 80%', toggleActions: 'play none none reverse' },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [isReducedMotion]);

  return (
    <section
      ref={sectionRef}
      id="makers"
      className="relative overflow-hidden border-b border-white/10 bg-[#0d0e12]"
      aria-label="Handmade in Meerut — makers story"
    >
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">

          {/* Left — copy */}
          <div ref={leftRef}>
            <div className="border-l-4 border-[#c8f231] pl-6">
              <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#c8f231]">
                Origin
              </span>
              <h2 className="mt-3 font-sans text-4xl font-black uppercase leading-tight tracking-tight text-white sm:text-5xl">
                Handmade<br />in Meerut
              </h2>
            </div>
            <p className="mt-8 text-base leading-relaxed text-gray-400">
              Carefully crafted by skilled hands in Meerut, with attention to materials, support and lasting comfort for everyday use.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-gray-500">
              InsoleAce is an owner-run insole shop, not a reseller. Every pair is cut, layered and finished by hand at our unit in Meerut, then shipped direct to your door. When you buy from us, you are buying from the people who actually made them.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="tel:+918923993526"
                className="btn-accent text-sm uppercase tracking-[0.08em]"
              >
                Call the Maker
              </a>
              <a
                href="https://wa.me/918923993526"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:border-white/40 hover:bg-white/10"
              >
                WhatsApp Us
              </a>
            </div>
          </div>

          {/* Right — craft image */}
          <div ref={rightRef} className="relative">
            <div className="absolute inset-0 rounded-3xl opacity-20" style={{ background: 'radial-gradient(circle at 50% 50%, rgba(200,242,49,0.15) 0%, transparent 70%)' }} aria-hidden="true" />
            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#1a1b22]">
              <img
                src="/assets/live/about/commitment-2-image.jpg"
                alt="Skilled artisan crafting InsoleAce orthotic insoles by hand in Meerut workshop"
                className="aspect-[4/3] w-full object-cover"
                onError={(e) => {
                  // Fallback gradient if image not found
                  const target = e.currentTarget;
                  target.style.display = 'none';
                  const parent = target.parentElement;
                  if (parent) {
                    const div = document.createElement('div');
                    div.className = 'aspect-[4/3] w-full';
                    div.style.background = 'linear-gradient(135deg, #1a1b22 0%, #0d0e12 50%, #1a2010 100%)';
                    parent.appendChild(div);
                  }
                }}
              />
              <div className="absolute bottom-4 left-4 right-4">
                <div className="rounded-2xl border border-white/10 bg-[#09090f]/80 px-4 py-3 backdrop-blur-sm">
                  <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#c8f231]">
                    Meerut, Uttar Pradesh, India
                  </span>
                  <p className="mt-0.5 text-xs text-gray-400">Cut • Layered • Finished by Hand</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
