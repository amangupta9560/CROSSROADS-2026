import { useState } from 'react';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Calendar, ChevronLeft, ChevronRight, Compass, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { featuredEvents } from './homeData.js';
import { CornerFiligree, TempleDivider } from './OrnamentDivider.jsx';

export default function FeaturedArenas() {
  const prefersReducedMotion = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);

  const current = featuredEvents[activeIdx] || featuredEvents[0];
  const CurrentIcon = current.icon;

  const handleStep = (delta) => {
    setActiveIdx((prev) => (prev + delta + featuredEvents.length) % featuredEvents.length);
  };

  return (
    <section
      id="arenas"
      aria-label="Explore All 17 Annual Fest Events"
      className="relative z-10 w-full py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-[#f5f6fa] border-t border-[#223668]/10 overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 w-[56rem] h-[22rem] bg-[radial-gradient(ellipse_at_center,rgba(34,54,104,0.06),transparent_70%)]"
      />

      <div className="relative z-10 max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-[#223668]/15 text-[#223668] text-[10px] sm:text-xs font-bold tracking-[0.18em] uppercase mb-3 shadow-xs">
            <Compass size={12} className="text-[#c88c32]" />
            <span>Schedule-Aligned Lineup · All 17 Events</span>
          </div>

          <h2 className="lc-font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0d0d0d]">
            FEATURED <span className="text-[#c88c32]">ANNUAL FEST</span> EVENTS
          </h2>

          <TempleDivider className="my-3.5" />

          <p className="text-sm sm:text-base text-[#6e6e6e] max-w-2xl mx-auto">
            Explore all 17 competitions in exact schedule sequence — starting with Innovation,
            Coding &amp; E-Sports through Music, Dance, Street Theatre &amp; Celebrity Night.
          </p>
        </div>

        {/* Interactive Spotlight Preview Panel */}
        <div className="rounded-2xl bg-white border border-[#223668]/15 shadow-[0_20px_50px_rgba(34,54,104,0.1)] p-4 sm:p-7 mb-10 relative overflow-hidden">
          <CornerFiligree className="absolute top-2.5 left-2.5 opacity-80" />
          <CornerFiligree className="absolute top-2.5 right-2.5 rotate-90 opacity-80" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Spotlight Image */}
            <div className="lg:col-span-6">
              <div className="relative aspect-[16/10] rounded-xl overflow-hidden border border-[#223668]/15 bg-[#151f38]">
                <AnimatePresence mode="wait">
                  <Motion.img
                    key={current.image}
                    src={current.image}
                    alt={current.title}
                    initial={prefersReducedMotion ? false : { opacity: 0.35, scale: 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0.35 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full h-full object-cover object-center"
                  />
                </AnimatePresence>
                <div className="absolute inset-0 bg-gradient-to-t from-[#151f38]/80 via-[#151f38]/15 to-transparent" />

                <span className="absolute top-3 left-3 px-3 py-1 rounded bg-white/95 border border-[#223668]/15 text-[10px] font-mono font-bold tracking-[0.14em] text-[#223668] uppercase shadow-sm">
                  Event {current.glyph} / {featuredEvents.length}
                </span>

                <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-white">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded bg-black/45 backdrop-blur-sm">
                    <Calendar size={12} className="text-[#dec8a0]" />
                    <span>{current.category}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded bg-[#c88c32] text-white">
                    <Users size={12} />
                    <span>{current.tag}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Spotlight Details */}
            <div className="lg:col-span-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#c88c32]">
                    <CurrentIcon size={14} />
                    <span>{current.chamber}</span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleStep(-1)}
                      aria-label="Previous event"
                      className="w-8 h-8 rounded-lg bg-[#f5f6fa] hover:bg-[#223668] text-[#223668] hover:text-white border border-[#223668]/15 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStep(1)}
                      aria-label="Next event"
                      className="w-8 h-8 rounded-lg bg-[#f5f6fa] hover:bg-[#223668] text-[#223668] hover:text-white border border-[#223668]/15 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>

                <h3 className="lc-font-display text-2xl sm:text-3xl font-extrabold text-[#223668] mb-3 leading-tight">
                  {current.title}
                </h3>

                <p className="text-sm sm:text-base text-[#222222]/85 leading-relaxed mb-6">
                  {current.desc}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to={current.link}
                  className="px-6 py-3 rounded-lg bg-[#c88c32] hover:bg-[#b57b28] text-white lc-font-heading text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-2 shadow-md transition-colors"
                >
                  <span>{current.urlSlug === 'closing-ceremony' ? 'View Ceremony Details' : 'Register Free'}</span>
                  <ArrowRight size={14} />
                </Link>

                {current.urlSlug && (
                  <Link
                    to={`/events/${current.urlSlug}`}
                    className="px-5 py-3 rounded-lg bg-[#f5f6fa] hover:bg-[#eef1f8] text-[#223668] border border-[#223668]/20 lc-font-heading text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-2 transition-colors"
                  >
                    <span>Rules &amp; Guidelines</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* All 17 AI-Generated Event Cards in Exact Schedule Sequence */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5 mb-10">
          {featuredEvents.map((event, idx) => {
            const isSelected = idx === activeIdx;
            const Icon = event.icon;
            return (
              <div
                key={event.title}
                onClick={() => setActiveIdx(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveIdx(idx);
                  }
                }}
                role="button"
                tabIndex={0}
                className={`group rounded-xl overflow-hidden bg-white border transition-all duration-300 flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? 'border-[#c88c32] ring-2 ring-[#c88c32]/30 shadow-[0_12px_28px_rgba(34,54,104,0.14)] -translate-y-1'
                    : 'border-[#0d0d0d]/10 hover:border-[#223668]/35 shadow-[4px_4px_12px_rgba(13,13,13,0.04)] hover:-translate-y-1'
                }`}
              >
                <div>
                  <div className="relative h-36 sm:h-40 overflow-hidden bg-[#151f38]">
                    <img
                      src={event.image}
                      alt={event.title}
                      loading="lazy"
                      className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#151f38]/75 via-transparent to-transparent" />
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-white/95 text-[#223668] text-[10px] font-mono font-bold shadow-xs">
                      {event.glyph}
                    </span>
                    <span className="absolute bottom-2 left-2.5 right-2.5 text-[10px] font-semibold text-[#dec8a0] truncate">
                      {event.category}
                    </span>
                  </div>

                  <div className="p-3.5 sm:p-4">
                    <div className="flex items-start gap-2 mb-1.5">
                      <Icon size={14} className="text-[#c88c32] mt-0.5 shrink-0" />
                      <h3 className="lc-font-heading text-sm font-bold text-[#223668] group-hover:text-[#c88c32] transition-colors leading-snug line-clamp-2">
                        {event.title}
                      </h3>
                    </div>
                    <p className="text-xs text-[#6e6e6e] line-clamp-2 leading-relaxed">
                      {event.desc}
                    </p>
                  </div>
                </div>

                <div className="px-3.5 sm:px-4 pb-3.5 pt-2.5 border-t border-[#0d0d0d]/8 flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#223668]">{event.tag}</span>
                  <Link
                    to={event.urlSlug ? `/events/${event.urlSlug}` : event.link}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 font-bold text-[#c88c32] hover:text-[#223668] transition-colors"
                  >
                    <span>Explore</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
          <Link
            to="/events"
            className="w-full sm:w-auto px-7 py-3.5 rounded-lg bg-[#223668] hover:bg-[#16254b] text-white lc-font-heading text-xs sm:text-sm font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 shadow-md transition-colors"
          >
            <span>Explore Full 17 Events Catalog</span>
            <ArrowRight size={15} className="text-[#dec8a0]" />
          </Link>
          <Link
            to="/schedule"
            className="w-full sm:w-auto px-7 py-3.5 rounded-lg bg-white hover:bg-[#eef1f8] text-[#223668] border border-[#223668]/20 lc-font-heading text-xs sm:text-sm font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 shadow-xs transition-colors"
          >
            <Calendar size={15} className="text-[#c88c32]" />
            <span>View Full Day 1 &amp; Day 2 Schedule</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
