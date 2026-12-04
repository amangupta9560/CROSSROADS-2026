import { useRef, useState } from 'react';
import { motion as Motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Calendar, ChevronRight, FileText } from 'lucide-react';
import { CATEGORY_BADGE_MAP } from './eventsData.js';
import { CornerFiligree, TempleDivider } from '../home/OrnamentDivider.jsx';
import { Cubes, FlexCarousel } from '../home/ReactBitsMotion.jsx';
import FloatingParticles from '../home/FloatingParticles.jsx';

function EventChamberCard({ event, onClick, index }) {
  const [loaded, setLoaded] = useState(false);
  const cardRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const hasRules = !!event.rulesPdf;

  const handlePointerMove = (e) => {
    if (prefersReducedMotion || !cardRef.current || window.innerWidth < 1024) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    cardRef.current.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <Motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.025, 0.22), ease: [0.22, 1, 0.36, 1] }}
      className="h-full"
    >
      <article
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onClick={onClick}
        className="group relative h-full rounded-lg bg-white border border-[#0d0d0d]/10 shadow-[4px_4px_12px_rgba(13,13,13,0.05)] overflow-hidden flex flex-col justify-between cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:border-[#223668]/35 hover:shadow-[0_14px_32px_rgba(34,54,104,0.12)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-20"
          style={{
            background:
              'radial-gradient(300px circle at var(--mx, 50%) var(--my, 50%), rgba(200, 140, 50, 0.14), transparent 65%)',
          }}
        />

        <CornerFiligree className="absolute top-2 left-2 z-20 opacity-65 group-hover:opacity-100 transition-opacity" />

        <div>
          <div className="relative h-52 sm:h-56 overflow-hidden bg-[#151f38]">
            {!loaded && <div className="absolute inset-0 bg-[#f5f6fa] animate-pulse" />}
            <img
              className={`w-full h-full object-cover transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-108 ${
                loaded ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
              }`}
              src={event.imageSrc}
              alt={event.name}
              loading="lazy"
              onLoad={() => setLoaded(true)}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#151f38]/65 via-transparent to-transparent" />

            <div className="absolute top-3.5 right-3.5 z-10">
              <span
                className={`px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] rounded-full shadow-md ${
                  CATEGORY_BADGE_MAP[event.category] || 'bg-[#223668] text-white'
                }`}
              >
                {event.category}
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-6 pb-4">
            <h3 className="lc-font-heading text-lg sm:text-xl font-bold text-[#0d0d0d] mb-2 group-hover:text-[#223668] transition-colors duration-300 leading-snug">
              {event.name}
            </h3>
            <p className="text-sm text-[#6e6e6e] line-clamp-2 leading-relaxed">
              {event.details.description}
            </p>
          </div>
        </div>

        <div className="px-5 sm:px-6 pb-5 pt-3.5 border-t border-[#0d0d0d]/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs text-[#6e6e6e] font-semibold">
            <Calendar className="w-3.5 h-3.5 text-[#c88c32]" />
            <span>{event.dayBadge}</span>
          </div>

          <div className="flex items-center gap-3.5">
            {hasRules && (
              <a
                href={event.rulesPdf}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#223668] hover:text-[#c88c32] transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-[#c88c32]" />
                <span>Rules</span>
              </a>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClick();
              }}
              className="relative z-20 lc-font-heading inline-flex items-center gap-0.5 px-2.5 py-1 rounded bg-[#a6e3d8]/65 border border-[#006064]/15 hover:bg-[#a6e3d8] text-[#006064] text-[11px] font-bold uppercase tracking-wider group-hover:translate-x-0.5 transition-all duration-300 cursor-pointer"
            >
              <span>View Details</span>
              <ChevronRight className="w-3.5 h-3.5 text-[#006064] pointer-events-none" />
            </button>
          </div>
        </div>

        <div className="h-[3px] w-full bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#0077be] opacity-30 group-hover:opacity-100 transition-opacity duration-300" />
      </article>
    </Motion.div>
  );
}

