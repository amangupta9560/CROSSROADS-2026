import { useRef } from 'react';
import { motion as Motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { aboutStats } from './aboutData.js';
import { CornerFiligree, TempleDivider } from '../home/OrnamentDivider.jsx';
import { CountUp, InstrumentDial, ProfileCard } from '../home/ReactBitsMotion.jsx';
import GhostTypeText from './GhostTypeText.jsx';

const ABOUT_DIAL_PROGRESS = [0.94, 0.88, 0.96, 0.82];

export default function StatsReveal() {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const evenY = useTransform(scrollYProgress, [0, 1], [18, -12]);
  const oddY = useTransform(scrollYProgress, [0, 1], [38, -22]);

  return (
    <section
      ref={sectionRef}
      aria-label="By The Numbers"
      className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-white via-[#fcfaf5] to-[#f2e8d9] border-t border-[#0d0d0d]/10 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto">
        <Motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-10"
        >
          <div>
            <span className="inline-block px-3.5 py-1 rounded-full bg-[#f5f6fa] border border-[#223668]/15 text-[#223668] text-[10px] sm:text-[11px] uppercase tracking-[0.2em] font-bold mb-3">
              Scale &amp; Highlights
            </span>
            <h2 className="lc-font-display text-3xl sm:text-5xl font-extrabold text-[#0d0d0d] tracking-tight mb-2">
              BY THE <span className="text-[#c88c32]">NUMBERS</span>
            </h2>
            <GhostTypeText
              text="CROSSROADS 2k27 METRICS // "
              completions={[
                '5,000 CAMPUS FOOTFALL',
                '17 ANNUAL EVENTS',
                '₹3 LAKH+ PRIZE POOL',
                '100+ CAMPUSES JOINING',
              ]}
              className="text-[11px] uppercase tracking-[0.16em] font-bold text-[#223668]"
              accentColor="#c88c32"
            />
          </div>

          <p className="text-[#6e6e6e] text-sm sm:text-base max-w-lg leading-relaxed">
            Celebrated across 17 CROSSROADS 2k27 events hosted at{' '}
            <a
              href="https://www.google.com/maps/search/?api=1&query=Hi-Tech+Institute+of+Engineering+%26+Technology+Ghaziabad"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#223668] text-base sm:text-lg font-extrabold hover:text-[#c88c32] underline decoration-[#c88c32]/50 transition-colors"
            >
              Hi-Tech Institute of Engineering &amp; Technology Ghaziabad
            </a>{' '}
            on 05 &amp; 06 Feb 2027.
          </p>
        </Motion.div>

        <TempleDivider className="mb-10" />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {aboutStats.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <Motion.div
                key={stat.label}
                style={!prefersReducedMotion ? { y: idx % 2 === 0 ? evenY : oddY } : undefined}
                className="will-change-transform"
              >
                <ProfileCard
                  maxTilt={7}
                  delay={idx * 0.08}
                  glowColor="rgba(200, 140, 50, 0.22)"
                  className="h-full rounded-xl bg-white border border-[#223668]/12 shadow-[4px_6px_18px_rgba(13,13,13,0.06)] p-5 sm:p-7 overflow-hidden hover:border-[#c88c32]/55 hover:shadow-[0_18px_38px_rgba(34,54,104,0.14)] transition-colors duration-300"
                >
                  <CornerFiligree className="top-1.5 left-1.5 opacity-55 group-hover:opacity-100 transition-opacity" />
                  <CornerFiligree className="bottom-1.5 right-1.5 rotate-180 opacity-55 group-hover:opacity-100 transition-opacity" />

                  <div className="flex items-center justify-between gap-2 mb-5">
                    <InstrumentDial
                      progress={ABOUT_DIAL_PROGRESS[idx % ABOUT_DIAL_PROGRESS.length]}
                      sizeClass="w-12 h-12 sm:w-14 sm:h-14"
                      strokeColor="#c88c32"
                    >
                      <div className="w-9 h-9 rounded-full bg-[#223668] flex items-center justify-center text-[#dec8a0] group-hover:scale-105 transition-transform">
                        <Icon size={17} />
                      </div>
                    </InstrumentDial>
                    <span className="text-[10px] tracking-[0.18em] font-bold text-[#c88c32] uppercase">
                      {stat.tag}
                    </span>
                  </div>

                  <div className="lc-font-display text-[#223668] text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-none mb-2">
                    <CountUp
                      to={stat.numericTarget}
                      prefix={stat.prefix}
                      suffix={stat.suffix}
                      formatComma={stat.formatComma}
                      fallback={stat.value}
                    />
                  </div>

                  <p className="text-xs sm:text-sm text-[#6e6e6e] font-semibold">{stat.label}</p>
                </ProfileCard>
              </Motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
