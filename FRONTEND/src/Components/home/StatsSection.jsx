import { useEffect, useRef, useState } from 'react';
import { motion as Motion, useReducedMotion } from 'framer-motion';
import { Compass, MapPin } from 'lucide-react';
import { expeditionStats } from './homeData.js';
import { CornerFiligree, TempleDivider } from './OrnamentDivider.jsx';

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

function StatMonolith({ stat, idx }) {
  const cardRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const Icon = stat.icon;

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
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
      className="group relative rounded-lg bg-white border border-[#0d0d0d]/10 shadow-[4px_4px_12px_rgba(13,13,13,0.05)] p-4 sm:p-7 text-center overflow-hidden hover:border-[#223668]/35 hover:shadow-[0_14px_30px_rgba(34,54,104,0.1)] hover:-translate-y-1 transition-all duration-300"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{
          background:
            'radial-gradient(240px circle at var(--mx, 50%) var(--my, 50%), rgba(200, 140, 50, 0.14), transparent 65%)',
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
  return (
    <section
      id="scale"
      aria-label="Annual Fest Statistics"
      className="relative z-10 py-18 sm:py-28 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-white via-[#fcfaf5] to-[#f2e8d9] border-t border-[#0d0d0d]/10 overflow-hidden"
    >
      <div className="relative max-w-6xl mx-auto">
        <Motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-10 sm:mb-14"
        >
          <p className="inline-flex items-center gap-2 text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#223668] font-bold mb-3 bg-[#f5f6fa] border border-[#223668]/15 px-3.5 py-1 rounded-full">
            <MapPin size={12} className="text-[#c88c32] shrink-0" />
            <span>HIET GHAZIABAD · EDUCATIONAL PARTNER: SUNSTONE</span>
          </p>

          <h2 className="lc-font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0d0d0d]">
            THE SCALE OF <span className="text-[#c88c32]">CROSSROADS 2k27</span>
          </h2>
          <TempleDivider className="mt-4 mb-6" />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 max-w-4xl mx-auto text-left mb-10 sm:mb-12">
            <Motion.div
              initial={{ opacity: 0, x: -14 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-lg bg-white border border-[#0d0d0d]/10 shadow-[4px_4px_12px_rgba(13,13,13,0.05)] p-5 sm:p-6 hover:border-[#223668]/30 transition-colors"
            >
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-[#223668] font-bold mb-2">
                <Compass size={13} className="text-[#c88c32]" />
                <span>FLAGSHIP ANNUAL FEST EXPERIENCE</span>
              </div>
              <p className="text-xs sm:text-sm text-[#222222]/85 leading-relaxed">
                CROSSROADS 2k27 brings together students from across Delhi-NCR for two high-energy
                days of cultural showcases, live music, stage drama, fine arts, esports, and student
                innovation.
              </p>
            </Motion.div>
            <Motion.div
              initial={{ opacity: 0, x: 14 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-lg bg-white border border-[#0d0d0d]/10 shadow-[4px_4px_12px_rgba(13,13,13,0.05)] p-5 sm:p-6 hover:border-[#223668]/30 transition-colors"
            >
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-[#223668] font-bold mb-2">
                <Compass size={13} className="text-[#c88c32]" />
                <span>POWERED WITH SUNSTONE EXCELLENCE</span>
              </div>
              <p className="text-xs sm:text-sm text-[#222222]/85 leading-relaxed">
                Hosted by HI-TECH Institute of Engineering and Technology alongside Educational
                Partner Sunstone — offering free inter-college entry, verified certificates, and
                ₹1,00,000+ in prizes.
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
