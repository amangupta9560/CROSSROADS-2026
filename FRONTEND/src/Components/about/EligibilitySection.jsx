import { useRef } from 'react';
import { motion as Motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import { participantCategories } from './aboutData.js';
import { CornerFiligree, TempleDivider } from '../home/OrnamentDivider.jsx';
import { ScrollStack, ScrollStackItem } from '../home/ReactBitsMotion.jsx';
import { AncientSunDisc } from './JungleCanopyVectors.jsx';

export default function EligibilitySection() {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const mapParallaxY = useTransform(scrollYProgress, [0, 1], [-28, 28]);

  return (
    <section
      ref={sectionRef}
      aria-label="Who Can Participate"
      className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8 bg-[#f5f6fa] border-t border-[#0d0d0d]/10 overflow-hidden"
    >
      {/* Subtle Parallax Grid Backdrop */}
      <Motion.div
        aria-hidden="true"
        style={!prefersReducedMotion ? { y: mapParallaxY } : undefined}
        className="absolute -inset-8 pointer-events-none opacity-45 will-change-transform"
      >
        <div
          className="w-full h-full"
          style={{
            backgroundImage:
              'radial-gradient(rgba(34, 54, 104, 0.08) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
      </Motion.div>

      <div className="relative z-10 max-w-7xl mx-auto">
        <Motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative rounded-xl bg-white border border-[#223668]/15 shadow-[0_18px_50px_rgba(34,54,104,0.08)] p-7 sm:p-10 lg:p-12 overflow-hidden"
        >
          <AncientSunDisc className="lc-animate-spin-slow absolute -right-20 -top-20 w-64 h-64 opacity-[0.06] text-[#223668]" />
          <CornerFiligree className="absolute top-3 left-3 opacity-80" />
          <CornerFiligree className="absolute top-3 right-3 rotate-90 opacity-80" />
          <CornerFiligree className="absolute bottom-3 left-3 -rotate-90 opacity-80" />
          <CornerFiligree className="absolute bottom-3 right-3 rotate-180 opacity-80" />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#f5f6fa] border border-[#223668]/15 text-[#223668] text-[10px] sm:text-[11px] uppercase tracking-[0.2em] font-bold mb-4">
              <ShieldCheck size={13} className="text-[#c88c32]" />
              <span>Open Eligibility // Technocrats, UG, PG &amp; Schools</span>
            </span>

            <h2 className="lc-font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#0d0d0d] mb-4">
              WHO CAN <span className="text-[#c88c32]">PARTICIPATE?</span>
            </h2>

            <TempleDivider className="justify-start my-3" />

            <p className="text-[#6e6e6e] text-base sm:text-lg leading-relaxed max-w-3xl mb-8">
              CROSSROADS 2k27 welcomes technocrats, undergraduate &amp; postgraduate scholars, and
              senior secondary school students across India — uniting 100+ campuses from code
              sprints to Celebrity Night.
            </p>

            <div className="h-[380px] sm:h-[420px] rounded-2xl bg-[#f5f6fa] border border-[#223668]/12 shadow-inner overflow-hidden">
              <ScrollStack
                useWindowScroll={false}
                itemDistance={36}
                itemStackDistance={14}
                stackPosition="12%"
                itemScale={0.04}
                baseScale={0.85}
                dimAmount={0.12}
                holdDistance={90}
                smoothScroll
              >
                {participantCategories.map((item, idx) => (
                  <ScrollStackItem
                    key={item.label}
                    itemClassName="!p-5 sm:!p-6 !rounded-xl bg-white border border-[#223668]/15"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5 text-[#223668] text-base sm:text-lg font-extrabold">
                        <span className="w-2.5 h-2.5 rotate-45 bg-[#c88c32] shrink-0" />
                        <span>{item.label}</span>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-[#c88c32] bg-[#f5f6fa] px-2.5 py-0.5 rounded border border-[#223668]/10">
                        0{idx + 1} / 0{participantCategories.length}
                      </span>
                    </div>
                    <p className="text-sm text-[#6e6e6e] leading-relaxed pl-5">
                      {item.desc}
                    </p>
                  </ScrollStackItem>
                ))}
              </ScrollStack>
            </div>
          </div>
        </Motion.div>
      </div>
    </section>
  );
}
