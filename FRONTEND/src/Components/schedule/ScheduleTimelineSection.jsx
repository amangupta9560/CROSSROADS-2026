import { useMemo, useState } from 'react';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  Award,
  Calendar,
  ChevronDown,
  Clock,
  FileText,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CATEGORY_THEME } from './scheduleData.js';
import { CornerFiligree } from '../home/OrnamentDivider.jsx';
import { FadeContent, SpotlightCard } from '../home/ReactBitsMotion.jsx';
import SchedulePosterActions from '../common/SchedulePosterActions.jsx';

const DAY_META = {
  'Day 1': {
    heading: 'DAY 1 • 05 FEBRUARY 2027 (FRIDAY)',
    subtitle:
      'Inauguration followed by Project Exhibition, Reel Making, Rangoli, Day 1 Dance Showcase, Academic Excellence Awards & Live Rock Band',
    span: '10:00 AM – 7:30 PM',
  },
  'Day 2': {
    heading: 'DAY 2 • 06 FEBRUARY 2027 (SATURDAY)',
    subtitle:
      'Coding, Robotics, Poster Making, E-Sports & 11 Morning Competitions (10 AM – 1 PM), Day 2 Dance Showcase, Awards & Celebrity Night',
    span: '10:00 AM – 8:00 PM+',
  },
};

const CATEGORIES = [
  'all',
  'innovation',
  'cultural',
  'entertainment',
  'adventure',
  'ceremony',
  'general',
];

