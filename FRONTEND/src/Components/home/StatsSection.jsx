import { useEffect, useRef, useState } from 'react';
import {
  motion as Motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { Compass, MapPin } from 'lucide-react';
import { expeditionStats } from './homeData.js';
import { CornerFiligree, TempleDivider } from './OrnamentDivider.jsx';
import { BlurText, ShinyText } from './ReactBitsMotion.jsx';

function AnimatedCounter({ target, prefix = '', suffix = '', formatComma = false, fallbackValue }) {
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(() =>
    prefersReducedMotion ? fallbackValue : `${prefix}0${suffix}`
  );
  const ref = useRef(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (prefersReducedMotion) return undefined;

    const node = ref.current;
    if (!node) return undefined;

    let rafId = 0;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || startedRef.current) return;
        startedRef.current = true;
        observer.disconnect();

        const duration = 1250;
        const start = performance.now();

        const step = (now) => {
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          const current = Math.max(0, Math.round(target * eased));
          const formatted = formatComma ? current.toLocaleString('en-US') : String(current);
          setDisplay(`${prefix}${formatted}${suffix}`);
          if (progress < 1) {
            rafId = window.requestAnimationFrame(step);
          } else {
            setDisplay(fallbackValue);
          }
        };

        rafId = window.requestAnimationFrame(step);
      },
      { threshold: 0.3 }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, [target, prefix, suffix, formatComma, fallbackValue, prefersReducedMotion]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefersReducedMotion ? fallbackValue : display}
    </span>
  );
}

const DECK_OFFSETS = [
  { x: 34, rotate: -6 },
  { x: 12, rotate: -2.5 },
  { x: -12, rotate: 2.5 },
  { x: -34, rotate: 6 },
];

function StatMonolith({ stat, idx }) {
  const cardRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const Icon = stat.icon;
  const deckStart = DECK_OFFSETS[idx] || { x: 0, rotate: 0 };

  const handleMove = (e) => {
    if (prefersReducedMotion || !cardRef.current || window.innerWidth < 768) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    cardRef.current.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <Motion.div
      ref={cardRef}
      onPointerMove={handleMove}
      initial={
        prefersReducedMotion
          ? false
          : {
              opacity: 0,
              y: 28,
              x: deckStart.x,
              rotate: deckStart.rotate,
              scale: 0.9,
            }
      }
      whileInView={{ opacity: 1, y: 0, x: 0, rotate: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        type: 'spring',
        stiffness: 150,
        damping: 18,
        delay: idx * 0.07,
      }}
      className="group relative rounded-lg bg-white border border-[#0d0d0d]/10 shadow-[4px_4px_12px_rgba(13,13,13,0.05)] p-4 sm:p-7 text-center overflow-hidden hover:border-[#223668]/35 hover:shadow-[0_14px_30px_rgba(34,54,104,0.1)] hover:-translate-y-1.5 transition-all duration-300 will-change-transform"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{
          background:
            'radial-gradient(240px circle at var(--mx, 50%) var(--my, 50%), rgba(200, 140, 50, 0.16), transparent 65%)',
        }}
      />

      <CornerFiligree className="absolute top-1.5 left-1.5 opacity-55 group-hover:opacity-100 transition-opacity" />
      <CornerFiligree className="absolute bottom-1.5 right-1.5 rotate-180 opacity-55 group-hover:opacity-100 transition-opacity" />

      <div className="relative w-12 h-12 rounded-md bg-[#f5f6fa] border border-[#223668]/15 flex items-center justify-center mx-auto mb-3.5 text-[#c88c32] group-hover:scale-105 group-hover:bg-[#223668] group-hover:text-white transition-all duration-300">
        <Icon size={22} />
      </div>

      <span className="relative block text-[9px] sm:text-[10px] tracking-[0.2em] uppercase text-[#c88c32] font-bold mb-1.5">
        {stat.rune}
      </span>

      <div className="relative lc-font-heading text-[#223668] text-2xl sm:text-5xl font-black tracking-tight leading-none mb-2">
        <AnimatedCounter
          target={stat.numericTarget}
          prefix={stat.prefix || ''}
          suffix={stat.suffix || ''}
          formatComma={stat.formatComma}
          fallbackValue={stat.value}
        />
      </div>

      <p className="relative text-[11px] sm:text-sm text-[#6e6e6e] font-semibold">{stat.label}</p>
    </Motion.div>
  );
}

