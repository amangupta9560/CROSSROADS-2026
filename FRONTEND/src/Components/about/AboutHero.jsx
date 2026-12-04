import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion as Motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Award, Calendar, Compass, MapPin, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import FloatingParticles from '../home/FloatingParticles.jsx';
import { TempleDivider } from '../home/OrnamentDivider.jsx';
import Breadcrumbs from '../common/Breadcrumbs.jsx';
import { AncientSunDisc, JungleFoliageLeft, JungleFoliageRight } from './JungleCanopyVectors.jsx';
import GhostTypeText from './GhostTypeText.jsx';

const HERO_WORDS = [
  { text: 'THE', gold: false },
  { text: 'STORY', gold: true },
  { text: 'BEHIND', gold: false },
  { text: 'CROSSROADS', gold: false },
  { text: '2027', gold: true },
];

export default function AboutHero() {
  const prefersReducedMotion = useReducedMotion();
  const [introOpen, setIntroOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return !window.sessionStorage.getItem('cr27_about_seal');
  });
  const [percent, setPercent] = useState(0);

  const heroRef = useRef(null);
  const bgRef = useRef(null);
  const foliageLeftRef = useRef(null);
  const foliageRightRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const scrollScale = useTransform(scrollYProgress, [0, 1], [1.05, 1.24]);
  const foliageScrollY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const discRotate = useTransform(scrollYProgress, [0, 1], [0, 65]);
  const scrollYShift = useTransform(scrollYProgress, [0, 1], [0, 75]);

  useEffect(() => {
    if (!introOpen || prefersReducedMotion) return undefined;
    let frame = 0;
    const start = performance.now();
    const duration = 680;

    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      setPercent(Math.round(p * 100));
      if (p < 1) {
        frame = window.requestAnimationFrame(tick);
      } else {
        window.sessionStorage.setItem('cr27_about_seal', '1');
        setTimeout(() => setIntroOpen(false), 120);
      }
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [introOpen, prefersReducedMotion]);

  // Multi-layer pointer depth parallax on desktop
  useEffect(() => {
    if (prefersReducedMotion || window.innerWidth < 1024) return undefined;

    let rafId = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;

    const onMove = (e) => {
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
    };

    const tick = () => {
      rafId = window.requestAnimationFrame(tick);
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;

      if (bgRef.current) {
        bgRef.current.style.transform = `translate3d(${cx * -14}px, ${cy * -10}px, 0) scale(1.06)`;
      }
      if (foliageLeftRef.current) {
        foliageLeftRef.current.style.transform = `translate3d(${cx * 26}px, ${cy * 14}px, 0)`;
      }
      if (foliageRightRef.current) {
        foliageRightRef.current.style.transform = `translate3d(${cx * 30}px, ${cy * 14}px, 0)`;
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
    };
  }, [prefersReducedMotion]);

  const dismissIntro = () => {
    window.sessionStorage.setItem('cr27_about_seal', '1');
    setIntroOpen(false);
  };

  return (
    <div className="contents">
      <AnimatePresence>
        {introOpen && (
          <Motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } }}
            onClick={dismissIntro}
            className="fixed inset-0 z-[120] ss-navy-hero flex flex-col items-center justify-center px-6 text-center cursor-pointer select-none"
          >
            <AncientSunDisc className="lc-animate-spin-slow w-36 h-36 opacity-25 mb-4 text-[#dec8a0]" />
            <p className="lc-font-heading text-xs sm:text-sm md:text-base uppercase tracking-[0.18em] text-[#dec8a0] font-extrabold mb-3 max-w-2xl">
              HI-TECH INSTITUTE OF ENGINEERING &amp; TECHNOLOGY GHAZIABAD
            </p>
            <h2 className="lc-font-display text-2xl sm:text-4xl font-extrabold text-white mb-6">
              CROSSROADS <span className="text-[#dec8a0]">2k27</span> STORY
            </h2>
            <div className="w-64 max-w-full">
              <div className="flex justify-between text-[10px] tracking-[0.22em] text-[#dec8a0] font-bold uppercase mb-2">
                <span>LOADING OVERVIEW</span>
                <span className="tabular-nums">{percent}%</span>
              </div>
              <div className="h-[3px] w-full bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#c88c32] via-[#dec8a0] to-[#70cbff]"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          </Motion.div>
        )}
      </AnimatePresence>

      <section
        ref={heroRef}
        aria-label="About CROSSROADS 2k27 Opening Sequence"
        className="relative min-h-[100dvh] w-full overflow-hidden flex flex-col justify-between ss-navy-hero text-white"
      >
        {/* Layer 0: Evening Campus Amphitheatre Environment */}
        <Motion.div
          style={!prefersReducedMotion ? { scale: scrollScale } : undefined}
          className="absolute inset-0 pointer-events-none overflow-hidden"
        >
          <img
            ref={bgRef}
            src="/assets/sunstone-fest/hero-campus.jpg"
            alt="HIET Campus Evening Amphitheatre"
            className="w-full h-full object-cover object-center opacity-45 will-change-transform select-none"
            fetchPriority="high"
          />
          <div
            aria-hidden="true"
            className="lc-animate-sunbeam absolute -top-24 left-[12%] w-48 sm:w-80 h-[140%] bg-gradient-to-b from-[#dec8a0]/20 via-[#70cbff]/8 to-transparent blur-xl origin-top"
          />
        </Motion.div>

        {/* Scroll-Rotating Geometric Halo */}
        <Motion.div
          aria-hidden="true"
          style={!prefersReducedMotion ? { rotate: discRotate } : undefined}
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[30rem] sm:w-[44rem] opacity-[0.06] text-[#dec8a0] z-[1]"
        >
          <AncientSunDisc className="w-full h-auto" />
        </Motion.div>

        {/* Layer 1: Subtle Silhouette Depth (Multi-speed scroll + pointer parallax) */}
        <Motion.div
          style={!prefersReducedMotion ? { y: foliageScrollY } : undefined}
          aria-hidden="true"
          className="absolute bottom-0 left-0 w-40 sm:w-64 lg:w-80 opacity-18 pointer-events-none z-[2]"
        >
          <div ref={foliageLeftRef} className="will-change-transform">
            <JungleFoliageLeft className="w-full h-auto" />
          </div>
        </Motion.div>
        <Motion.div
          style={!prefersReducedMotion ? { y: foliageScrollY } : undefined}
          aria-hidden="true"
          className="absolute bottom-0 right-0 w-40 sm:w-64 lg:w-80 opacity-18 pointer-events-none z-[2]"
        >
          <div ref={foliageRightRef} className="will-change-transform">
            <JungleFoliageRight className="w-full h-auto" />
          </div>
        </Motion.div>

        {/* Layer 2: Sunstone Navy Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[3] pointer-events-none bg-[radial-gradient(214.2%_217.67%_at_14.44%_13.61%,rgba(34,54,104,0.8)_0%,rgba(22,32,58,0.9)_65%,rgba(21,31,56,0.97)_100%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[3] pointer-events-none bg-gradient-to-b from-[#16203a]/80 via-transparent to-[#151f38]"
        />

        {/* Layer 3: Fireflies & Golden Dust */}
        <div className="absolute inset-0 z-[4] pointer-events-none">
          <FloatingParticles density="normal" />
        </div>

        {/* Layer 4: Opening Typography & GhostType Prophecy */}
        <Motion.div
          style={!prefersReducedMotion ? { y: scrollYShift } : undefined}
          className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-36 pb-10 flex-1 flex flex-col items-center justify-center text-center"
        >
          <div className="mb-4 flex justify-center">
            <Breadcrumbs
              items={[
                { name: 'Home', path: '/' },
                { name: 'About' },
              ]}
            />
          </div>
          <Motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mb-6"
          >
            <a
              href="https://www.google.com/maps/search/?api=1&query=Hi-Tech+Institute+of+Engineering+%26+Technology+Ghaziabad"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-white/14 hover:bg-white/22 border border-white/25 hover:border-[#dec8a0] text-[#dec8a0] text-xs sm:text-sm md:text-base font-extrabold tracking-[0.14em] uppercase shadow-md backdrop-blur-md transition-all"
            >
              <Compass size={16} className="text-[#c88c32] shrink-0" />
              <span>HI-TECH INSTITUTE OF ENGINEERING &amp; TECHNOLOGY GHAZIABAD ↗</span>
            </a>
          </Motion.div>

          <h1 className="lc-font-display text-3xl sm:text-5xl md:text-6xl lg:text-[4.4rem] font-extrabold tracking-tight leading-[1.08] drop-shadow-[0_12px_36px_rgba(0,0,0,0.55)] flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-1 mb-4">
            {HERO_WORDS.map((word, idx) => (
              <Motion.span
                key={`${word.text}-${idx}`}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.65,
                  delay: 0.08 + idx * 0.07,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={word.gold ? 'text-[#dec8a0]' : 'text-white'}
              >
                {word.text}
              </Motion.span>
            ))}
          </h1>

          <TempleDivider className="my-2.5" />

          <Motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="text-base sm:text-xl text-white/90 max-w-2xl mx-auto leading-relaxed mb-3"
          >
            Two unforgettable days of campus innovation, culture, artistry, and celebration.
            Welcome to CROSSROADS 2027.
          </Motion.p>

          {/* GhostType Predictive Subtitle */}
          <div className="mb-7 min-h-[28px] flex items-center justify-center">
            <GhostTypeText
              text="CELEBRATE "
              completions={[
                'INNOVATION, CULTURE & ARTISTRY.',
                '17 ANNUAL EVENTS (05–06 FEB 2027).',
                'WHERE TALENT TAKES STAGE.',
                '100+ CAMPUSES UNITED.',
              ]}
              className="lc-font-heading text-xs sm:text-sm uppercase tracking-[0.18em] font-bold text-white"
              accentColor="#dec8a0"
              ghostOpacity={0.38}
            />
          </div>

          <Motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 w-full max-w-4xl mx-auto mb-8 text-xs"
          >
            {[
              { icon: Calendar, text: '05 & 06 Feb 2027' },
              {
                icon: MapPin,
                text: 'Hi-Tech Institute of Engineering & Technology Ghaziabad ↗',
                href: 'https://www.google.com/maps/search/?api=1&query=Hi-Tech+Institute+of+Engineering+%26+Technology+Ghaziabad',
              },
              { icon: Award, text: '₹3 Lakh+ Prize Pool' },
              { icon: Sparkles, text: '100% Free Entry' },
            ].map((chip) => {
              const Icon = chip.icon;
              if (chip.href) {
                return (
                  <a
                    key={chip.text}
                    href={chip.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open campus location in Google Maps"
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-white/14 hover:bg-white/22 border border-[#dec8a0]/45 text-[#dec8a0] font-bold transition-colors text-center"
                  >
                    <Icon size={14} className="text-[#dec8a0] shrink-0" />
                    <span className="font-bold leading-snug">{chip.text}</span>
                  </a>
                );
              }
              return (
                <div
                  key={chip.text}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-white/10 border border-white/18 text-white font-medium"
                >
                  <Icon size={13} className="text-[#dec8a0] shrink-0" />
                  <span className="font-medium whitespace-nowrap">{chip.text}</span>
                </div>
              );
            })}
          </Motion.div>

          <Motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.58, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 sm:gap-4 w-full max-w-xl mx-auto"
          >
            <Link
              to="/register"
              className="flex-1 px-7 py-4 rounded bg-[#c88c32] hover:bg-[#b57b28] text-white lc-font-heading font-bold text-xs sm:text-sm tracking-[0.14em] uppercase whitespace-nowrap inline-flex items-center justify-center gap-2.5 shadow-lg transition-all group cursor-pointer"
            >
              <span>Register Your Team</span>
              <ArrowUpRight
                size={16}
                className="text-white shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
              />
            </Link>

            <Link
              to="/events"
              className="px-7 py-4 rounded bg-white text-[#223668] hover:bg-[#f2e8d9] lc-font-heading font-bold text-xs sm:text-sm tracking-[0.14em] uppercase whitespace-nowrap inline-flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
            >
              <span>Explore 17 Events</span>
              <ArrowRight size={15} className="text-[#c88c32]" />
            </Link>
          </Motion.div>
        </Motion.div>

        <div className="relative z-10 pb-10 sm:pb-6 flex flex-col items-center justify-center text-center">
          <span className="lc-font-heading text-[10px] sm:text-[11px] tracking-[0.22em] uppercase text-[#dec8a0] font-semibold mb-2">
            SCROLL TO READ THE STORY
          </span>
          <div
            aria-hidden="true"
            className="w-5 h-8 rounded-full border border-[#dec8a0]/55 flex items-start justify-center p-1"
          >
            <Motion.span
              animate={prefersReducedMotion ? undefined : { y: [0, 11, 0], opacity: [1, 0.35, 1] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              className="w-1 h-2 rounded-full bg-[#dec8a0]"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
