import { Component, Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion as Motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Calendar, Clock, Compass, Sparkles } from 'lucide-react';
import FloatingParticles from '../home/FloatingParticles.jsx';
import { CornerFiligree, TempleDivider } from '../home/OrnamentDivider.jsx';
import { ParticleText } from '../home/ReactBitsMotion.jsx';
import Breadcrumbs from '../common/Breadcrumbs.jsx';
import { AncientSunDisc, JungleFoliageLeft, JungleFoliageRight } from '../about/JungleCanopyVectors.jsx';
import GhostTypeText from '../about/GhostTypeText.jsx';
import SchedulePosterActions from '../common/SchedulePosterActions.jsx';

const EventsRelicBackdrop = lazy(() => import('./EventsRelicBackdrop.jsx'));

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

function checkWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

export default function EventsHero({ timeLeft, selectedEvent = null }) {
  const prefersReducedMotion = useReducedMotion();
  const heroRef = useRef(null);
  const [webGLOk, setWebGLOk] = useState(() => checkWebGL());
  const [isPhone, setIsPhone] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const onResize = () => setIsPhone(window.innerWidth < 768);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const bgScale = useTransform(scrollYProgress, [0, 1], [1.04, 1.24]);
  const foliageY = useTransform(scrollYProgress, [0, 1], [0, -85]);
  const discRotate = useTransform(scrollYProgress, [0, 1], [0, 75]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, 58]);

  const countdownUnits = [
    { value: timeLeft.days, label: 'Days', glyph: 'I' },
    { value: timeLeft.hours, label: 'Hours', glyph: 'II' },
    { value: timeLeft.minutes, label: 'Minutes', glyph: 'III' },
    { value: timeLeft.seconds, label: 'Seconds', glyph: 'IV' },
  ];

  const show3D = webGLOk && !isPhone;

  return (
    <section
      ref={heroRef}
      aria-label="CROSSROADS 2k27 Official Annual Fest Events Header"
      className="relative min-h-[94dvh] w-full overflow-hidden flex flex-col justify-center ss-navy-hero text-white pt-28 sm:pt-32 pb-16 sm:pb-20 px-4 sm:px-6 lg:px-8"
    >
      {/* Parallax Sunstone-Styled Campus Backdrop */}
      <Motion.div
        style={!prefersReducedMotion ? { scale: bgScale } : undefined}
        className="absolute inset-0 pointer-events-none overflow-hidden"
      >
        <img
          src="/assets/sunstone-fest/hero-campus.jpg"
          alt="CROSSROADS 2k27 Campus Fest Stage Backdrop"
          className="w-full h-full object-cover object-center opacity-45 will-change-transform select-none"
          fetchPriority="high"
        />
        <div
          aria-hidden="true"
          className="lc-animate-sunbeam absolute -top-24 right-[10%] w-48 sm:w-72 h-[140%] bg-gradient-to-b from-[#dec8a0]/20 via-[#70cbff]/8 to-transparent blur-xl origin-top"
        />
      </Motion.div>

      {/* Scroll-Rotating Geometric Halo */}
      <Motion.div
        aria-hidden="true"
        style={!prefersReducedMotion ? { rotate: discRotate } : undefined}
        className="pointer-events-none absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[30rem] sm:w-[44rem] opacity-[0.06] z-[1]"
      >
        <AncientSunDisc className="w-full h-auto" />
      </Motion.div>

      {/* Interactive 3D Floating Relics (Tablet + Desktop) */}
      {show3D && (
        <div className="absolute inset-0 z-[1] pointer-events-none">
          <WebGLErrorBoundary onError={() => setWebGLOk(false)}>
            <Suspense fallback={null}>
              <EventsRelicBackdrop
                reducedMotion={!!prefersReducedMotion}
                onWebGLError={() => setWebGLOk(false)}
              />
            </Suspense>
          </WebGLErrorBoundary>
        </div>
      )}

      <Motion.div
        style={!prefersReducedMotion ? { y: foliageY } : undefined}
        aria-hidden="true"
        className="absolute bottom-0 left-0 w-36 sm:w-56 lg:w-72 opacity-20 pointer-events-none z-[2]"
      >
        <JungleFoliageLeft className="w-full h-auto" />
      </Motion.div>
      <Motion.div
        style={!prefersReducedMotion ? { y: foliageY } : undefined}
        aria-hidden="true"
        className="absolute bottom-0 right-0 w-36 sm:w-56 lg:w-72 opacity-20 pointer-events-none z-[2]"
      >
        <JungleFoliageRight className="w-full h-auto" />
      </Motion.div>

      <div
        aria-hidden="true"
        className="absolute inset-0 z-[3] pointer-events-none bg-[radial-gradient(214.2%_217.67%_at_14.44%_13.61%,rgba(34,54,104,0.78)_0%,rgba(22,32,58,0.88)_65%,rgba(21,31,56,0.96)_100%)]"
      />
      <div className="absolute inset-0 z-[4] pointer-events-none">
        <FloatingParticles density={isPhone ? 'sparse' : 'normal'} />
      </div>

      <Motion.div
        style={!prefersReducedMotion ? { y: contentY } : undefined}
        className="relative z-10 max-w-5xl mx-auto w-full text-center"
      >
        <div className="mb-4 flex justify-center">
          <Breadcrumbs
            items={
              selectedEvent
                ? [
                    { name: 'Home', path: '/' },
                    { name: 'Events', path: '/events' },
                    { name: selectedEvent.name },
                  ]
                : [
                    { name: 'Home', path: '/' },
                    { name: 'Events' },
                  ]
            }
          />
        </div>
        <Motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-[#dec8a0] text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em] mb-5 shadow-sm"
        >
          <Compass size={13} className="text-[#c88c32]" />
          <span>17 ANNUAL FEST COMPETITIONS • 05–06 FEB 2027</span>
        </Motion.div>

        <div className="relative w-full max-w-4xl mx-auto">
          <h1 className="sr-only">CROSSROADS 2k27</h1>
          <div className="w-full h-[96px] sm:h-[126px]">
            <ParticleText
              text="CROSSROADS 2k27"
              particleSize={2.1}
              density={3}
              color="#ffffff"
              highlightColor="#dec8a0"
              highlightMode="motion"
              shape="circle"
              intro="spiral"
              scatter={140}
              gatherDuration={1450}
              stagger={320}
              clickBurst
              burstStrength={0.95}
              pointerRepel={36}
              repelRadius={105}
              idleDrift={0.6}
              trigger="hover"
              fontSize="clamp(2.3rem, 6vw, 4.6rem)"
              fontWeight={800}
              fontFamily="'Public Sans', sans-serif"
              glow
              className="min-h-[96px] sm:min-h-[126px]"
            />
          </div>
        </div>

        <TempleDivider className="my-4" />

        <Motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="text-sm sm:text-lg text-white/85 max-w-2xl mx-auto leading-relaxed mb-3"
        >
          Two days of coding, robotics, E-Sports, reel making, rangoli artistry, dance battles,
          fashion runway, rock bands, and Grand Celebrity Night at Hi-Tech Institute of Engineering
          &amp; Technology Ghaziabad.
        </Motion.p>

        <div className="mb-6 min-h-[26px] flex items-center justify-center">
          <GhostTypeText
            text="EXPLORE FEST TRACKS // "
            completions={[
              'CODING, ROBOTICS & PROJECT EXHIBITION.',
              'E-SPORTS, REEL MAKING & RANGOLI ART.',
              'DANCE, ROCK BAND & FASHION SHOW.',
              'TREASURE HUNT & CELEBRITY NIGHT.',
            ]}
            className="lc-font-heading text-xs sm:text-sm uppercase tracking-[0.18em] font-bold text-white"
            accentColor="#dec8a0"
          />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 mb-6">
          <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-white/10 border border-white/18 text-white text-xs font-semibold">
            <Calendar size={13} className="text-[#dec8a0]" />
            <span>Event: 05 Feb &amp; 06 Feb 2027</span>
          </span>
          <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-white/10 border border-white/18 text-white text-xs font-semibold">
            <Sparkles size={13} className="text-[#c88c32]" />
            <span>Reg Starts: 15 Dec 2026</span>
          </span>
          <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-[#a6e3d8]/18 border border-[#a6e3d8]/35 text-[#a6e3d8] text-xs font-semibold">
            <Clock size={13} className="text-[#a6e3d8]" />
            <span>Last Date: 20 Jan 2027</span>
          </span>
        </div>

        <div className="mb-8 flex justify-center">
          <SchedulePosterActions size="md" variant="gold" />
        </div>

        <Motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl mx-auto"
        >
          <div className="relative rounded-xl bg-white border border-white/60 shadow-[0_24px_60px_rgba(10,18,38,0.34)] p-5 sm:p-8 overflow-hidden">
            <AncientSunDisc className="lc-animate-spin-slow absolute -right-14 -bottom-14 w-44 h-44 opacity-[0.06] text-[#223668]" />
            <CornerFiligree className="absolute top-2 left-2 opacity-75" />
            <CornerFiligree className="absolute top-2 right-2 rotate-90 opacity-75" />
            <CornerFiligree className="absolute bottom-2 left-2 -rotate-90 opacity-75" />
            <CornerFiligree className="absolute bottom-2 right-2 rotate-180 opacity-75" />

            <div className="relative z-10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-[#0d0d0d]/10">
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#c88c32] animate-pulse" />
                  <span className="lc-font-heading text-xs uppercase tracking-[0.18em] text-[#223668] font-bold">
                    {timeLeft.expired ? 'CROSSROADS 2k27 Has Begun!' : 'Countdown to Feb 05, 2027'}
                  </span>
                </div>
                <span className="text-[11px] uppercase tracking-[0.14em] text-[#6e6e6e] font-semibold">
                  HIET CAMPUS • 09:00 AM IST
                </span>
              </div>

              {!timeLeft.expired ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  {countdownUnits.map((item) => {
                    const formatted = String(item.value).padStart(2, '0');
                    return (
                      <div
                        key={item.label}
                        className="p-3.5 sm:p-5 rounded-lg bg-[#f5f6fa] border border-[#223668]/12 text-center shadow-[4px_4px_12px_rgba(13,13,13,0.04)]"
                      >
                        <span className="block text-[9px] tracking-[0.22em] text-[#c88c32] font-bold uppercase mb-1">
                          {item.glyph}
                        </span>
                        <div className="h-9 sm:h-11 flex items-center justify-center overflow-hidden">
                          <AnimatePresence mode="popLayout" initial={false}>
                            <Motion.span
                              key={formatted}
                              initial={{ y: 10, opacity: 0 }}
                              animate={{ y: 0, opacity: 1 }}
                              exit={{ y: -10, opacity: 0 }}
                              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                              className="lc-font-heading text-[#223668] text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums leading-none"
                            >
                              {formatted}
                            </Motion.span>
                          </AnimatePresence>
                        </div>
                        <div className="text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[#6e6e6e] mt-1.5 font-bold">
                          {item.label}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-5 text-center lc-font-display text-[#223668] text-2xl sm:text-4xl font-black">
                  CROSSROADS 2k27 IS LIVE!
                </div>
              )}
            </div>
          </div>
        </Motion.div>
      </Motion.div>
    </section>
  );
}
