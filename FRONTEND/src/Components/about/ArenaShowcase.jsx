import { useRef, useState } from 'react';
import { AnimatePresence, motion as Motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Compass } from 'lucide-react';
import { eventTypes } from './aboutData.js';
import { CornerFiligree, TempleDivider } from '../home/OrnamentDivider.jsx';
import { Link } from 'react-router-dom';

export default function ArenaShowcase() {
  const [activeChamber, setActiveChamber] = useState(0);
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const chamberParallaxY = useTransform(scrollYProgress, [0, 1], [18, -18]);
  const current = eventTypes[activeChamber] || eventTypes[0];

  return (
    <section
      ref={sectionRef}
      aria-label="Events and Domains"
      className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8 ss-ocean-section ss-ocean overflow-hidden"
    >
      <div className="max-w-7xl mx-auto">
        <Motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10"
        >
          <div>
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/12 border border-[#70cbff]/35 text-[#70cbff] text-[10px] sm:text-[11px] uppercase tracking-[0.2em] font-bold mb-3">
              <Compass size={12} className="text-[#dec8a0]" />
              <span>Schedule-Aligned Categories</span>
            </span>
            <h2 className="lc-font-display text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
              EVENTS &amp; <span className="text-[#dec8a0]">TRACKS</span>
            </h2>
          </div>

          <Link
            to="/events"
            className="inline-flex items-center gap-2 px-5 py-3 rounded bg-white text-[#223668] hover:bg-[#f2e8d9] lc-font-heading text-xs font-bold uppercase tracking-[0.14em] shadow-md transition-colors cursor-pointer w-fit"
          >
            <span>Open Full Event Catalog</span>
            <ArrowRight size={15} className="text-[#c88c32]" />
          </Link>
        </Motion.div>

        <TempleDivider className="mb-10" />

        {/* Featured Interactive Spotlight with Parallax Depth */}
        <Motion.div
          style={!prefersReducedMotion ? { y: chamberParallaxY } : undefined}
          className="rounded-xl bg-white border border-white/60 shadow-[0_24px_60px_rgba(6,41,62,0.38)] p-5 sm:p-8 mb-8 relative overflow-hidden will-change-transform"
        >
          <CornerFiligree className="absolute top-2.5 left-2.5 opacity-80" />
          <CornerFiligree className="absolute top-2.5 right-2.5 rotate-90 opacity-80" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-6">
              <div className="relative aspect-[16/9] rounded-lg overflow-hidden border border-[#223668]/20 bg-[#151f38]">
                <AnimatePresence mode="wait">
                  <Motion.img
                    key={current.image}
                    src={current.image}
                    alt={`${current.category} Showcase`}
                    initial={{ opacity: 0.2, scale: 1.07 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.2, scale: 0.98 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full h-full object-cover"
                  />
                </AnimatePresence>
                <div className="absolute inset-0 bg-gradient-to-t from-[#151f38]/75 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded bg-white/95 border border-[#223668]/15 text-[10px] font-bold uppercase tracking-[0.14em] text-[#223668]">
                    {current.chamber}
                  </span>
                  <span className="px-2.5 py-1 rounded bg-[#223668] text-[10px] font-bold text-[#dec8a0]">
                    {current.badge}
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="flex flex-wrap gap-2 mb-5">
                {eventTypes.map((et, idx) => {
                  const active = idx === activeChamber;
                  return (
                    <button
                      key={et.category}
                      type="button"
                      onClick={() => setActiveChamber(idx)}
                      className={`px-3 py-1.5 rounded-full border text-[11px] font-bold uppercase tracking-[0.08em] transition-all cursor-pointer ${
                        active
                          ? 'bg-[#223668] text-white border-[#223668]'
                          : 'bg-[#f5f6fa] border-[#0d0d0d]/12 text-[#22366a] hover:border-[#223668]/35'
                      }`}
                    >
                      0{idx + 1} · {et.category.split('&')[0].trim()}
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <Motion.div
                  key={current.category}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  <h3 className="lc-font-display text-2xl sm:text-3xl font-extrabold text-[#223668] mb-4">
                    {current.category}
                  </h3>
                  <ul className="space-y-2.5 mb-5">
                    {current.events.map((ev) => (
                      <li
                        key={ev}
                        className="flex items-center gap-3 text-sm sm:text-base text-[#0d0d0d] font-medium py-1.5 border-b border-[#0d0d0d]/10 last:border-b-0"
                      >
                        <ArrowRight size={15} className="text-[#c88c32] shrink-0" />
                        <span>{ev}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    to="/events"
                    className="lc-font-heading inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#223668] hover:text-[#c88c32]"
                  >
                    <span>Explore Event Guidelines &amp; Details</span>
                    <ArrowRight size={14} className="text-[#c88c32]" />
                  </Link>
                </Motion.div>
              </AnimatePresence>
            </div>
          </div>
        </Motion.div>

        {/* All 4 Domain Tracks Visible Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {eventTypes.map((eventType, idx) => {
            const isSelected = idx === activeChamber;
            return (
              <Motion.div
                key={eventType.category}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.55, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => setActiveChamber(idx)}
                className={`group rounded-lg bg-white p-6 sm:p-8 border transition-all duration-300 cursor-pointer relative overflow-hidden ${
                  isSelected
                    ? 'border-[#c88c32] shadow-[0_18px_45px_rgba(6,41,62,0.3)]'
                    : 'border-white/60 hover:border-[#dec8a0]'
                }`}
              >
                <CornerFiligree className="absolute top-2 right-2 rotate-90 opacity-50 group-hover:opacity-95 transition-opacity" />

                <div className="flex items-center justify-between gap-3 mb-5">
                  <h3 className="lc-font-heading text-xl sm:text-2xl font-bold text-[#223668] group-hover:text-[#c88c32] transition-colors">
                    {eventType.category}
                  </h3>
                  <span className="px-2.5 py-1 rounded-full bg-[#a6e3d8]/55 text-[10px] font-bold tracking-[0.12em] text-[#006064] shrink-0">
                    {eventType.badge}
                  </span>
                </div>
                <ul className="space-y-2.5">
                  {eventType.events.map((ev) => (
                    <li
                      key={ev}
                      className="flex items-center gap-3 text-[#222222] text-sm sm:text-base font-medium py-1.5 border-b border-[#0d0d0d]/10 last:border-b-0"
                    >
                      <ArrowRight size={14} className="text-[#c88c32] shrink-0" />
                      <span>{ev}</span>
                    </li>
                  ))}
                </ul>
              </Motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
