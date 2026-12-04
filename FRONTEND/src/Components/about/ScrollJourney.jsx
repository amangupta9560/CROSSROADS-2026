import { Component, Suspense, lazy, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion as Motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, Compass, Quote } from 'lucide-react';
import FloatingParticles from '../home/FloatingParticles.jsx';
import { CornerFiligree, TempleDivider } from '../home/OrnamentDivider.jsx';
import { JungleFoliageLeft, JungleFoliageRight } from './JungleCanopyVectors.jsx';
import GhostTypeText from './GhostTypeText.jsx';

gsap.registerPlugin(ScrollTrigger);

const JungleScene = lazy(() => import('./JungleScene.jsx'));

class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError?.();
  }
  render() {
    if (this.state.failed) return null;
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

export default function ScrollJourney() {
  const prefersReducedMotion = useReducedMotion();
  const [webGLOk, setWebGLOk] = useState(() => checkWebGL());
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [phase, setPhase] = useState(0);

  const sectionRef = useRef(null);
  const mobileWrapRef = useRef(null);
  const progressRef = useRef(0);
  const bgImgRef = useRef(null);
  const leftLeafRef = useRef(null);
  const rightLeafRef = useRef(null);

  const { scrollYProgress: mobileProg } = useScroll({
    target: mobileWrapRef,
    offset: ['start end', 'end start'],
  });
  const mobileBgScale = useTransform(mobileProg, [0, 1], [1.02, 1.18]);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Desktop Pinned Scroll-Controlled 3D Camera Pathway
  useEffect(() => {
    if (prefersReducedMotion || !isDesktop || !sectionRef.current) return undefined;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const st = ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top top',
        end: '+=2000',
        pin: true,
        scrub: 0.65,
        anticipatePin: 1,
        refreshPriority: 4,
        onUpdate: (self) => {
          const p = self.progress;
          progressRef.current = p;

          if (bgImgRef.current) {
            bgImgRef.current.style.transform = `scale(${1.04 + p * 0.24})`;
            bgImgRef.current.style.opacity = String(0.32 + p * 0.3);
          }
          if (leftLeafRef.current) {
            leftLeafRef.current.style.transform = `translate3d(${-p * 110}px, ${p * 30}px, 0) scale(${1 + p * 0.2})`;
            leftLeafRef.current.style.opacity = String(Math.max(0.15, 0.9 - p * 0.75));
          }
          if (rightLeafRef.current) {
            rightLeafRef.current.style.transform = `translate3d(${p * 110}px, ${p * 30}px, 0) scale(${1 + p * 0.2})`;
            rightLeafRef.current.style.opacity = String(Math.max(0.15, 0.9 - p * 0.75));
          }

          const nextPhase = p < 0.34 ? 0 : p < 0.68 ? 1 : 2;
          setPhase((prev) => (prev !== nextPhase ? nextPhase : prev));
        },
      });
      return () => st.kill();
    });

    return () => mm.revert();
  }, [prefersReducedMotion, isDesktop]);

  const jumpPastJourney = () => {
    const el = document.getElementById('about-vision');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (!isDesktop || prefersReducedMotion) {
    return (
      <div key="journey-mobile" className="relative w-full" style={{ zIndex: 20 }}>
        <section
          ref={mobileWrapRef}
          aria-label="What is CROSSROADS"
          className="relative py-16 sm:py-24 px-4 sm:px-6 bg-white rounded-t-[1.5rem] sm:rounded-t-[2.25rem] border-t border-[#223668]/15 shadow-[0_-24px_65px_rgba(21,31,56,0.22)] overflow-hidden"
        >
        <div className="max-w-6xl mx-auto">
          <Motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="relative rounded-xl bg-[#f5f6fa] border border-[#223668]/15 overflow-hidden p-5 sm:p-10"
          >
            <CornerFiligree className="absolute top-2.5 left-2.5 opacity-80" />
            <CornerFiligree className="absolute top-2.5 right-2.5 rotate-90 opacity-80" />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
              <div className="lg:col-span-6">
                <div className="relative aspect-[16/10] rounded-lg overflow-hidden border border-[#223668]/20 bg-[#151f38]">
                  <Motion.img
                    style={!prefersReducedMotion ? { scale: mobileBgScale } : undefined}
                    src="/assets/sunstone-fest/gateway-celebration.jpg"
                    alt="CROSSROADS 2027 Celebration at Hi-Tech Institute of Engineering & Technology Ghaziabad"
                    loading="lazy"
                    className="w-full h-full object-cover will-change-transform"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#151f38]/75 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded bg-white/95 border border-[#223668]/15 text-[10px] font-bold tracking-[0.14em] uppercase text-[#223668]">
                    CROSSROADS 2027 // HIET GHAZIABAD
                  </span>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="mb-2">
                  <GhostTypeText
                    text="STORY // "
                    completions={[
                      '20+ YEARS OF HIET LEGACY',
                      '17 ANNUAL EVENTS',
                      'HIET GHAZIABAD',
                    ]}
                    className="text-[10px] uppercase tracking-[0.18em] text-[#c88c32] font-bold"
                    accentColor="#223668"
                  />
                </div>
                <h2 className="lc-font-display text-2xl sm:text-4xl font-extrabold text-[#0d0d0d] mb-4">
                  What is <span className="text-[#c88c32]">CROSSROADS 2027?</span>
                </h2>
                <p className="text-sm sm:text-base text-[#222222] leading-relaxed mb-4">
                  CROSSROADS 2027 is hosted by Hi-Tech Institute of Engineering &amp; Technology
                  Ghaziabad (HIET). Over 20+ years of institutional legacy come alive across 17
                  vibrant innovation and cultural events.
                </p>
                <p className="text-sm sm:text-base text-[#6e6e6e] leading-relaxed mb-4">
                  CROSSROADS is built to champion campus innovation, student culture, performing
                  arts, creative storytelling, and unforgettable stage energy.
                </p>
                <p className="text-xs sm:text-sm text-[#6e6e6e] leading-relaxed mb-6">
                  From Project Exhibition, Coding, Robotics, and E-Sports to Reel Making, Rangoli,
                  rock bands, fashion runway, treasure hunt, and Celebrity Night, every student
                  finds a spotlight.
                </p>

                <blockquote className="p-5 rounded-lg bg-white border border-[#223668]/15 shadow-xs">
                  <Quote size={18} className="text-[#c88c32] mb-2" />
                  <p className="lc-font-heading text-base font-bold text-[#223668] leading-snug">
                    &ldquo;CROSSROADS 2027 is where talent takes center stage, friendships form across
                    campuses, and every moment becomes a memory.&rdquo;
                  </p>
                  <footer className="mt-2.5">
                    <a
                      href="https://www.google.com/maps/search/?api=1&query=Hi-Tech+Institute+of+Engineering+%26+Technology+Ghaziabad"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs sm:text-sm uppercase tracking-[0.12em] text-[#c88c32] hover:text-[#223668] font-bold underline decoration-[#c88c32]/40 transition-colors inline-block"
                    >
                      Hi-Tech Institute of Engineering &amp; Technology Ghaziabad ↗
                    </a>
                  </footer>
                </blockquote>
              </div>
            </div>
          </Motion.div>
        </div>
      </section>
      </div>
    );
  }

  return (
    <div key="journey-desktop" className="relative w-full" style={{ zIndex: 20 }}>
      <section
        ref={sectionRef}
        aria-label="Scroll-Controlled CROSSROADS 2027 Journey & Origin"
        className="relative min-h-[100dvh] w-full overflow-hidden flex items-center ss-navy-section text-white rounded-t-[2.25rem] border-t border-white/25 shadow-[0_-28px_80px_rgba(10,16,32,0.55)]"
      >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[3px] z-30 bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#0077be]"
      />

      {/* Distant Atmospheric Campus Backdrop */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <img
          ref={bgImgRef}
          src="/assets/sunstone-fest/gateway-celebration.jpg"
          alt="CROSSROADS 2027 Campus Atmosphere"
          loading="lazy"
          className="w-full h-full object-cover object-center opacity-32 will-change-transform"
        />
      </div>

      {/* Real-Time Scrubbed 3D Camera Pathway Canvas */}
      {webGLOk && (
        <div className="absolute inset-0 z-[1] pointer-events-none">
          <SceneErrorBoundary onError={() => setWebGLOk(false)}>
            <Suspense fallback={null}>
              <JungleScene
                progressRef={progressRef}
                reducedMotion={!!prefersReducedMotion}
                onWebGLError={() => setWebGLOk(false)}
              />
            </Suspense>
          </SceneErrorBoundary>
        </div>
      )}

      {/* Subtle Parting Silhouette Depth */}
      <div
        ref={leftLeafRef}
        aria-hidden="true"
        className="absolute bottom-0 left-0 w-72 xl:w-96 z-[2] opacity-18 pointer-events-none will-change-transform"
      >
        <JungleFoliageLeft className="w-full h-auto" />
      </div>
      <div
        ref={rightLeafRef}
        aria-hidden="true"
        className="absolute bottom-0 right-0 w-72 xl:w-96 z-[2] opacity-18 pointer-events-none will-change-transform"
      >
        <JungleFoliageRight className="w-full h-auto" />
      </div>

      <div
        aria-hidden="true"
        className="absolute inset-0 z-[3] pointer-events-none bg-[radial-gradient(214.2%_217.67%_at_14.44%_13.61%,rgba(34,54,104,0.8)_0%,rgba(22,32,58,0.9)_72%,rgba(21,31,56,0.97)_100%)]"
      />
      <div className="absolute inset-0 z-[3] pointer-events-none">
        <FloatingParticles density="normal" />
      </div>

      {/* Scroll-Driven Origin Storytelling HUD */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 lg:px-10 py-16">
        <div className="grid grid-cols-12 gap-8 items-center">
          <div className="col-span-7">
            <div className="rounded-xl bg-white border border-white/60 shadow-[0_24px_60px_rgba(10,18,38,0.34)] p-8 lg:p-10 relative overflow-hidden">
              <CornerFiligree className="absolute top-2.5 left-2.5 opacity-80" />
              <CornerFiligree className="absolute top-2.5 right-2.5 rotate-90 opacity-80" />

              <div className="flex items-center justify-between gap-4 mb-3">
                <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#223668] font-bold">
                  <Compass size={13} className="text-[#c88c32]" />
                  <span>THE STORY // CHAPTER 0{phase + 1} OF 03</span>
                </span>
                <span className="text-[10px] uppercase tracking-[0.16em] text-[#c88c32] font-bold">
                  {phase === 0 ? 'CAMPUS HERITAGE' : phase === 1 ? 'HIET GHAZIABAD' : 'TWO-DAY CELEBRATION'}
                </span>
              </div>

              <div className="mb-3">
                <GhostTypeText
                  text="FEST CHRONICLE // "
                  completions={[
                    '20+ YEARS OF HIET LEGACY',
                    '17 ANNUAL EVENTS',
                    'INNOVATION, CULTURE & ARTISTRY',
                    'HIET GHAZIABAD',
                  ]}
                  className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#223668]"
                  accentColor="#c88c32"
                />
              </div>

              <h2 className="lc-font-display text-3xl lg:text-5xl font-extrabold text-[#0d0d0d] leading-tight mb-4">
                What is <span className="text-[#c88c32]">CROSSROADS 2027?</span>
              </h2>
              <TempleDivider className="justify-start my-3" />

              <div className="space-y-4 text-sm lg:text-base text-[#222222]/85 leading-relaxed">
                <p className={`transition-opacity duration-500 ${phase >= 0 ? 'opacity-100' : 'opacity-45'}`}>
                  CROSSROADS 2027 is hosted by Hi-Tech Institute of Engineering &amp; Technology
                  Ghaziabad (HIET) — celebrating 20+ years of vibrant campus heritage across 17
                  events.
                </p>

                <p
                  className={`transition-all duration-500 ${phase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-40 translate-y-1'
                    }`}
                >
                  Built to champion campus innovation, student expression, artistic flair, teamwork,
                  and joyful energy, CROSSROADS unites technocrats, performers, creators, and
                  innovators across 100+ campuses.
                </p>

                <p
                  className={`transition-all duration-500 text-[#6e6e6e] ${phase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-35 translate-y-1'
                    }`}
                >
                  Starting with Project Exhibition, Coding, Robotics &amp; E-Sports alongside Reel
                  Making and Rangoli right through Celebrity Night, every stage welcomes your best
                  moment.
                </p>
              </div>
            </div>
          </div>

          <div className="col-span-5 space-y-5">
            <div
              className={`rounded-xl bg-white border border-white/60 shadow-2xl p-7 lg:p-8 relative transition-all duration-500 ${phase >= 1 ? 'opacity-100 scale-100' : 'opacity-80 scale-[0.98]'
                }`}
            >
              <CornerFiligree className="absolute bottom-2 right-2 rotate-180 opacity-80" />
              <Quote size={24} className="text-[#c88c32] mb-3" />
              <p className="lc-font-heading text-lg lg:text-xl font-bold text-[#223668] leading-snug mb-4">
                &ldquo;CROSSROADS 2027 is where talent takes center stage, friendships form across
                campuses, and every moment becomes a memory.&rdquo;
              </p>
              <div className="h-[2px] w-16 bg-[#c88c32] mb-3" />
              <a
                href="https://www.google.com/maps/search/?api=1&query=Hi-Tech+Institute+of+Engineering+%26+Technology+Ghaziabad"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm uppercase tracking-[0.12em] text-[#c88c32] hover:text-[#223668] font-bold underline decoration-[#c88c32]/40 block transition-colors"
              >
                Hi-Tech Institute of Engineering &amp; Technology Ghaziabad ↗
              </a>
            </div>

            <div className="flex items-center justify-between gap-4 px-5 py-3.5 rounded-lg bg-white/12 border border-white/25 backdrop-blur-md">
              <div className="flex items-center gap-2">
                {[0, 1, 2].map((step) => (
                  <span
                    key={step}
                    className={`h-1.5 rounded-full transition-all duration-300 ${phase >= step ? 'w-7 bg-[#dec8a0]' : 'w-3 bg-white/30'
                      }`}
                  />
                ))}
                <span className="ml-2 text-[10px] uppercase tracking-[0.16em] text-white/85 font-semibold">
                  SCROLL THROUGH THE STORY
                </span>
              </div>

              <button
                type="button"
                onClick={jumpPastJourney}
                className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#dec8a0] hover:text-white cursor-pointer"
              >
                <span>Skip</span>
                <ArrowDown size={12} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
    </div>
  );
}
