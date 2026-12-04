import { Component, Suspense, lazy, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion as Motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  Calendar,
  Compass,
  Cpu,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import CountdownPanel from './CountdownPanel.jsx';
import FloatingParticles from './FloatingParticles.jsx';
import { TempleDivider } from './OrnamentDivider.jsx';
import SchedulePosterActions from '../common/SchedulePosterActions.jsx';
import {
  CircularTextRing,
  DecryptedText,
  ParticleText,
  ShinyText,
  SplashCursor,
} from './ReactBitsMotion.jsx';

gsap.registerPlugin(ScrollTrigger);

const TempleScene = lazy(() => import('./TempleScene.jsx'));

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError?.();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function detectWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export default function HeroSection({ timeLeft, registrationOpen }) {
  const prefersReducedMotion = useReducedMotion();
  const [webGLOk, setWebGLOk] = useState(() => detectWebGL());
  const [viewportMode, setViewportMode] = useState(() => {
    if (typeof window === 'undefined') return 'desktop';
    if (window.innerWidth < 768) return 'mobile';
    if (window.innerWidth < 1024) return 'tablet';
    return 'desktop';
  });

  const isDesktop = viewportMode === 'desktop';
  const isPhone = viewportMode === 'mobile';

  const pinSectionRef = useRef(null);
  const bgImageRef = useRef(null);
  const commandLayerRef = useRef(null);
  const prologueLayerRef = useRef(null);
  const watermarkRef = useRef(null);
  const heroRingRef = useRef(null);

  // Mobile/Tablet smooth GPU scroll-linked background depth (no pin trap on touch devices)
  const { scrollYProgress: mobileScroll } = useScroll({
    target: pinSectionRef,
    offset: ['start start', 'end start'],
  });
  const mobileImgScale = useTransform(mobileScroll, [0, 1], [1.05, 1.18]);
  const mobileContentY = useTransform(mobileScroll, [0, 1], [0, 42]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) setViewportMode('mobile');
      else if (window.innerWidth < 1024) setViewportMode('tablet');
      else setViewportMode('desktop');
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Desktop mouse-driven depth parallax
  useEffect(() => {
    if (prefersReducedMotion || !isDesktop) return undefined;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;

    const onMove = (e) => {
      targetX = (e.clientX / window.innerWidth - 0.5) * -16;
      targetY = (e.clientY / window.innerHeight - 0.5) * -10;
    };

    const tick = () => {
      rafId = window.requestAnimationFrame(tick);
      curX += (targetX - curX) * 0.06;
      curY += (targetY - curY) * 0.06;

      if (bgImageRef.current) {
        bgImageRef.current.style.setProperty('--px', `${curX}px`);
        bgImageRef.current.style.setProperty('--py', `${curY}px`);
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
    };
  }, [prefersReducedMotion, isDesktop]);

  // Desktop Pinned Two-Beat Scroll Choreography (Hero Command -> Annual Fest Spotlight)
  useEffect(() => {
    if (prefersReducedMotion || !isDesktop || !pinSectionRef.current) return undefined;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: pinSectionRef.current,
          start: 'top top',
          end: '+=135%',
          pin: true,
          scrub: 0.75,
          anticipatePin: 1,
          refreshPriority: 4,
        },
      });

      if (bgImageRef.current) {
        tl.to(bgImageRef.current, { scale: 1.24, ease: 'none' }, 0);
      }

      if (commandLayerRef.current) {
        tl.to(
          commandLayerRef.current,
          { opacity: 0, y: -42, scale: 0.96, filter: 'blur(6px)', ease: 'power1.in' },
          0.12
        );
      }

      if (prologueLayerRef.current) {
        tl.fromTo(
          prologueLayerRef.current,
          { opacity: 0, y: 48, scale: 0.95, filter: 'blur(6px)' },
          { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', ease: 'power2.out' },
          0.32
        );
      }

      if (watermarkRef.current) {
        tl.fromTo(watermarkRef.current, { xPercent: 12 }, { xPercent: -14, ease: 'none' }, 0.25);
      }

      if (heroRingRef.current) {
        tl.fromTo(
          heroRingRef.current,
          { rotate: 0, scale: 0.92 },
          { rotate: 140, scale: 1.15, ease: 'none' },
          0
        );
      }
    });

    return () => mm.revert();
  }, [prefersReducedMotion, isDesktop]);

  const skipToArenas = () => {
    const el = document.getElementById('arenas');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Show WebGL 3D scene on tablet and desktop (phones stay 60fps with GPU particles + volumetric CSS beams)
  const show3D = webGLOk && !isPhone;

  return (
    <div className="relative w-full">
      <section
        id="hero"
        ref={pinSectionRef}
        aria-label="CROSSROADS 2k27 Annual Fest Hero"
        className="relative min-h-[100dvh] w-full overflow-hidden flex flex-col justify-between ss-navy-hero text-white"
      >
      {/* LAYER 0: Sunstone-styled Evening Campus Amphitheatre Environment */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {isDesktop || prefersReducedMotion ? (
          <img
            ref={bgImageRef}
            src="/assets/sunstone-fest/hero-campus.jpg"
            alt="HIET Campus Evening Amphitheatre Illuminated for CROSSROADS 2k27 Annual Fest"
            style={{
              transform: 'translate3d(var(--px, 0px), var(--py, 0px), 0) scale(1.06)',
            }}
            className="w-full h-full object-cover object-center opacity-55 will-change-transform select-none"
            fetchPriority="high"
          />
        ) : (
          <Motion.img
            src="/assets/sunstone-fest/hero-campus.jpg"
            alt="HIET Campus Evening Amphitheatre Illuminated for CROSSROADS 2k27 Annual Fest"
            style={{ scale: mobileImgScale }}
            className="w-full h-full object-cover object-center opacity-55 will-change-transform select-none"
            fetchPriority="high"
          />
        )}

        {/* Warm Sunstone Ochre & Sky Beams */}
        <div
          aria-hidden="true"
          className="lc-animate-sunbeam absolute -top-24 right-[8%] w-44 sm:w-72 h-[140%] bg-gradient-to-b from-[#dec8a0]/20 via-[#70cbff]/8 to-transparent blur-xl origin-top"
        />

        {/* Pulsing Champagne Spotlight */}
        <div
          aria-hidden="true"
          className="lc-animate-glow absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 w-[26rem] sm:w-[38rem] h-[22rem] sm:h-[28rem] rounded-full bg-[radial-gradient(circle,rgba(200,140,50,0.22)_0%,rgba(23,107,155,0.14)_45%,transparent_72%)] blur-2xl"
        />
      </div>

      {/* LAYER 1: Interactive React Three Fiber 3D Scene */}
      {show3D && (
        <div className="absolute inset-0 z-[1] pointer-events-none">
          <WebGLErrorBoundary onError={() => setWebGLOk(false)}>
            <Suspense fallback={null}>
              <TempleScene
                reducedMotion={!!prefersReducedMotion}
                isMobile={!isDesktop}
                onWebGLError={() => setWebGLOk(false)}
              />
            </Suspense>
          </WebGLErrorBoundary>
        </div>
      )}

      {/* LAYER 2: Sunstone Navy Radial Scrim for Crisp White/Gold Legibility */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[2] pointer-events-none bg-[radial-gradient(214.2%_217.67%_at_14.44%_13.61%,rgba(34,54,104,0.78)_0%,rgba(22,32,58,0.88)_65%,rgba(21,31,56,0.96)_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[2] pointer-events-none bg-gradient-to-b from-[#16203a]/70 via-transparent to-[#151f38]/92"
      />

      {/* LAYER 3: GPU Floating Bokeh Sparks, Splash Fluid & Circular Astrolabe Ring */}
      {!prefersReducedMotion && (
        <SplashCursor
          contained
          theme="dark"
          colors={['#c88c32', '#dec8a0', '#70cbff', '#405791']}
          rainbow={false}
          intensity={0.7}
          size={0.85}
          force={0.95}
          swirl={3}
          trail={0.95}
          glow={0.28}
          quality="medium"
          clickSplash
          intro={isDesktop}
          zIndex={4}
        />
      )}

      <div className="absolute inset-0 z-[3] pointer-events-none flex items-center justify-center overflow-hidden">
        <FloatingParticles density={isPhone ? 'sparse' : 'normal'} />
        <div ref={heroRingRef} className="opacity-[0.14] will-change-transform hidden sm:block">
          <CircularTextRing
            text="CROSSROADS 2K27 • HIET GHAZIABAD • INNOVATION • CULTURE • "
            sizeClass="w-[520px] h-[520px] lg:w-[680px] lg:h-[680px]"
            textColor="#dec8a0"
            ringColor="#c88c32"
            baseSpeed={6}
          />
        </div>
      </div>

      {/* BEAT 1: IMMEDIATE HERO COMMAND SCREEN */}
      <Motion.div
        ref={commandLayerRef}
        style={!isDesktop && !prefersReducedMotion ? { y: mobileContentY } : undefined}
        className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-32 pb-6 sm:pb-8 flex-1 flex flex-col items-center justify-center text-center"
      >
        <Motion.div
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-white/12 border border-white/25 backdrop-blur-md text-[#dec8a0] text-xs sm:text-sm font-bold tracking-[0.18em] uppercase mb-5 shadow-md"
        >
          <Compass className="w-4 h-4 text-[#c88c32] shrink-0" />
          <span>HI-TECH INSTITUTE OF ENGINEERING &amp; TECHNOLOGY GHAZIABAD</span>
        </Motion.div>

        <Motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-6 sm:mb-7"
        >
          <div className="inline-flex items-center gap-2.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg bg-white/14 border border-white/25 text-white text-xs sm:text-sm md:text-base font-bold tracking-[0.1em] uppercase shadow-md backdrop-blur-md">
            <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-[#dec8a0] shrink-0" />
            <DecryptedText text="05–06 FEBRUARY 2027" speedMs={24} />
          </div>

          <div className="inline-flex items-center gap-2.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg bg-[#a6e3d8]/20 border border-[#a6e3d8]/45 text-[#a6e3d8] text-xs sm:text-sm md:text-base font-bold tracking-[0.08em] uppercase shadow-md backdrop-blur-md">
            <span className="w-2.5 h-2.5 rounded-full bg-[#a6e3d8] animate-pulse shrink-0" />
            <span>REGISTRATIONS: DEC 15, 2026 – JAN 20, 2027</span>
          </div>
        </Motion.div>

        <Motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-5xl mx-auto mb-5"
        >
          <div className="relative w-full max-w-4xl mx-auto">
            <h1 className="sr-only">CROSSROADS 2k27</h1>
            <div className="w-full h-[108px] sm:h-[138px] md:h-[156px]">
              <ParticleText
                text="CROSSROADS 2k27"
                particleSize={2.1}
                density={3}
                color="#ffffff"
                highlightColor="#dec8a0"
                highlightMode="motion"
                shape="circle"
                intro="gather"
                scatter={165}
                gatherDuration={1450}
                stagger={380}
                clickBurst
                burstStrength={1.05}
                pointerRepel={38}
                repelRadius={115}
                idleDrift={0.65}
                trigger="hover"
                fontSize="clamp(2.4rem, 6.4vw, 5.1rem)"
                fontWeight={800}
                fontFamily="'Public Sans', sans-serif"
                glow
                className="min-h-[108px] sm:min-h-[138px]"
              />
            </div>
          </div>

          <p className="lc-font-heading mt-3 text-sm sm:text-lg md:text-xl tracking-[0.24em] uppercase text-[#dec8a0] font-bold">
            <ShinyText>THE ANNUAL FEST</ShinyText>
          </p>

          <TempleDivider className="my-3.5" />

          <div className="inline-flex flex-wrap items-center justify-center gap-3 px-4 py-2 rounded-xl bg-white/12 border border-white/22 backdrop-blur-md mb-4 shadow-md">
            <a
              href="https://hiet.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white rounded-md px-2.5 py-1 flex items-center gap-1.5 shadow-xs hover:scale-[1.03] transition-transform"
              aria-label="Hosted by Hi-Tech Institute of Engineering & Technology Ghaziabad"
            >
              <img
                src="/hiet-logo.png"
                alt="Hi-Tech Institute of Engineering & Technology Ghaziabad"
                className="h-5 sm:h-6 w-auto object-contain"
              />
            </a>
            <span className="h-5 w-px bg-white/25 hidden sm:inline-block" aria-hidden="true" />
            <div className="inline-flex items-center gap-2">
              <span className="lc-font-heading text-[10px] sm:text-xs tracking-[0.16em] uppercase text-[#dec8a0] font-bold">
                POWERED BY
              </span>
              <a
                href="https://sunstone.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white rounded-md px-2.5 py-1 flex items-center justify-center shadow-xs hover:scale-[1.03] transition-transform"
                aria-label="Powered by Sunstone"
              >
                <img
                  src="/sunstone.jpg"
                  alt="Sunstone"
                  className="h-4 sm:h-5 w-auto object-contain"
                />
              </a>
            </div>
          </div>

          <p className="text-sm sm:text-base lg:text-lg text-white/90 max-w-2xl mx-auto leading-relaxed font-medium">
            Where innovation, coding, robotics, live music, stage craft, and high-stakes E-Sports
            collide — uniting 100+ campuses for two electric days culminating in Celebrity Night.
          </p>
        </Motion.div>

        <Motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 max-w-4xl mx-auto mb-7 text-[11px] sm:text-xs"
        >
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-white/10 border border-white/15 text-white/95 font-medium">
            <Trophy size={13} className="text-[#dec8a0]" />
            <span>Up to ₹3 Lakh in Cash Prizes</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-white/10 border border-white/15 text-white/95 font-medium">
            <Cpu size={13} className="text-[#70cbff]" />
            <span>17 Annual Events</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-white/10 border border-white/15 text-white/95 font-medium">
            <ShieldCheck size={13} className="text-[#dec8a0]" />
            <span>Verifiable Certificates</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-white/10 border border-white/15 text-white/95 font-medium">
            <Users size={13} className="text-[#c88c32]" />
            <span>100+ Campuses Joining</span>
          </div>
        </Motion.div>

        <Motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 sm:gap-4 w-full max-w-2xl mx-auto mb-4"
        >
          {registrationOpen ? (
            <Link
              to="/register"
              className="flex-1 px-7 py-4 rounded bg-[#c88c32] hover:bg-[#b57b28] text-white lc-font-heading font-bold text-xs sm:text-sm tracking-[0.14em] uppercase whitespace-nowrap inline-flex items-center justify-center gap-2.5 shadow-lg transition-all group cursor-pointer"
            >
              <Sparkles size={16} className="text-[#f2e8d9] shrink-0" />
              <span>REGISTER FOR FREE</span>
              <ArrowRight
                size={16}
                className="text-white shrink-0 group-hover:translate-x-1 transition-transform duration-300"
              />
            </Link>
          ) : (
            <Link
              to="/events"
              className="flex-1 px-7 py-4 rounded bg-white text-[#223668] hover:bg-[#f5f6fa] lc-font-heading font-bold text-xs sm:text-sm tracking-[0.14em] uppercase inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Registrations Paused • View Events</span>
            </Link>
          )}

          <Link
            to="/events"
            className="px-7 py-4 rounded bg-white text-[#223668] hover:bg-[#f2e8d9] lc-font-heading font-bold text-xs sm:text-sm tracking-[0.14em] uppercase inline-flex items-center justify-center gap-2.5 shadow-lg transition-all group cursor-pointer"
          >
            <Trophy size={16} className="text-[#c88c32] shrink-0" />
            <span>EXPLORE FEST EVENTS</span>
          </Link>
        </Motion.div>

        <Motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="flex justify-center mb-7"
        >
          <SchedulePosterActions size="md" />
        </Motion.div>

        <Motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="w-full"
        >
          <CountdownPanel timeLeft={timeLeft} />
        </Motion.div>
      </Motion.div>

      {/* BEAT 2 (Desktop Pinned Scrub Reveal): Annual Fest Spotlight & Watermark Curtain */}
      {isDesktop && !prefersReducedMotion && (
        <div
          ref={prologueLayerRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center opacity-0"
        >
          <div
            ref={watermarkRef}
            className="lc-watermark-text text-[12vw] leading-none whitespace-nowrap font-black uppercase mb-2"
            style={{ color: 'rgba(222, 200, 160, 0.08)' }}
          >
            CROSSROADS 2k27
          </div>

          <div className="max-w-3xl -mt-12 relative">
            <span className="inline-block px-4 py-1.5 rounded-full bg-white/10 border border-[#dec8a0]/40 text-[#dec8a0] text-xs tracking-[0.22em] uppercase font-semibold mb-4">
              — CROSSROADS 2k27 // THE ANNUAL FEST
            </span>
            <h2 className="lc-font-display text-5xl lg:text-6xl font-extrabold text-white leading-tight drop-shadow-[0_12px_40px_rgba(0,0,0,0.65)]">
              INNOVATION MEETS CULTURE. <span className="text-[#dec8a0]">IGNITING CAMPUS SPIRIT.</span>
            </h2>
            <p className="mt-4 text-lg text-white/85 max-w-xl mx-auto">
              Two days of coding, robotics, music, dance, E-Sports, drama, and unforgettable memories.
            </p>
          </div>
        </div>
      )}

      {/* Bottom Scroll Indicator + Quick Skip Pill */}
      <div className="relative z-20 pb-20 sm:pb-6 pt-1 px-4 flex items-center justify-center">
        <div className="flex flex-col items-center justify-center text-center">
          <span className="lc-font-heading text-[10px] sm:text-[11px] tracking-[0.22em] uppercase text-[#dec8a0] font-semibold mb-2">
            SCROLL TO EXPLORE FEST HIGHLIGHTS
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

        <button
          type="button"
          onClick={skipToArenas}
          className="hidden lg:inline-flex items-center gap-1.5 absolute right-6 bottom-5 px-3.5 py-2 rounded bg-white/12 border border-white/25 hover:border-[#dec8a0] text-white text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors cursor-pointer"
        >
          <span>SKIP INTRO</span>
          <ArrowDown size={12} className="text-[#dec8a0]" />
        </button>
      </div>
    </section>
    </div>
  );
}
