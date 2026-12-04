import { useRef } from 'react';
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
import {
  BlurText,
  CountUp,
  InstrumentDial,
  ProfileCard,
  ShinyText,
} from './ReactBitsMotion.jsx';

const DIAL_PROGRESS = [0.92, 0.84, 0.96, 0.78];

function StatMonolith({ stat, idx }) {
  const Icon = stat.icon;
  const progress = DIAL_PROGRESS[idx % DIAL_PROGRESS.length];

  return (
    <ProfileCard
      delay={idx * 0.08}
      maxTilt={7}
      glowColor="rgba(200, 140, 50, 0.22)"
      className="rounded-xl bg-white border border-[#0d0d0d]/10 shadow-[4px_6px_18px_rgba(13,13,13,0.05)] p-4 sm:p-7 text-center overflow-hidden hover:border-[#223668]/35 hover:shadow-[0_18px_36px_rgba(34,54,104,0.12)] transition-[border-color,box-shadow] duration-300"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#223668] opacity-55 group-hover:opacity-100 transition-opacity duration-300"
      />

      <CornerFiligree className="absolute top-1.5 left-1.5 opacity-55 group-hover:opacity-100 transition-opacity" />
      <CornerFiligree className="absolute bottom-1.5 right-1.5 rotate-180 opacity-55 group-hover:opacity-100 transition-opacity" />

      <div className="relative flex justify-center mx-auto mb-3.5">
        <InstrumentDial progress={progress} sizeClass="w-14 h-14 sm:w-16 sm:h-16">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#f5f6fa] border border-[#223668]/15 flex items-center justify-center text-[#c88c32] group-hover:scale-105 group-hover:bg-[#223668] group-hover:text-white transition-all duration-300 shadow-xs">
            <Icon size={20} />
          </div>
        </InstrumentDial>
      </div>

      <span className="relative block text-[9px] sm:text-[10px] tracking-[0.2em] uppercase text-[#c88c32] font-bold mb-1.5">
        {stat.rune}
      </span>

      <div className="relative lc-font-heading text-[#223668] text-2xl sm:text-5xl font-black tracking-tight leading-none mb-2">
        <CountUp
          to={stat.numericTarget}
          prefix={stat.prefix || ''}
          suffix={stat.suffix || ''}
          formatComma={Boolean(stat.formatComma)}
          fallback={stat.value}
        />
      </div>

      <p className="relative text-[11px] sm:text-sm text-[#6e6e6e] font-semibold">{stat.label}</p>
    </ProfileCard>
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