export default function EventsGridSection({
  categories,
  filter,
  setFilter,
  filteredEvents,
  onSelectEvent,
}) {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const watermarkX = useTransform(scrollYProgress, [0, 1], ['8%', '-22%']);
  const textureParallaxY = useTransform(scrollYProgress, [0, 1], [-40, 40]);

  const carouselItems = filteredEvents.map((ev) => ({
    src: ev.imageSrc,
    alt: ev.name,
    title: ev.name,
    subtitle: `${ev.category} • ${ev.dayBadge}`,
    _raw: ev,
  }));

  return (
    <section
      ref={sectionRef}
      aria-label="Annual Fest Events Catalog"
      className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8 bg-[#f5f6fa] overflow-hidden"
    >
      {/* Subtle Parallax Grid Pattern */}
      <Motion.div
        aria-hidden="true"
        style={!prefersReducedMotion ? { y: textureParallaxY } : undefined}
        className="absolute -inset-12 pointer-events-none opacity-45 will-change-transform"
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
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-white/70 via-transparent to-[#f2e8d9]/65 pointer-events-none"
      />

      <FloatingParticles density="sparse" />

      {/* Interactive 3D Cubes Grid Backdrop behind Header */}
      {!prefersReducedMotion && (
        <div
          aria-hidden="true"
          className="hidden sm:block absolute top-0 inset-x-0 h-[360px] z-[1] opacity-45 pointer-events-auto"
        >
          <Cubes
            gridSize={14}
            faceColor="#f5f6fa"
            edgeColor="#223668"
            rippleColor="#c88c32"
            faceOpacity={0.9}
            shading={0.55}
            maxAngle={32}
            radius={3.2}
            perspective={0.38}
            autoAnimate
            rippleOnClick
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/70 via-transparent to-[#f5f6fa]" />
        </div>
      )}

      {/* Scrubbed Background Watermark */}
      <Motion.div
        aria-hidden="true"
        style={!prefersReducedMotion ? { x: watermarkX } : undefined}
        className="lc-watermark-text absolute top-20 left-0 text-[10vw] whitespace-nowrap font-black uppercase leading-none will-change-transform"
      >
        17 ANNUAL EVENTS • CROSSROADS 2k27
      </Motion.div>

      <div className="relative z-10 max-w-7xl mx-auto">
        <div className="text-center mb-10">
          <span className="inline-block px-4 py-1 rounded-full bg-white border border-[#223668]/15 text-[#223668] text-[10px] sm:text-[11px] uppercase tracking-[0.2em] font-bold mb-3 shadow-xs">
            Official Annual Fest Lineup
          </span>
          <h2 className="lc-font-display text-3xl sm:text-5xl font-extrabold text-[#0d0d0d] tracking-tight">
            CHOOSE YOUR <span className="text-[#c88c32]">EVENTS</span>
          </h2>
          <TempleDivider className="mt-4" />
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
          <div className="inline-flex flex-wrap justify-center gap-1.5 p-1.5 rounded-full bg-white border border-[#0d0d0d]/10 shadow-xs">
            {categories.map((cat) => {
              const isSelected = filter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`relative lc-font-heading px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-bold uppercase tracking-[0.08em] transition-colors duration-300 cursor-pointer ${
                    isSelected ? 'text-white' : 'text-[#22366a] hover:text-[#223668]'
                  }`}
                >
                  {isSelected && (
                    <Motion.span
                      layoutId="eventsCategoryPill"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[#223668] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>

          <span className="px-3.5 py-1.5 rounded-full bg-white border border-[#223668]/15 text-[11px] uppercase tracking-[0.14em] text-[#223668] font-bold shadow-xs">
            {filteredEvents.length} {filteredEvents.length === 1 ? 'Event' : 'Events'}
          </span>
        </div>

        {/* Liquid Lens Category Reel for Quick Event Preview */}
        {carouselItems.length > 0 && (
          <div className="relative rounded-2xl bg-[#151f38] text-white border border-[#223668]/45 shadow-[0_20px_50px_rgba(21,31,56,0.2)] overflow-hidden mb-10">
            <div className="px-4 sm:px-6 pt-3.5 pb-1 flex flex-wrap items-center justify-between gap-2 border-b border-white/10">
              <span className="lc-font-heading text-[10px] sm:text-xs font-bold uppercase tracking-[0.18em] text-[#dec8a0]">
                Event Spotlight Ribbon • Liquid Glass Lens
              </span>
              <span className="text-[10px] sm:text-xs font-mono text-white/70">
                Swipe, drag, or click centered event card for full rules
              </span>
            </div>
            <div className="h-[320px] sm:h-[400px] w-full">
              <FlexCarousel
                items={carouselItems}
                preset="ribbon"
                intro="bloom"
                fit="landscape"
                cardHeight={0.56}
                gap={16}
                radius={14}
                squeeze={0.2}
                focusOnClick={false}
                captions
                onSelect={(_idx, item) => item?._raw && onSelectEvent(item._raw)}
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredEvents.map((event, i) => (
            <EventChamberCard
              key={event.id}
              event={event}
              index={i}
              onClick={() => onSelectEvent(event)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