export default function StatsSection() {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'center center'],
  });
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 26,
    mass: 0.4,
  });

  // Converging wing cards synced to scroll entrance
  const leftWingX = useTransform(smoothScroll, [0, 0.85], [-36, 0]);
  const rightWingX = useTransform(smoothScroll, [0, 0.85], [36, 0]);
  const watermarkScale = useTransform(smoothScroll, [0, 1], [0.92, 1.04]);

  return (
    <section
      ref={sectionRef}
      aria-label="Annual Fest Statistics"
      className="relative z-10 py-18 sm:py-26 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-white via-[#fcfaf5] to-[#f2e8d9] overflow-hidden"
    >
      <Motion.div
        aria-hidden="true"
        style={!prefersReducedMotion ? { scale: watermarkScale } : undefined}
        className="lc-watermark-text pointer-events-none select-none absolute top-8 left-1/2 -translate-x-1/2 text-[9vw] whitespace-nowrap font-black uppercase leading-none"
      >
        5000+ FOOTFALL
      </Motion.div>

      <div className="relative max-w-6xl mx-auto">
        <Motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-10 sm:mb-14"
        >
          <p className="inline-flex items-center gap-2 text-xs sm:text-sm uppercase tracking-[0.16em] text-[#223668] font-bold mb-3 bg-[#f5f6fa] border border-[#223668]/15 px-4 py-1.5 rounded-full">
            <MapPin size={14} className="text-[#c88c32] shrink-0" />
            <span>HI-TECH INSTITUTE OF ENGINEERING &amp; TECHNOLOGY GHAZIABAD</span>
          </p>

          <h2 className="lc-font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0d0d0d]">
            <BlurText text="THE SCALE OF" wordClassName="text-[#0d0d0d]" />{' '}
            <ShinyText className="text-[#c88c32]">CROSSROADS 2k27</ShinyText>
          </h2>
          <TempleDivider className="mt-4 mb-6" />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 max-w-4xl mx-auto text-left mb-10 sm:mb-12">
            <Motion.div
              style={!prefersReducedMotion ? { x: leftWingX } : undefined}
              className="rounded-lg bg-white border border-[#0d0d0d]/10 shadow-[4px_4px_12px_rgba(13,13,13,0.05)] p-5 sm:p-6 hover:border-[#223668]/30 transition-colors will-change-transform"
            >
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-[#223668] font-bold mb-2">
                <Compass size={13} className="text-[#c88c32]" />
                <span>ANNUAL FEST EXPERIENCE</span>
              </div>
              <p className="text-xs sm:text-sm text-[#222222]/85 leading-relaxed">
                CROSSROADS 2k27 unites 100+ campuses from Delhi-NCR and across India for two
                high-energy days of coding, robotics, E-Sports, live music, dance, drama, and fine
                arts.
              </p>
            </Motion.div>
            <Motion.div
              style={!prefersReducedMotion ? { x: rightWingX } : undefined}
              className="rounded-lg bg-white border border-[#0d0d0d]/10 shadow-[4px_4px_12px_rgba(13,13,13,0.05)] p-5 sm:p-6 hover:border-[#223668]/30 transition-colors will-change-transform"
            >
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-[#223668] font-bold mb-2">
                <Compass size={13} className="text-[#c88c32]" />
                <span>INTER-COLLEGE FEST EXCELLENCE</span>
              </div>
              <p className="text-xs sm:text-sm text-[#222222]/85 leading-relaxed">
                Hosted by Hi-Tech Institute of Engineering &amp; Technology Ghaziabad — offering
                free inter-college entry, verified certificates, and up to ₹3 Lakh+ in cash prizes.
              </p>
            </Motion.div>
          </div>
        </Motion.div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
          {expeditionStats.map((stat, idx) => (
            <StatMonolith key={stat.label} stat={stat} idx={idx} />
          ))}
        </div>
      </div>
    </section>
  );
}