function ScheduleEventCard({ event, dayName, cardKey, isExpanded, onToggleExpand }) {
  const prefersReduced = useReducedMotion();
  const EventIcon = event.icon;
  const styleTheme = CATEGORY_THEME[event.category] || CATEGORY_THEME.general;

  return (
    <SpotlightCard
      glowColor="rgba(200, 140, 50, 0.16)"
      className={`rounded-xl bg-white border transition-all duration-300 flex flex-col justify-between ${
        isExpanded
          ? 'border-[#223668]/45 shadow-[0_14px_36px_rgba(34,54,104,0.14)]'
          : 'border-[#0d0d0d]/10 hover:border-[#223668]/35 hover:-translate-y-1 shadow-[4px_4px_12px_rgba(13,13,13,0.05)]'
      }`}
    >
      <article className="relative flex-1 flex flex-col justify-between">
      <CornerFiligree className="top-2 left-2 opacity-50 group-hover:opacity-100 transition-opacity" />
      <CornerFiligree className="bottom-2 right-2 rotate-180 opacity-45 group-hover:opacity-90 transition-opacity" />

      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
        <div>
          {/* Top Row: Time & Badges */}
          <div className="flex flex-wrap items-start justify-between gap-2.5 mb-3">
            <div className="space-y-1">
              <div className={`flex items-center gap-2 lc-font-heading text-sm sm:text-base font-black ${styleTheme.accentText}`}>
                <Clock className="w-4 h-4 shrink-0" />
                <span>{event.time}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="px-2 py-0.5 rounded bg-[#f5f6fa] border border-[#0d0d0d]/10 text-[10px] font-mono text-[#223668] font-bold">
                {event.duration}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full border text-[10px] lc-font-heading font-bold uppercase tracking-[0.12em] ${styleTheme.badge}`}
              >
                {event.category}
              </span>
            </div>
          </div>

          {/* Event Title + Icon */}
          <div className="flex items-start gap-3 mb-2">
            <div className={`w-9 h-9 rounded-lg ${styleTheme.gem} p-0.5 flex items-center justify-center shrink-0 mt-0.5`}>
              <div className="w-full h-full rounded-[6px] bg-white flex items-center justify-center">
                <EventIcon className={`w-4 h-4 ${styleTheme.accentText}`} />
              </div>
            </div>
            <div>
              <h3 className="lc-font-heading text-lg sm:text-xl font-bold text-[#0d0d0d] group-hover:text-[#223668] transition-colors leading-snug">
                {event.title}
              </h3>
              {event.teamSize && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#c88c32] font-bold mt-0.5">
                  <Users className="w-3 h-3 text-[#c88c32]" />
                  <span>{event.teamSize}</span>
                </span>
              )}
            </div>
          </div>

          <p className="text-xs sm:text-sm text-[#6e6e6e] leading-relaxed mb-4">
            {event.description}
          </p>
        </div>

        {/* Card Action Footer */}
        <div className="pt-3 border-t border-[#0d0d0d]/10 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-controls={`schedule-details-${cardKey}`}
            onClick={() => onToggleExpand(cardKey)}
            className="lc-stone-btn lc-font-heading inline-flex items-center gap-1.5 px-3.5 py-2 rounded text-[11px] font-bold uppercase tracking-[0.1em] cursor-pointer"
          >
            <span>{isExpanded ? 'Hide Details' : 'View Details'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 pointer-events-none ${
                isExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>

          {event.eventSlug ? (
            <Link
              to={`/register?event=${event.eventSlug}`}
              className="bg-[#c88c32] hover:bg-[#b57b28] text-white lc-font-heading inline-flex items-center gap-1.5 px-3.5 py-2 rounded text-[11px] font-bold uppercase tracking-[0.12em] shadow-xs transition-colors"
            >
              <span>Register</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          ) : event.urlSlug ? (
            <Link
              to={`/events/${event.urlSlug}`}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#223668] hover:text-[#c88c32] transition-colors"
            >
              <span>Event Highlights</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <span className="text-[11px] font-mono text-[#6e6e6e] uppercase tracking-wider font-semibold">
              {dayName}
            </span>
          )}
        </div>
      </div>

      {/* Expandable Details Drawer */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <Motion.div
            id={`schedule-details-${cardKey}`}
            initial={prefersReduced ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={prefersReduced ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="border-t border-[#223668]/12 bg-[#f5f6fa] overflow-hidden"
          >
            <div className="p-4 sm:p-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="p-3 rounded-lg bg-white border border-[#0d0d0d]/10">
                  <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#c88c32] font-bold mb-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Highlights
                  </span>
                  <p className="text-[#222222]/85 leading-relaxed">{event.description}</p>
                </div>

                <div className="p-3 rounded-lg bg-white border border-[#0d0d0d]/10 space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#6e6e6e]">Schedule Day</span>
                    <span className="font-bold text-[#0d0d0d]">{dayName}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#6e6e6e]">Time Slot</span>
                    <span className={`font-bold ${styleTheme.accentText}`}>{event.time}</span>
                  </div>
                  {event.teamSize && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#6e6e6e]">Team Size</span>
                      <span className="font-bold text-[#223668]">{event.teamSize}</span>
                    </div>
                  )}
                </div>
              </div>

              {event.urlSlug && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <Link
                    to={`/events/${event.urlSlug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#223668] hover:text-[#c88c32] transition-colors"
                  >
                    <Award className="w-3.5 h-3.5 text-[#c88c32]" />
                    <span>Open Full Event Details &amp; Judging Criteria</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </Motion.div>
        )}
      </AnimatePresence>
    </article>
    </SpotlightCard>
  );
}

/**
 * Recreated two-day schedule explorer with immediate Day 1 / Day 2 switching, All-Days view,
 * category filters, search, working View Details panels, and official schedule poster viewer/download.
 */
