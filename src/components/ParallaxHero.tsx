import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight } from 'lucide-react';

export function ParallaxHero() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const bgRef = useRef<HTMLImageElement | null>(null);
  const textRef = useRef<HTMLImageElement | null>(null);
  const carRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const y = Math.max(0, -rect.top);

      if (bgRef.current) {
        bgRef.current.style.transform = `translate3d(0, ${y * 0.22}px, 0) scale(1.08)`;
      }
      if (textRef.current) {
        textRef.current.style.transform = `translate3d(0, ${y * 0.52}px, 0)`;
      }
      if (carRef.current) {
        carRef.current.style.transform = `translate3d(0, ${y * 0.08}px, 0)`;
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    update();

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section id="home" ref={sectionRef} className="bg-white border-b border-[#E5E5E5]">
      {/* 3-Layer Osmo-Style Parallax Stage */}
      <div className="relative w-full aspect-[16/9] max-h-[78vh] overflow-hidden bg-[#111111]">
        {/* Layer 1: City & Road Background (scaled slightly from top-left to crop corner watermark) */}
        <img
          ref={bgRef}
          src="/images/hero-bg.jpg"
          alt="Hyderabad urban corridor background"
          className="absolute inset-0 w-full h-full object-cover origin-top-left will-change-transform"
          style={{ transform: 'scale(1.08)' }}
        />

        {/* Layer 2: VAARU FLEET Text (glides behind the EV van; bottom-right corner clipped) */}
        <img
          ref={textRef}
          src="/images/hero-text.png"
          alt="VAARU FLEET"
          className="absolute inset-0 w-full h-full object-cover mix-blend-screen pointer-events-none z-10 will-change-transform"
          style={{ clipPath: 'inset(0 8% 14% 0)' }}
        />

        {/* Layer 3: Foreground Electric Van */}
        <img
          ref={carRef}
          src="/images/hero-car.png"
          alt="Vaaru Fleet electric van"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none z-20 will-change-transform"
        />

        {/* Smooth bottom transition into white SaaS page */}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent pointer-events-none z-30" />
      </div>

      {/* Crisp B&W Minimalist SaaS Hero Copy Below Visual */}
      <div className="max-w-6xl mx-auto px-6 py-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#E5E5E5] bg-[#F5F5F5] text-xs font-medium text-[#737373]">
            <span className="h-2 w-2 rounded-full bg-emerald-600" />
            Synthetic data · Hyderabad EV Dispatch Prototype
          </div>

          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.1] text-[#111111]">
            Smarter Fleet Decisions. Longer EV Journeys.
          </h1>

          <p className="text-base sm:text-lg text-[#737373] leading-relaxed">
            An intelligent EV fleet management platform that predicts real-world battery
            consumption, optimizes routes, schedules charging stops and assigns the right
            vehicle to every job.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#111111] text-white text-sm font-medium hover:bg-neutral-800 transition"
          >
            Get Started <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="#features"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#E5E5E5] bg-white text-[#111111] text-sm font-medium hover:bg-[#F5F5F5] transition"
          >
            Explore Platform <ArrowDown className="h-4 w-4" />
          </a>
        </div>
      </div>
    </section>
  );
}
