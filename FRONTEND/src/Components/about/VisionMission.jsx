import { useRef } from 'react';
import { motion as Motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Rocket, Users } from 'lucide-react';
import { CornerFiligree, TempleDivider } from '../home/OrnamentDivider.jsx';
import { AncientSunDisc } from './JungleCanopyVectors.jsx';
import GhostTypeText from './GhostTypeText.jsx';

function MonumentalPillarCard({
  icon,
  eyebrow,
  title,
  primaryText,
  secondaryText,
  delay = 0,
  parallaxY,
}) {
  const PillarIcon = icon;
  const cardRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const onMove = (e) => {
    if (prefersReducedMotion || !cardRef.current || window.innerWidth < 768) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    cardRef.current.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <Motion.div
      style={!prefersReducedMotion ? { y: parallaxY } : undefined}
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      className="h-full will-change-transform"
    >
      <div
        ref={cardRef}
        onPointerMove={onMove}
        className="group relative h-full rounded-xl bg-white border border-[#0d0d0d]/10 shadow-[4px_4px_16px_rgba(34,54,104,0.07)] p-7 sm:p-10 overflow-hidden hover:border-[#223668]/35 transition-colors duration-300"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          style={{
            background:
              'radial-gradient(340px circle at var(--mx, 50%) var(--my, 50%), rgba(200, 140, 50, 0.14), transparent 65%)',
          }}
        />

        <AncientSunDisc className="lc-animate-spin-slow absolute -right-14 -bottom-14 w-52 h-52 opacity-[0.06] text-[#223668] group-hover:opacity-[0.12] transition-opacity" />

        <CornerFiligree className="absolute top-2.5 left-2.5 opacity-75" />
        <CornerFiligree className="absolute top-2.5 right-2.5 rotate-90 opacity-75" />
        <CornerFiligree className="absolute bottom-2.5 left-2.5 -rotate-90 opacity-75" />
        <CornerFiligree className="absolute bottom-2.5 right-2.5 rotate-180 opacity-75" />

        <div className="relative z-10">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-13 h-13 rounded-md bg-[#223668] flex items-center justify-center text-[#dec8a0] group-hover:scale-105 transition-transform duration-300 shadow-sm">
              <PillarIcon size={24} />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#c88c32] font-bold block">
                {eyebrow}
              </span>
              <h3 className="lc-font-display text-2xl sm:text-3xl font-extrabold text-[#223668]">
                {title}
              </h3>
            </div>
          </div>

          <div className="h-[2px] w-20 bg-gradient-to-r from-[#c88c32] to-transparent mb-5" />

          <p className="text-[#0d0d0d] text-base sm:text-lg leading-relaxed mb-4 font-semibold">
            {primaryText}
          </p>
          <p className="text-[#6e6e6e] text-sm sm:text-base leading-relaxed">
            {secondaryText}
          </p>
        </div>
      </div>
    </Motion.div>
  );
}

export default function VisionMission() {
  const sectionRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const leftPillarY = useTransform(scrollYProgress, [0, 1], [24, -18]);
  const rightPillarY = useTransform(scrollYProgress, [0, 1], [44, -28]);

  return (
    <section
      ref={sectionRef}
      aria-label="Our Vision and Mission"
      className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8 bg-[#f5f6fa] border-t border-[#0d0d0d]/10 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto">
        <Motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-12 sm:mb-14"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-white border border-[#223668]/15 text-[#223668] text-[10px] sm:text-[11px] uppercase tracking-[0.2em] font-bold mb-4 shadow-xs">
            CROSSROADS 2k27 Pillars
          </span>
          <h2 className="lc-font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0d0d0d]">
            OUR <span className="text-[#c88c32]">VISION</span> &amp;{' '}
            <span className="text-[#c88c32]">MISSION</span>
          </h2>
          <TempleDivider className="my-3.5" />
          <GhostTypeText
            text="PURPOSE // "
            completions={[
              'CELEBRATE WITHOUT BARRIERS.',
              'FAIR & TRANSPARENT SHOWCASES.',
              'ZERO REGISTRATION COST.',
              '100+ CAMPUSES UNITED.',
            ]}
            className="text-xs uppercase tracking-[0.16em] font-bold text-[#223668]"
            accentColor="#c88c32"
          />
        </Motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          <MonumentalPillarCard
            icon={Rocket}
            eyebrow="North Star"
            title="Our Vision"
            primaryText="To cultivate a vibrant student ecosystem where technical innovation, cultural talent, artistic creativity, and leadership flourish together."
            secondaryText="We envision CROSSROADS 2k27 as the signature fest of Hi-Tech Institute of Engineering & Technology Ghaziabad, inspiring lifelong collaboration and campus pride."
            parallaxY={leftPillarY}
          />

          <MonumentalPillarCard
            icon={Users}
            eyebrow="Execution"
            title="Our Mission"
            primaryText="To deliver inclusive, energetic competitions and cultural stages backed by transparent judging, verifiable credentials, and zero registration fee."
            secondaryText="We bring 100+ campuses and schools together to celebrate coding, robotics, E-Sports, music, dance, drama, fine arts, and creative expression."
            delay={0.08}
            parallaxY={rightPillarY}
          />
        </div>
      </div>
    </section>
  );
}