export default function ScheduleTimelineSection({
  scheduleData = {},
  activeDay,
  onSelectDay,
  expandedKey,
  setExpandedKey,
}) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const daysToRender = useMemo(() => {
    if (activeDay === 'Day 1' || activeDay === 'Day 2') {
      return [activeDay];
    }
    return ['Day 1', 'Day 2'];
  }, [activeDay]);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredByDay = useMemo(() => {
    return daysToRender.map((dayName) => {
      const items = (scheduleData[dayName] || []).filter((item) => {
        const catOk = selectedCategory === 'all' || item.category === selectedCategory;
        if (!catOk) return false;
        if (!normalizedSearch) return true;
        return (
          item.title.toLowerCase().includes(normalizedSearch) ||
          item.category.toLowerCase().includes(normalizedSearch) ||
          item.time.toLowerCase().includes(normalizedSearch) ||
          item.description.toLowerCase().includes(normalizedSearch)
        );
      });
      return { dayName, items };
    });
  }, [daysToRender, scheduleData, selectedCategory, normalizedSearch]);

  const totalVisible = filteredByDay.reduce((sum, d) => sum + d.items.length, 0);

  const handleToggleExpand = (key) => {
    setExpandedKey((prev) => (prev === key ? null : key));
  };

  return (
    <section
      id="schedule-timeline"
      aria-label="Program Schedule Timetable"
      className="relative py-12 sm:py-16 px-4 sm:px-6 lg:px-8 bg-[#f5f6fa] scroll-mt-24"
    >
      <div className="max-w-6xl mx-auto space-y-8 sm:space-y-10">
        {/* Control Bar: Day Switcher, Search & Category Filters */}
        <FadeContent
          effect="focus"
          duration={0.75}
          trigger="mount"
          className="rounded-xl bg-white border border-[#223668]/15 shadow-[4px_4px_16px_rgba(34,54,104,0.07)] p-4 sm:p-6 space-y-4"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Day View Switcher */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                {
                  key: 'All',
                  label: `All Days (${(scheduleData['Day 1']?.length || 0) + (scheduleData['Day 2']?.length || 0)})`,
                },
                { key: 'Day 1', label: `Day 1 • Feb 05 (${scheduleData['Day 1']?.length || 0})` },
                { key: 'Day 2', label: `Day 2 • Feb 06 (${scheduleData['Day 2']?.length || 0})` },
              ].map((btn) => {
                const isActive = activeDay === btn.key;
                return (
                  <button
                    key={btn.key}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSelectDay(btn.key)}
                    className={`relative overflow-hidden px-4 py-2 rounded lc-font-heading text-xs font-bold uppercase tracking-[0.1em] transition-colors cursor-pointer ${
                      isActive
                        ? 'text-white shadow-sm'
                        : 'bg-[#f5f6fa] text-[#22366a] hover:text-[#223668] border border-[#0d0d0d]/10'
                    }`}
                  >
                    {isActive && (
                      <Motion.span
                        layoutId="scheduleTimelineDayPill"
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="absolute inset-0 bg-[#223668]"
                      />
                    )}
                    <span className="relative z-10">{btn.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-[#c88c32] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search event, track, or time..."
                aria-label="Search schedule events"
                className="w-full pl-9 pr-8 py-2 rounded bg-white border border-[#9e9e9e] focus:border-[#223668] text-xs sm:text-sm text-[#0d0d0d] placeholder-[#929cb5] focus:outline-none focus:ring-2 focus:ring-[#223668]/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6e6e6e] hover:text-[#223668] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Category Filter Chips + Result Count */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#0d0d0d]/10">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`relative overflow-hidden px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                      active
                        ? 'text-white border-[#c88c32]'
                        : 'bg-[#f5f6fa] text-[#22366a] border-[#0d0d0d]/10 hover:border-[#223668]/35'
                    }`}
                  >
                    {active && (
                      <Motion.span
                        layoutId="scheduleCategoryPill"
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="absolute inset-0 bg-[#c88c32]"
                      />
                    )}
                    <span className="relative z-10">{cat}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-mono text-[#223668]">
                Showing <strong>{totalVisible}</strong> {totalVisible === 1 ? 'session' : 'sessions'}
              </span>
              <SchedulePosterActions size="compact" />
            </div>
          </div>
        </FadeContent>

        {/* Day-Wise Schedule Sections */}
        {totalVisible === 0 ? (
          <div className="rounded-xl bg-white border border-[#223668]/15 shadow-sm p-10 text-center space-y-3">
            <Calendar className="w-8 h-8 text-[#c88c32] mx-auto" />
            <h3 className="lc-font-heading text-lg font-bold text-[#0d0d0d]">
              No matching schedule entries found
            </h3>
            <p className="text-xs sm:text-sm text-[#6e6e6e]">
              Try clearing your search or switching back to All Days / All categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
                onSelectDay('All');
              }}
              className="lc-gold-btn lc-font-heading px-5 py-2.5 rounded text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Reset Schedule Filters
            </button>
          </div>
        ) : (
          <div className="space-y-12">
            {filteredByDay.map(({ dayName, items }) => {
              if (items.length === 0) return null;
              const meta = DAY_META[dayName] || { heading: dayName, subtitle: '', span: '' };

              return (
                <div key={dayName} id={`schedule-${dayName.toLowerCase().replace(/\s+/g, '-')}`} className="space-y-5">
                  {/* Day Banner Header */}
                  <FadeContent
                    effect="develop"
                    duration={0.85}
                    threshold={0.08}
                    className="rounded-xl ss-navy-section text-white border border-[#223668] p-5 sm:p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="inline-flex items-center gap-2 text-[10px] sm:text-xs font-mono uppercase tracking-[0.16em] text-[#dec8a0] font-bold mb-1">
                        <Calendar className="w-3.5 h-3.5 text-[#c88c32]" />
                        <span>{meta.span}</span>
                        <span>•</span>
                        <span>{items.length} Events</span>
                      </div>
                      <h2 className="lc-font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                        {meta.heading}
                      </h2>
                      <p className="text-xs sm:text-sm text-white/80 mt-1">{meta.subtitle}</p>
                    </div>

                    {activeDay === 'All' && (
                      <button
                        type="button"
                        onClick={() => onSelectDay(dayName)}
                        className="shrink-0 px-4 py-2 rounded bg-white text-[#223668] hover:bg-[#f2e8d9] lc-font-heading text-[11px] font-bold uppercase tracking-[0.12em] cursor-pointer transition-colors"
                      >
                        Focus {dayName} Only
                      </button>
                    )}
                  </FadeContent>

                  {/* Two-Column Clean Card Grid */}
                  <FadeContent
                    key={`${dayName}-${activeDay}-${selectedCategory}-${normalizedSearch}`}
                    effect="focus"
                    duration={0.7}
                    ease="power2.out"
                    stagger={0.04}
                    trigger="mount"
                    className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5"
                  >
                    {items.map((event, idx) => {
                      const cardKey = `${dayName}-${event.title}-${idx}`;
                      return (
                        <ScheduleEventCard
                          key={cardKey}
                          event={event}
                          dayName={dayName}
                          cardKey={cardKey}
                          isExpanded={expandedKey === cardKey}
                          onToggleExpand={handleToggleExpand}
                        />
                      );
                    })}
                  </FadeContent>
                </div>
              );
            })}
          </div>
        )}

        {/* Prominent Official Schedule PDF Banner Card */}
        <FadeContent
          effect="blur"
          blur={8}
          duration={0.85}
          threshold={0.08}
          className="rounded-xl bg-white border border-[#223668]/15 shadow-[4px_4px_16px_rgba(34,54,104,0.08)] p-5 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-5"
        >
          <div className="flex items-center gap-4 text-center sm:text-left flex-col sm:flex-row">
            <a
              href="/SCHEDULE.pdf"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open Official Schedule PDF"
              className="w-16 h-16 rounded-lg bg-[#223668] hover:bg-[#16254b] flex flex-col items-center justify-center shrink-0 transition-colors group shadow-sm"
            >
              <FileText className="w-6 h-6 text-[#dec8a0] group-hover:scale-110 transition-transform" />
              <span className="text-[9px] font-mono font-bold text-white mt-0.5">PDF</span>
            </a>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#c88c32] font-bold block">
                Official Timetable PDF
              </span>
              <h3 className="lc-font-heading text-lg sm:text-xl font-bold text-[#0d0d0d]">
                Need the Official Schedule PDF?
              </h3>
              <p className="text-xs sm:text-sm text-[#6e6e6e] mt-0.5">
                Open the full Day 1 &amp; Day 2 schedule PDF or download it directly to your device.
              </p>
            </div>
          </div>

          <SchedulePosterActions size="md" variant="gold" />
        </FadeContent>
      </div>
    </section>
  );
}
