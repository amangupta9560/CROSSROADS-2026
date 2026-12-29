import { Component, Suspense, lazy, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import { Award, Box, Gift, Radar, Sparkles, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import FloatingParticles from './FloatingParticles.jsx';
import { CornerFiligree, TempleDivider } from './OrnamentDivider.jsx';
import { BlurText, CircularTextRing, ShinyText } from './ReactBitsMotion.jsx';

gsap.registerPlugin(ScrollTrigger);

const RelicCanvas = lazy(() => import('./TreasureRelicCanvas.jsx'));

class RelicErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

const VAULT_PHASES = [
  {
    code: '01',
    name: 'GRAND PRIZE POOL',
    leftPlaque: {
      eyebrow: 'UP TO ₹3 LAKH IN CASH PRIZES',
      value: '₹3 LAKH+',
      title: 'Grand Prize Pool',
      detail: 'Up to ₹3 Lakh in cash prizes & awards distributed across all 17 innovation, coding, E-Sports, and cultural events.',
    },
    rightPlaque: {
      eyebrow: 'CHAMPION HONORS',
      value: 'GOLD & SILVER',
      title: 'Trophies & Medals',
      detail: 'Prestigious commemorative rolling trophies awarded to top-performing participants and teams.',
    },
  },
  {
    code: '02',
    name: 'OFFICIAL CREDENTIALS',
    leftPlaque: {
      eyebrow: 'VERIFIED RECOGNITION',
      value: 'ACADEMIC EXCELLENCE',
      title: 'Official Certificates',
      detail: 'Honoring academic excellence with verifiable certificates for all attending participants and winning squads.',
    },
    rightPlaque: {
      eyebrow: '17 ANNUAL EVENTS',
      value: 'TECH & CULTURAL',
      title: 'Campus-Wide Spotlight',
      detail: 'Showcase your talent across coding, robotics, E-Sports, dance, rock band, nukkad-natak, rangoli & fashion show.',
    },
  },
  {
    code: '03',
    name: 'PARTICIPANT PERKS',
    leftPlaque: {
      eyebrow: 'PARTNER GIFTS',
      value: 'EXCLUSIVE',
      title: 'Goodies & Badges',
      detail: 'Limited-edition CROSSROADS 2k27 badges, exclusive goodies, and fest keepsakes.',
    },
    rightPlaque: {
      eyebrow: 'FREE ENTRY',
      value: '100% FREE',
      title: 'Reserve Your Slot',
      detail: 'Zero registration fee for inter-college students. Register before February 10, 2027.',
    },
  },
];

export default function PrizeShowcase() {
  const prefersReducedMotion = useReducedMotion();
  const [inspect3D, setInspect3D] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanVerified, setScanVerified] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [phaseIdx, setPhaseIdx] = useState(0);

  const sectionRef = useRef(null);
  const tabletRef = useRef(null);
  const leftCardRef = useRef(null);
  const rightCardRef = useRef(null);
  const orbitHorizonRef = useRef(null);
  const scrollTriggerRef = useRef(null);
  const scanTimerRef = useRef(null);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
    };
  }, []);

  const triggerScan = () => {
    if (scanning) return;
    setScanning(true);
    setScanVerified(false);
    if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
    scanTimerRef.current = window.setTimeout(() => {
      setScanning(false);
      setScanVerified(true);
      scanTimerRef.current = window.setTimeout(() => setScanVerified(false), 3200);
    }, 1150);
  };

  // Desktop 3D Fold-In & Pinned Circular Orbital Bounty Vault (01 -> 03)
  useEffect(() => {
    if (prefersReducedMotion || !isDesktop || !sectionRef.current) return undefined;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      if (tabletRef.current) {
        gsap.fromTo(
          tabletRef.current,
          { rotateX: 10, scale: 0.92, y: 36 },
          {
            rotateX: 0,
            scale: 1,
            y: 0,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 88%',
              end: 'top 12%',
              scrub: 0.6,
              refreshPriority: 1,
            },
          }
        );
      }

      const st = ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top top',
        end: '+=1500',
        pin: true,
        scrub: 0.55,
        anticipatePin: 1,
        refreshPriority: 1,
        onUpdate: (self) => {
          const p = self.progress;
          const idx = Math.min(VAULT_PHASES.length - 1, Math.floor(p * VAULT_PHASES.length));
          setPhaseIdx((prev) => (prev !== idx ? idx : prev));

          // Circular orbital arc motion driven by scroll progress
          if (leftCardRef.current && rightCardRef.current) {
            const angle = p * Math.PI * 2;
            const orbX = Math.cos(angle) * 6;
            const orbY = Math.sin(angle) * 14;
            leftCardRef.current.style.transform = `perspective(900px) rotateY(${10 - Math.sin(angle) * 4}deg) translate3d(${orbX}px, ${-orbY}px, 0)`;
            rightCardRef.current.style.transform = `perspective(900px) rotateY(${-10 + Math.sin(angle) * 4}deg) translate3d(${-orbX}px, ${orbY}px, 0)`;
          }

          if (orbitHorizonRef.current) {
            orbitHorizonRef.current.style.transform = `rotate(${p * 180}deg)`;
          }
        },
      });

      scrollTriggerRef.current = st;
    });

    return () => {
      scrollTriggerRef.current = null;
      mm.revert();
    };
  }, [prefersReducedMotion, isDesktop]);

  const jumpToPhase = (idx) => {
    const st = scrollTriggerRef.current;
    if (st && isDesktop && !prefersReducedMotion) {
      const fraction = (idx + 0.18) / VAULT_PHASES.length;
      const targetY = st.start + (st.end - st.start) * Math.min(0.96, Math.max(0.02, fraction));
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    } else {
      setPhaseIdx(idx);
    }
  };

  const rewards = [
    { icon: Award, label: 'Official Certificates' },
    { icon: Trophy, label: 'Trophies & Medals' },
    { icon: Gift, label: 'Goodies & Badges' },
  ];

  const staticChestView = (
    <div className="relative w-full h-full bg-[#06293e]">
      <img
        src="/assets/sunstone-fest/prize-trophy.png"
        alt="CROSSROADS 2k27 Grand Prize Pool Trophies & Honors"
        loading="lazy"
        className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#06293e]/65 via-transparent to-transparent pointer-events-none"
      />
    </div>
  );

  const activePhase = VAULT_PHASES[phaseIdx] || VAULT_PHASES[0];

  // Mobile / Tablet Responsive Vault with Smooth Interactive Phase Switcher & Scan Sweep
  if (!isDesktop || prefersReducedMotion) {
    return (
      <div key="prize-mobile" className="relative w-full">
        <section
          id="vault"
          aria-label="Grand Prize Pool Showcase"
          className="relative z-10 py-16 sm:py-24 px-4 sm:px-6 ss-ocean-section ss-ocean border-t border-white/15 overflow-hidden"
        >
          <FloatingParticles density="sparse" />
          <div className="relative max-w-4xl mx-auto">
            <Motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="relative rounded-xl bg-white border border-white/60 shadow-[0_24px_60px_rgba(6,41,62,0.4)] overflow-hidden p-5 sm:p-8"
            >
              <CornerFiligree className="absolute top-2.5 left-2.5 opacity-80" />
              <CornerFiligree className="absolute top-2.5 right-2.5 rotate-90 opacity-80" />

              {/* Holographic Scan Sweep */}
              <AnimatePresence>
                {scanning && (
                  <Motion.div
                    initial={{ x: '-100%' }}
                    animate={{ x: '200%' }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.05, ease: 'easeInOut' }}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 w-1/3 z-30 bg-gradient-to-r from-transparent via-[#0077be]/25 to-transparent border-r-2 border-[#c88c32]"
                  />
                )}
              </AnimatePresence>

              <div className="text-center mb-6">
                <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#f5f6fa] border border-[#223668]/15 text-[#223668] text-[10px] sm:text-[11px] uppercase tracking-[0.2em] font-bold mb-3">
                  <Trophy size={13} className="text-[#c88c32]" />
                  <span>CROSSROADS 2k27 Awards</span>
                </span>
                <h2 className="lc-font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0d0d0d]">
                  GRAND <ShinyText className="text-[#c88c32]">PRIZE POOL</ShinyText>
                </h2>
                <p className="lc-font-heading mt-2 text-lg sm:text-xl font-extrabold tracking-[0.08em] text-[#223668]">
                  UP TO ₹3 LAKH+ IN CASH PRIZES
                </p>
                <TempleDivider className="my-3.5" />
              </div>

              <div className="group relative aspect-[4/3] rounded-lg overflow-hidden border border-[#223668]/15 bg-[#06293e] mb-5">
                {inspect3D ? (
                  <RelicErrorBoundary fallback={staticChestView}>
                    <Suspense fallback={staticChestView}>
                      <RelicCanvas />
                    </Suspense>
                  </RelicErrorBoundary>
                ) : (
                  staticChestView
                )}
                <button
                  type="button"
                  onClick={() => setInspect3D((prev) => !prev)}
                  className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-white/95 border border-[#223668]/20 text-[#223668] text-[10px] font-bold uppercase tracking-[0.12em] shadow-md cursor-pointer"
                >
                  <Box size={13} className="text-[#c88c32]" />
                  <span>{inspect3D ? 'View Artwork' : 'Inspect 3D Trophy'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pb-3 mb-3">
                {VAULT_PHASES.map((phase, idx) => (
                  <button
                    key={phase.code}
                    type="button"
                    onClick={() => setPhaseIdx(idx)}
                    className={`shrink-0 px-3 py-1.5 rounded-full border text-[10px] font-bold tracking-[0.1em] uppercase transition-all cursor-pointer ${
                      idx === phaseIdx
                        ? 'bg-[#223668] text-white border-[#223668]'
                        : 'bg-[#f5f6fa] border-[#0d0d0d]/12 text-[#22366a]'
                    }`}
                  >
                    {phase.code} · {phase.name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={triggerScan}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f2e8d9] border border-[#c88c32]/40 text-[#9c691b] text-[10px] font-bold uppercase tracking-[0.1em] cursor-pointer"
                >
                  <Radar size={12} className={scanning ? 'animate-spin' : ''} />
                  <span>{scanVerified ? 'Verified' : 'Scan Rewards'}</span>
                </button>
              </div>

              <AnimatePresence mode="wait">
                <Motion.div
                  key={activePhase.code}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5"
                >
                  {[activePhase.leftPlaque, activePhase.rightPlaque].map((plaque) => (
                    <div
                      key={plaque.title}
                      className="rounded-lg bg-[#f5f6fa] border border-[#223668]/15 p-4 text-left"
                    >
                      <span className="block text-[9px] tracking-[0.18em] uppercase text-[#c88c32] font-bold mb-1">
                        {plaque.eyebrow}
                      </span>
                      <div className="lc-font-display text-[#223668] text-xl font-black mb-1">
                        {plaque.value}
                      </div>
                      <h3 className="lc-font-heading text-xs font-bold text-[#0d0d0d] mb-1">
                        {plaque.title}
                      </h3>
                      <p className="text-xs text-[#6e6e6e] leading-relaxed">{plaque.detail}</p>
                    </div>
                  ))}
                </Motion.div>
              </AnimatePresence>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-6">
                {rewards.map((reward) => {
                  const Icon = reward.icon;
                  return (
                    <div
                      key={reward.label}
                      className="flex items-center justify-center gap-2 px-3 py-2.5 rounded bg-[#f5f6fa] border border-[#0d0d0d]/10 text-[#223668] text-xs font-bold"
                    >
                      <Icon size={15} className="text-[#c88c32]" />
                      <span>{reward.label}</span>
                    </div>
                  );
                })}
              </div>

              <div className="text-center">
                <Link
                  to="/register"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded bg-[#c88c32] hover:bg-[#b57b28] text-white lc-font-heading font-bold text-xs sm:text-sm uppercase tracking-[0.14em] shadow-lg transition-all cursor-pointer"
                >
                  <Sparkles size={16} className="text-[#f2e8d9]" />
                  <span>REGISTER NOW FOR FREE</span>
                </Link>
              </div>
            </Motion.div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div key="prize-desktop" className="relative w-full">
      <section
        id="vault"
        ref={sectionRef}
        aria-label="Grand Prize Pool Showcase"
        className="relative z-10 min-h-[100dvh] w-full flex flex-col justify-center py-20 px-6 lg:px-10 ss-ocean-section ss-ocean border-t border-white/15 overflow-hidden"
        style={{ perspective: '1200px' }}
      >
        <FloatingParticles density="sparse" />

        {/* Circular Rotating Ring Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 opacity-[0.12]"
        >
          <CircularTextRing
            text="UP TO ₹3 LAKH PRIZE POOL • TROPHIES • CERTIFICATES • "
            sizeClass="w-80 h-80"
            textColor="#70cbff"
            ringColor="#dec8a0"
            baseSpeed={7}
            direction={-1}
          />
        </div>

        <div
          aria-hidden="true"
          className="lc-watermark-text absolute top-14 left-1/2 -translate-x-1/2 text-[9vw] whitespace-nowrap font-black uppercase leading-none"
          style={{ color: 'rgba(112, 203, 255, 0.08)' }}
        >
          GRAND PRIZE POOL
        </div>

        <div
          ref={tabletRef}
          className="relative z-10 max-w-7xl w-full mx-auto rounded-xl bg-white border border-white/60 overflow-hidden p-7 lg:p-10 shadow-[0_32px_80px_rgba(6,41,62,0.45)]"
        >
          <CornerFiligree className="absolute top-3 left-3 opacity-80" />
          <CornerFiligree className="absolute top-3 right-3 rotate-90 opacity-80" />
          <CornerFiligree className="absolute bottom-3 left-3 -rotate-90 opacity-80" />
          <CornerFiligree className="absolute bottom-3 right-3 rotate-180 opacity-80" />

          {/* Hacknovate-inspired Radar Scan Laser Sweep */}
          <AnimatePresence>
            {scanning && (
              <Motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '220%' }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.1, ease: 'easeInOut' }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 w-1/3 z-30 bg-gradient-to-r from-transparent via-[#0077be]/20 to-transparent border-r-2 border-[#c88c32]"
              />
            )}
          </AnimatePresence>

          {/* Circular Orbital Horizon Ring Behind Stage */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 bottom-[-260px] -translate-x-1/2 w-[620px] h-[620px] opacity-25"
          >
            <div ref={orbitHorizonRef} className="w-full h-full will-change-transform">
              <svg viewBox="0 0 400 400" fill="none" className="w-full h-full">
                <circle
                  cx="200"
                  cy="200"
                  r="192"
                  stroke="#0077be"
                  strokeWidth="1.5"
                  strokeDasharray="10 8"
                />
                <circle cx="200" cy="200" r="165" stroke="#c88c32" strokeWidth="1" strokeOpacity="0.65" />
                <circle cx="200" cy="8" r="5" fill="#c88c32" />
                <circle cx="392" cy="200" r="5" fill="#0077be" />
                <circle cx="200" cy="392" r="5" fill="#223668" />
                <circle cx="8" cy="200" r="5" fill="#c88c32" />
              </svg>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between gap-4 pb-5 mb-6 border-b border-[#0d0d0d]/10">
            <div>
              <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-[#c88c32] font-bold mb-1">
                <Trophy size={12} className="text-[#c88c32]" />
                <span>
                  ORBIT // {activePhase.code} OF 03 • {activePhase.name}
                </span>
                {scanVerified && (
                  <span className="ml-2 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-300 text-emerald-700 font-mono text-[9px]">
                    POOL VERIFIED: ₹3,00,000+
                  </span>
                )}
              </span>
              <h2 className="lc-font-display text-3xl lg:text-4xl font-extrabold tracking-tight text-[#0d0d0d]">
                <BlurText text="WIN BIG AT CROSSROADS —" wordClassName="text-[#0d0d0d]" />{' '}
                <ShinyText className="text-[#c88c32]">UP TO ₹3 LAKH IN CASH PRIZES</ShinyText>
              </h2>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={triggerScan}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded bg-[#f5f6fa] hover:bg-[#eef1f8] border border-[#223668]/20 text-[#223668] lc-font-heading font-bold text-xs uppercase tracking-[0.12em] transition-colors cursor-pointer"
              >
                <Radar size={14} className={`text-[#0077be] ${scanning ? 'animate-spin' : ''}`} />
                <span>{scanning ? 'Scanning...' : 'Scan Rewards'}</span>
              </button>

              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded bg-[#c88c32] hover:bg-[#b57b28] text-white lc-font-heading font-bold text-xs uppercase tracking-[0.14em] shadow-md transition-all cursor-pointer"
              >
                <Sparkles size={15} className="text-[#f2e8d9]" />
                <span>REGISTER NOW FOR FREE</span>
              </Link>
            </div>
          </div>

          {/* 3-Column 3D Orbital Stage with Tether Stalks */}
          <div className="relative z-10 grid grid-cols-12 gap-6 items-center">
            <div className="col-span-3 relative">
              <div
                ref={leftCardRef}
                style={{ transform: 'perspective(900px) rotateY(10deg)' }}
                className="relative rounded-lg bg-[#f5f6fa] border border-[#223668]/15 p-6 shadow-[4px_4px_16px_rgba(34,54,104,0.08)] transition-transform duration-150 min-h-[210px] flex flex-col justify-center"
              >
                <AnimatePresence mode="wait">
                  <Motion.div
                    key={activePhase.leftPlaque.title}
                    initial={{ opacity: 0, y: 12, filter: 'blur(3px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, y: -12, filter: 'blur(3px)' }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <span className="block text-[10px] tracking-[0.18em] uppercase text-[#c88c32] font-bold mb-2">
                      {activePhase.leftPlaque.eyebrow}
                    </span>
                    <div className="lc-font-display text-[#223668] text-2xl xl:text-3xl font-black mb-2">
                      {activePhase.leftPlaque.value}
                    </div>
                    <h3 className="lc-font-heading text-sm font-bold text-[#0d0d0d] mb-2">
                      {activePhase.leftPlaque.title}
                    </h3>
                    <p className="text-xs text-[#6e6e6e] leading-relaxed">
                      {activePhase.leftPlaque.detail}
                    </p>
                  </Motion.div>
                </AnimatePresence>
              </div>
              {/* Orbital Tether Stalk */}
              <div aria-hidden="true" className="hidden lg:flex flex-col items-center mt-1 opacity-60">
                <span className="w-px h-6 bg-gradient-to-b from-[#c88c32] to-transparent" />
                <span className="w-2 h-2 rounded-full bg-[#c88c32]" />
              </div>
            </div>

            <div className="col-span-6">
              <div className="group relative aspect-[16/10] rounded-lg overflow-hidden border border-[#223668]/20 bg-[#06293e] shadow-[0_20px_50px_-10px_rgba(23,107,155,0.28)]">
                {inspect3D ? (
                  <RelicErrorBoundary fallback={staticChestView}>
                    <Suspense fallback={staticChestView}>
                      <RelicCanvas />
                    </Suspense>
                  </RelicErrorBoundary>
                ) : (
                  staticChestView
                )}

                <button
                  type="button"
                  onClick={() => setInspect3D((prev) => !prev)}
                  className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-white/95 border border-[#223668]/20 hover:border-[#c88c32] text-[#223668] text-[10px] font-bold uppercase tracking-[0.12em] shadow-sm transition-colors cursor-pointer"
                >
                  <Box size={13} className="text-[#c88c32]" />
                  <span>{inspect3D ? 'View Artwork' : 'Inspect 3D Trophy'}</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 mt-4">
                {rewards.map((reward) => {
                  const Icon = reward.icon;
                  return (
                    <div
                      key={reward.label}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded bg-[#f5f6fa] border border-[#0d0d0d]/10 text-[#223668] text-[11px] font-bold text-center"
                    >
                      <Icon size={14} className="text-[#c88c32] shrink-0" />
                      <span className="whitespace-nowrap">{reward.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="col-span-3 relative">
              <div
                ref={rightCardRef}
                style={{ transform: 'perspective(900px) rotateY(-10deg)' }}
                className="relative rounded-lg bg-[#f5f6fa] border border-[#223668]/15 p-6 shadow-[4px_4px_16px_rgba(34,54,104,0.08)] transition-transform duration-150 min-h-[210px] flex flex-col justify-center"
              >
                <AnimatePresence mode="wait">
                  <Motion.div
                    key={activePhase.rightPlaque.title}
                    initial={{ opacity: 0, y: 12, filter: 'blur(3px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, y: -12, filter: 'blur(3px)' }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <span className="block text-[10px] tracking-[0.18em] uppercase text-[#c88c32] font-bold mb-2">
                      {activePhase.rightPlaque.eyebrow}
                    </span>
                    <div className="lc-font-display text-[#223668] text-2xl xl:text-3xl font-black mb-2">
                      {activePhase.rightPlaque.value}
                    </div>
                    <h3 className="lc-font-heading text-sm font-bold text-[#0d0d0d] mb-2">
                      {activePhase.rightPlaque.title}
                    </h3>
                    <p className="text-xs text-[#6e6e6e] leading-relaxed">
                      {activePhase.rightPlaque.detail}
                    </p>
                  </Motion.div>
                </AnimatePresence>
              </div>
              {/* Orbital Tether Stalk */}
              <div aria-hidden="true" className="hidden lg:flex flex-col items-center mt-1 opacity-60">
                <span className="w-px h-6 bg-gradient-to-b from-[#0077be] to-transparent" />
                <span className="w-2 h-2 rounded-full bg-[#0077be]" />
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-4 pt-4 border-t border-[#0d0d0d]/10 flex items-center justify-center gap-4">
            {VAULT_PHASES.map((phase, idx) => {
              const active = idx === phaseIdx;
              return (
                <button
                  key={phase.code}
                  type="button"
                  onClick={() => jumpToPhase(idx)}
                  className={`px-4 py-2 rounded-full border text-[11px] font-bold tracking-[0.12em] uppercase transition-all cursor-pointer ${
                    active
                      ? 'bg-[#223668] border-[#223668] text-white shadow-md'
                      : 'bg-[#f5f6fa] border-[#0d0d0d]/10 text-[#6e6e6e] hover:text-[#223668]'
                  }`}
                >
                  {phase.code} · {phase.name}
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
