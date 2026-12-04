import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion as Motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Compass } from 'lucide-react';
import { uniqueFeatures } from './aboutData.js';
import { CornerFiligree, TempleDivider } from '../home/OrnamentDivider.jsx';
import { AncientSunDisc } from './JungleCanopyVectors.jsx';

gsap.registerPlugin(ScrollTrigger);

function RelicCard({ feature, idx, isMobileCard = false }) {
  const cardRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const Icon = feature.icon;

  const onMove = (e) => {
    if (prefersReducedMotion || !cardRef.current || window.innerWidth < 1024) return;
    const rect = cardRef.current.getBoundingClientRect();
    const rx = (0.5 - (e.clientY - rect.top) / rect.height) * 7;
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 7;
    cardRef.current.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    cardRef.current.style.setProperty('--my', `${e.clientY - rect.top}px`);
    cardRef.current.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
  };

  const onLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)';
  };

  return (
    <article
      className={
        isMobileCard
          ? 'snap-center shrink-0 w-[84vw] sm:w-[60vw] md:w-[46vw]'
          : `shrink-0 w-[340px] xl:w-[390px] ${idx % 2 === 1 ? 'lg:translate-y-4' : ''}`
      }
    >
      <div
        ref={cardRef}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="group relative h-full min-h-[290px] rounded-xl bg-white border border-white/60 shadow-[0_18px_45px_rgba(10,16,32,0.22)] p-7 sm:p-8 flex flex-col justify-between overflow-hidden transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          style={{
            background:
              'radial-gradient(300px circle at var(--mx, 50%) var(--my, 50%), rgba(200, 140, 50, 0.14), transparent 65%)',
          }}
        />

        <CornerFiligree className="absolute top-2.5 left-2.5 opacity-65 group-hover:opacity-100 transition-opacity" />
        <CornerFiligree className="absolute bottom-2.5 right-2.5 rotate-180 opacity-65 group-hover:opacity-100 transition-opacity" />

        <div className="relative z-10">
          <div className="flex items-center justify-between gap-3 mb-6">
            <div className="w-12 h-12 rounded-md bg-[#223668] flex items-center justify-center text-[#dec8a0] group-hover:scale-105 transition-transform shadow-sm">
              <Icon size={22} />
            </div>
            <span className="lc-font-heading text-[10px] tracking-[0.18em] text-[#c88c32] font-bold uppercase">
              {feature.rune}
            </span>
          </div>

          <h3 className="lc-font-display text-xl sm:text-2xl font-extrabold text-[#223668] group-hover:text-[#c88c32] transition-colors mb-3 leading-snug">
            {feature.title}
          </h3>
          <p className="text-sm text-[#6e6e6e] leading-relaxed">{feature.desc}</p>
        </div>

        <div
          aria-hidden="true"
          className="relative z-10 mt-6 pt-4 border-t border-[#0d0d0d]/10 flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-[#223668]/75 font-bold"
        >
          <span>CROSSROADS 2027</span>
          <span className="text-[#c88c32]">HIGHLIGHTS</span>
        </div>
      </div>
    </article>
  );
}

