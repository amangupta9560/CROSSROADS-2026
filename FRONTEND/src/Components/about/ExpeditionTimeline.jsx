import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion as Motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Clock, Compass, MapPin } from 'lucide-react';
import { timelineMilestones } from './aboutData.js';
import { CornerFiligree, TempleDivider } from '../home/OrnamentDivider.jsx';

gsap.registerPlugin(ScrollTrigger);

export default function ExpeditionTimeline() {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef(null);
  const pathRef = useRef(null);
  const mobileLineRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const mapParallaxY = useTransform(scrollYProgress, [0, 1], [-24, 24]);

  useEffect(() => {
    if (prefersReducedMotion || !sectionRef.current) return undefined;

    const ctx = gsap.context(() => {
      if (pathRef.current) {
        const len = pathRef.current.getTotalLength();
        gsap.set(pathRef.current, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(pathRef.current, {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 72%',
            end: 'center center',
            scrub: 0.65,
            refreshPriority: 2,
          },
        });
      }

      if (mobileLineRef.current) {
        gsap.fromTo(
          mobileLineRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            transformOrigin: 'top center',
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 75%',
              end: 'bottom 65%',
              scrub: 0.6,
              refreshPriority: 2,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  return (
    <section
      ref={sectionRef}
      aria-label="The Fest Timeline"
      className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-[#f5f6fa] via-[#f9f7f2] to-[#f2e8d9] border-t border-[#0d0d0d]/10 overflow-hidden"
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
              'radial-gradient(rgba(200, 140, 50, 0.14) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
      </Motion.div>

      <div className="relative z-10 max-w-6xl mx-auto">
        <Motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-14"
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-[#223668]/15 text-[#223668] text-[10px] sm:text-[11px] uppercase tracking-[0.2em] font-bold mb-4 shadow-xs">
            <Compass size={13} className="text-[#c88c32]" />
            <span>Official 2k27 Key Dates</span>
          </span>
          <h2 className="lc-font-display text-3xl sm:text-5xl font-extrabold text-[#0d0d0d] tracking-tight">
            THE CROSSROADS 2k27 <span className="text-[#c88c32]">TIMELINE</span>
          </h2>
          <TempleDivider className="my-4" />
          <p className="inline-flex items-center gap-2 text-xs sm:text-sm md:text-base text-[#223668] tracking-[0.12em] uppercase font-bold">
            <Clock size={15} className="text-[#c88c32] shrink-0" />
            <a
              href="https://www.google.com/maps/search/?api=1&query=Hi-Tech+Institute+of+Engineering+%26+Technology+Ghaziabad"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#c88c32] underline decoration-[#c88c32]/50 transition-colors"
            >
              Hi-Tech Institute of Engineering &amp; Technology Ghaziabad ↗
            </a>
          </p>
        </Motion.div>

        <div className="hidden lg:block relative mb-4">
          <svg
            aria-hidden="true"
            viewBox="0 0 1000 120"
            fill="none"
            className="w-full h-24 overflow-visible"
            preserveAspectRatio="none"
          >
            <path
              d="M 110 60 C 260 15, 360 105, 500 60 C 640 15, 740 105, 890 60"
              stroke="rgba(34,54,104,0.18)"
              strokeWidth="2.5"
              strokeDasharray="8 8"
            />
            <path
              ref={pathRef}
              d="M 110 60 C 260 15, 360 105, 500 60 C 640 15, 740 105, 890 60"
              stroke="#c88c32"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div className="relative">
          <div className="lg:hidden absolute left-5 top-4 bottom-4 w-[2px] bg-[#223668]/20 pointer-events-none">
            <div ref={mobileLineRef} className="w-full h-full bg-gradient-to-b from-[#223668] to-[#c88c32]" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
            {timelineMilestones.map((m, idx) => (
              <Motion.div
                key={m.step}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: idx * 0.1, ease: [0.22, 1, 0.36, 1] }}
                className="relative pl-12 lg:pl-0"
              >
                <span
                  aria-hidden="true"
                  className="lg:hidden absolute left-[13px] top-7 w-4 h-4 rounded-full bg-white border-2 border-[#c88c32] shadow-sm"
                />

                <div className="relative rounded-xl bg-white border border-[#223668]/15 shadow-[4px_4px_16px_rgba(34,54,104,0.08)] p-6 sm:p-8 hover:border-[#c88c32] transition-colors h-full">
                  <CornerFiligree className="absolute top-2 left-2 opacity-65" />
                  <CornerFiligree className="absolute bottom-2 right-2 rotate-180 opacity-65" />

                  <div className="flex items-center justify-between gap-3 mb-4">
                    <span className="lc-font-heading px-3 py-1 rounded bg-[#223668] text-xs font-bold text-[#dec8a0] tracking-widest">
                      {m.step}
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.18em] text-[#c88c32] font-bold">
                      MILESTONE
                    </span>
                  </div>

                  <span className="block text-xs uppercase tracking-[0.16em] text-[#6e6e6e] font-bold mb-1.5">
                    {m.label}
                  </span>
                  <h3 className="lc-font-display text-[#223668] text-xl sm:text-2xl font-black mb-2">
                    {m.date}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#6e6e6e] flex items-center gap-1.5 font-medium">
                    <MapPin size={13} className="text-[#c88c32] shrink-0" />
                    <span>{m.detail}</span>
                  </p>
                </div>
              </Motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
