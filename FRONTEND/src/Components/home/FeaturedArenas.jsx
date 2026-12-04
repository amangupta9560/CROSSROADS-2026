import { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion as Motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowRight, Calendar, ChevronLeft, ChevronRight, Compass, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { featuredEvents } from './homeData.js';
import { CornerFiligree, TempleDivider } from './OrnamentDivider.jsx';
import {
  BlurText,
  Cubes,
  FlexCarousel,
  ScrollVelocityMarquee,
  ShinyText,
} from './ReactBitsMotion.jsx';

const MARQUEE_EVENT_NAMES = featuredEvents.map((e) => e.title);
const CAROUSEL_EVENT_ITEMS = featuredEvents.map((e) => ({
  src: e.image,
  alt: e.title,
  title: e.title,
  subtitle: `${e.category} • ${e.tag}`,
}));

export default function FeaturedArenas() {
  const prefersReducedMotion = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);
  const sectionRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 130,
    damping: 26,
    mass: 0.4,
  });

  // Circular scroll-linked rotation for the orbital event dial
  const dialScrollRotate = useTransform(smoothScroll, [0, 1], [-45, 225]);
  const spotlightScale = useTransform(smoothScroll, [0, 0.25], [0.95, 1]);

  const current = featuredEvents[activeIdx] || featuredEvents[0];
  const CurrentIcon = current.icon;
  const activeAngle = (activeIdx / featuredEvents.length) * 360;

  const handleStep = (delta) => {
    setActiveIdx((prev) => (prev + delta + featuredEvents.length) % featuredEvents.length);
  };

  return (
    <section
      id="arenas"
      ref={sectionRef}
      aria-label="Explore All 17 Annual Fest Events"
      className="relative z-10 w-full pb-16 sm:pb-20 bg-[#f5f6fa] border-t border-[#223668]/10 overflow-hidden"
    >
      {/* Scroll-Velocity Kinetic Marquee Strip */}
      <div className="bg-[#151f38] border-b border-[#dec8a0]/25 py-3 mb-12 sm:mb-14 shadow-md">
        <ScrollVelocityMarquee
          items={MARQUEE_EVENT_NAMES}
          baseVelocity={-2.6}
          itemClassName="lc-font-heading text-[11px] sm:text-xs font-bold uppercase tracking-[0.18em] text-[#dec8a0]"
        />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 w-[56rem] h-[22rem] bg-[radial-gradient(ellipse_at_center,rgba(34,54,104,0.06),transparent_70%)]"
      />

      {/* Interactive 3D Cubes Mesh Field behind Events Spotlight Header */}
      {!prefersReducedMotion && (
        <div
          aria-hidden="true"
          className="hidden sm:block absolute top-14 inset-x-0 h-[340px] z-[1] opacity-40 pointer-events-auto"
        >
          <Cubes
            gridSize={14}
            faceColor="#f5f6fa"
            edgeColor="#223668"
            rippleColor="#c88c32"
            faceOpacity={0.88}
            shading={0.55}
            maxAngle={34}
            radius={3.2}
            perspective={0.35}
            autoAnimate
            rippleOnClick
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#f5f6fa]/65 via-transparent to-[#f5f6fa]" />
        </div>
      )}

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-[#223668]/15 text-[#223668] text-[10px] sm:text-xs font-bold tracking-[0.18em] uppercase mb-3 shadow-xs">
            <Compass size={12} className="text-[#c88c32]" />
            <span>Schedule-Aligned Lineup · All 17 Events</span>
          </div>

          <h2 className="lc-font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0d0d0d]">
            <BlurText text="FEATURED" wordClassName="text-[#0d0d0d]" />{' '}
            <ShinyText className="text-[#c88c32]">ANNUAL FEST</ShinyText>{' '}
            <BlurText text="EVENTS" wordClassName="text-[#0d0d0d]" delay={0.12} />
          </h2>

          <TempleDivider className="my-3.5" />

          <p className="text-sm sm:text-base text-[#6e6e6e] max-w-2xl mx-auto">
            Explore all 17 competitions in exact schedule sequence — starting with Innovation,
            Coding &amp; E-Sports through Music, Dance, Street Theatre &amp; Celebrity Night.
          </p>
        </div>

        {/* Interactive Spotlight Preview Panel with Circular Orbital Dial */}
        <Motion.div
          style={!prefersReducedMotion ? { scale: spotlightScale } : undefined}
          className="rounded-2xl bg-white border border-[#223668]/15 shadow-[0_20px_50px_rgba(34,54,104,0.1)] p-4 sm:p-7 mb-10 relative overflow-hidden will-change-transform"
        >
          <CornerFiligree className="absolute top-2.5 left-2.5 opacity-80" />
          <CornerFiligree className="absolute top-2.5 right-2.5 rotate-90 opacity-80" />

          {/* Circular Scroll-Driven Background Orbital Compass */}
          <Motion.div
            aria-hidden="true"
            style={!prefersReducedMotion ? { rotate: dialScrollRotate } : undefined}
            className="pointer-events-none hidden md:block absolute -right-14 -bottom-14 w-56 h-56 opacity-[0.07] text-[#223668]"
          >
            <svg viewBox="0 0 200 200" fill="none" className="w-full h-full">
              <circle cx="100" cy="100" r="88" stroke="currentColor" strokeWidth="1.5" strokeDasharray="6 6" />
              <circle cx="100" cy="100" r="64" stroke="#c88c32" strokeWidth="1.2" />
              <polygon points="100,10 108,28 92,28" fill="#c88c32" />
              <circle cx="100" cy="100" r="6" fill="currentColor" />
            </svg>
          </Motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center relative z-10">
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

                  <div className="flex items-center gap-2">
                    {/* Interactive Circular Orbital Event Ring Indicator */}
                    <div
                      aria-hidden="true"
                      className="hidden sm:flex relative w-8 h-8 items-center justify-center rounded-full bg-[#f5f6fa] border border-[#223668]/15"
                    >
                      <Motion.div
                        animate={prefersReducedMotion ? undefined : { rotate: activeAngle }}
                        transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                        className="absolute inset-0 flex items-start justify-center p-[2px]"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#c88c32]" />
                      </Motion.div>
                      <span className="font-mono text-[9px] font-bold text-[#223668]">
                        {current.glyph}
                      </span>
                    </div>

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

                <AnimatePresence mode="wait">
                  <Motion.div
                    key={current.title}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <h3 className="lc-font-display text-2xl sm:text-3xl font-extrabold text-[#223668] mb-3 leading-tight">
                      {current.title}
                    </h3>

                    <p className="text-sm sm:text-base text-[#222222]/85 leading-relaxed mb-6">
                      {current.desc}
                    </p>
                  </Motion.div>
                </AnimatePresence>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to={current.link}
                  className="lc-gold-btn px-6 py-3 rounded-lg bg-[#c88c32] hover:bg-[#b57b28] text-white lc-font-heading text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-2 shadow-md transition-colors"
                  style={{ backgroundColor: '#c88c32' }}
                >
                  <span>
                    {current.urlSlug === 'closing-ceremony'
                      ? 'View Ceremony Details'
                      : 'Register Free'}
                  </span>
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
        </Motion.div>

        {/* Liquid Lens Visual Carousel for All 17 Events */}
        <div className="relative rounded-2xl bg-[#151f38] text-white border border-[#223668]/45 shadow-[0_22px_54px_rgba(21,31,56,0.22)] overflow-hidden mb-10">
          <div className="px-4 sm:px-6 pt-3.5 pb-1 flex flex-wrap items-center justify-between gap-2 border-b border-white/10">
            <span className="lc-font-heading text-[10px] sm:text-xs font-bold uppercase tracking-[0.18em] text-[#dec8a0]">
              Interactive Event Reel • Liquid Lens Stage
            </span>
            <span className="text-[10px] sm:text-xs font-mono text-white/70">
              Drag, scroll horizontally, or click a card to sync spotlight
            </span>
          </div>
          <div className="h-[340px] sm:h-[420px] w-full">
            <FlexCarousel
              items={CAROUSEL_EVENT_ITEMS}
              preset="liquid"
              intro="rise"
              fit="landscape"
              cardHeight={0.58}
              gap={16}
              radius={14}
              squeeze={0.22}
              focusOnClick={false}
              autoplay
              interval={4.5}
              captions
              onChange={(idx) => setActiveIdx(idx)}
              onSelect={(idx) => setActiveIdx(idx)}
            />
          </div>
        </div>

        {/* All 17 Event Cards with 3D Perspective Flip-Up Cascade */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5 mb-10"
          style={{ perspective: 1100 }}
        >
          {featuredEvents.map((event, idx) => {
            const isSelected = idx === activeIdx;
            const Icon = event.icon;
            return (
              <Motion.div
                key={event.title}
                initial={
                  prefersReducedMotion ? false : { opacity: 0, y: 24, rotateX: 16, scale: 0.96 }
                }
                whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{
                  duration: 0.48,
                  delay: Math.min((idx % 5) * 0.055, 0.24),
                  ease: [0.22, 1, 0.36, 1],
                }}
                onClick={() => setActiveIdx(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveIdx(idx);
                  }
                }}
                role="button"
                tabIndex={0}
                className={`group rounded-xl overflow-hidden bg-white border transition-all duration-300 flex flex-col justify-between cursor-pointer will-change-transform ${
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
              </Motion.div>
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