export default function FeatureChambers() {
  const prefersReducedMotion = useReducedMotion();
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [progress, setProgress] = useState(0);

  const sectionRef = useRef(null);
  const trackWrapperRef = useRef(null);
  const trackRef = useRef(null);
  const mobileTrackRef = useRef(null);
  const stRef = useRef(null);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Desktop Pinned Horizontal Scroll Track
  useEffect(() => {
    if (prefersReducedMotion || !isDesktop || !sectionRef.current || !trackRef.current || !trackWrapperRef.current) {
      return undefined;
    }

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const getDistance = () => {
        const scrollW = trackRef.current?.scrollWidth || 0;
        const containerW = trackWrapperRef.current?.clientWidth || window.innerWidth;
        return Math.max(0, scrollW - containerW + 64);
      };

      const tween = gsap.to(trackRef.current, {
        x: () => -getDistance(),
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: () => `+=${Math.max(1000, getDistance() + 300)}`,
          pin: true,
          scrub: 0.65,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          refreshPriority: 3,
          onUpdate: (self) => setProgress(self.progress),
        },
      });

      stRef.current = tween.scrollTrigger;
      return () => {
        stRef.current = null;
        tween.kill();
      };
    });

    return () => mm.revert();
  }, [prefersReducedMotion, isDesktop]);

  const stepScroll = (direction) => {
    const st = stRef.current;
    if (st && isDesktop && !prefersReducedMotion) {
      const target = st.start + (st.end - st.start) * Math.min(1, Math.max(0, progress + direction * 0.25));
      window.scrollTo({ top: target, behavior: 'smooth' });
    } else if (mobileTrackRef.current) {
      mobileTrackRef.current.scrollBy({ left: direction * 300, behavior: 'smooth' });
    }
  };

  if (!isDesktop || prefersReducedMotion) {
    return (
      <div key="features-mobile" className="relative w-full" style={{ zIndex: 50 }}>
        <section
          aria-label="What Makes CROSSROADS Different"
          className="relative py-18 sm:py-24 ss-navy-section text-white rounded-t-[1.5rem] sm:rounded-t-[2.25rem] border-t border-white/20 shadow-[0_-24px_65px_rgba(10,16,32,0.4)] overflow-hidden"
        >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-8">
          <Motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="text-center"
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/20 text-[#dec8a0] text-[10px] uppercase tracking-[0.2em] font-bold mb-3">
              <Compass size={12} className="text-[#c88c32]" />
              <span>Fest Signature</span>
            </span>
            <h2 className="lc-font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              WHAT MAKES <span className="text-[#dec8a0]">CROSSROADS</span> STAND OUT
            </h2>
            <TempleDivider className="mt-3.5" />
          </Motion.div>
        </div>

        <div
          ref={mobileTrackRef}
          className="flex gap-4 px-5 sm:px-8 pb-4 overflow-x-auto snap-x snap-mandatory lc-no-scrollbar"
        >
          {uniqueFeatures.map((f, idx) => (
            <RelicCard key={f.title} feature={f} idx={idx} isMobileCard />
          ))}
        </div>
      </section>
      </div>
    );
  }

  return (
    <div key="features-desktop" className="relative w-full" style={{ zIndex: 50 }}>
      <section
        ref={sectionRef}
        aria-label="What Makes CROSSROADS Different"
        className="relative min-h-[100dvh] w-full flex flex-col justify-center py-20 ss-navy-section text-white rounded-t-[2.25rem] border-t border-white/25 shadow-[0_-28px_80px_rgba(10,16,32,0.5)] overflow-hidden"
      >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[3px] z-30 bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#0077be]"
      />

      <div
        aria-hidden="true"
        style={{ transform: `translate3d(${Math.round(progress * -180)}px, 0, 0)`, color: 'rgba(222, 200, 160, 0.08)' }}
        className="lc-watermark-text absolute top-14 left-12 text-[8vw] whitespace-nowrap font-black uppercase leading-none will-change-transform"
      >
        CROSSROADS 2k27 • SIGNATURE HIGHLIGHTS
      </div>

      {/* Scroll-Synced Rotating Geometric Halo */}
      <div
        aria-hidden="true"
        style={{ transform: `rotate(${Math.round(progress * 120)}deg)` }}
        className="pointer-events-none absolute -right-24 bottom-8 w-80 h-80 opacity-[0.07] text-[#dec8a0] transition-transform duration-100 ease-out"
      >
        <AncientSunDisc className="w-full h-full" />
      </div>

      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 lg:px-10 mb-8 flex items-end justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/20 text-[#dec8a0] text-[11px] uppercase tracking-[0.2em] font-bold mb-3">
            <Compass size={12} className="text-[#c88c32]" />
            <span>CROSSROADS 2027 Highlights // Scroll Horizontally</span>
          </span>
          <h2 className="lc-font-display text-3xl lg:text-5xl font-extrabold text-white tracking-tight">
            WHAT MAKES <span className="text-[#dec8a0]">CROSSROADS</span> STAND OUT
          </h2>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => stepScroll(-1)}
            aria-label="Scroll features left"
            className="w-10 h-10 rounded bg-white/12 border border-white/25 hover:border-[#dec8a0] text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => stepScroll(1)}
            aria-label="Scroll features right"
            className="w-10 h-10 rounded bg-white/12 border border-white/25 hover:border-[#dec8a0] text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div ref={trackWrapperRef} className="relative z-10 w-full max-w-7xl mx-auto px-6 lg:px-10 overflow-hidden">
        <div ref={trackRef} className="flex gap-6 py-6 will-change-transform">
          {uniqueFeatures.map((feature, idx) => (
            <RelicCard key={feature.title} feature={feature} idx={idx} />
          ))}
        </div>
      </div>

      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 lg:px-10 mt-6">
        <div className="h-[3px] w-full bg-white/15 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#c88c32] via-[#dec8a0] to-[#70cbff]"
            style={{ width: `${Math.max(12, Math.round(progress * 100))}%` }}
          />
        </div>
      </div>
    </section>
    </div>
  );
}
