import { useMemo, useState } from 'react';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  Award,
  Calendar,
  ChevronDown,
  Clock,
  Image as ImageIcon,
  MapPin,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CATEGORY_THEME } from './scheduleData.js';
import { CornerFiligree } from '../home/OrnamentDivider.jsx';
import SchedulePosterActions from '../common/SchedulePosterActions.jsx';

const DAY_META = {
  'Day 1': {
    heading: 'DAY 1 • 05 FEBRUARY 2027 (FRIDAY)',
    subtitle: 'Inauguration, Project Exhibition, Reel Making, Dance Round 1, Academic Awards & Live Rock Band',
    span: '10:00 AM – 7:30 PM',
  },
  'Day 2': {
    heading: 'DAY 2 • 06 FEBRUARY 2027 (SATURDAY)',
    subtitle: '12 Parallel Morning Competitions (10 AM – 1 PM), Dance Finals, Award Ceremony, Celebrity Night & Flower Holi',
    span: '10:00 AM – 8:00 PM+',
  },
};

const CATEGORIES = [
  'all',
  'technical',
  'robotics',
  'cultural',
  'adventure',
  'ceremony',
  'entertainment',
  'general',
];

function ScheduleEventCard({ event, dayName, cardKey, isExpanded, onToggleExpand }) {
  const prefersReduced = useReducedMotion();
  const EventIcon = event.icon;
  const styleTheme = CATEGORY_THEME[event.category] || CATEGORY_THEME.general;

  return (
    <article
      className={`group relative rounded-xl lc-stone-surface lc-carved-border transition-colors duration-200 overflow-hidden flex flex-col justify-between ${
        isExpanded
          ? 'border-[#E8C574]/80 shadow-[0_20px_55px_rgba(4,7,5,0.85)]'
          : 'hover:border-[#E8C574]/55 shadow-[0_14px_38px_rgba(4,7,5,0.62)]'
      }`}
    >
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
              <div className="flex items-center gap-1.5 text-xs text-[#E8DFC8]/75">
                <MapPin className="w-3.5 h-3.5 text-[#C69B43] shrink-0" />
                <span>{event.venue}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="px-2 py-0.5 rounded-sm bg-[#080D0B]/80 border border-[#C69B43]/25 text-[10px] font-mono text-[#E8DFC8]/85">
                {event.duration}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-sm border text-[10px] lc-font-heading font-bold uppercase tracking-[0.14em] ${styleTheme.badge}`}
              >
                {event.category}
              </span>
            </div>
          </div>

          {/* Event Title + Icon */}
          <div className="flex items-start gap-3 mb-2">
            <div className={`w-9 h-9 rounded-lg ${styleTheme.gem} p-0.5 flex items-center justify-center shrink-0 mt-0.5`}>
              <div className="w-full h-full rounded-[6px] bg-[#0B140F] flex items-center justify-center">
                <EventIcon className={`w-4 h-4 ${styleTheme.accentText}`} />
              </div>
            </div>
            <div>
              <h3 className="lc-font-heading text-lg sm:text-xl font-bold text-[#E8DFC8] group-hover:text-[#E8C574] transition-colors leading-snug">
                {event.title}
              </h3>
              {event.teamSize && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#E8C574]/85 mt-0.5">
                  <Users className="w-3 h-3 text-[#C69B43]" />
                  <span>{event.teamSize}</span>
                </span>
              )}
            </div>
          </div>

          <p className="text-xs sm:text-sm text-[#E8DFC8]/78 leading-relaxed mb-4">
            {event.description}
          </p>
        </div>

        {/* Card Action Footer */}
        <div className="pt-3 border-t border-[#C69B43]/20 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-controls={`schedule-details-${cardKey}`}
            onClick={() => onToggleExpand(cardKey)}
            className="lc-stone-btn lc-font-heading inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm text-[11px] font-bold uppercase tracking-[0.14em] text-[#E8C574] hover:border-[#E8C574] cursor-pointer"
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
              className="lc-gold-btn lc-font-heading inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm text-[11px] font-extrabold uppercase tracking-[0.14em]"
            >
              <span>Register</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          ) : event.urlSlug ? (
            <Link
              to={`/events/${event.urlSlug}`}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E8C574] hover:text-[#FFF0BF] transition-colors"
            >
              <span>Event Highlights</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <span className="text-[11px] font-mono text-[#E8DFC8]/55 uppercase tracking-wider">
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
            className="border-t border-[#C69B43]/25 bg-[#080D0B]/82 overflow-hidden"
          >
            <div className="p-4 sm:p-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="p-3 rounded-lg bg-[#101D16]/85 border border-[#C69B43]/25">
                  <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#C69B43] font-bold mb-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Highlights
                  </span>
                  <p className="text-[#E8DFC8]/85 leading-relaxed">{event.description}</p>
                </div>

                <div className="p-3 rounded-lg bg-[#101D16]/85 border border-[#C69B43]/25 space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#E8DFC8]/60">Schedule Day</span>
                    <span className="font-bold text-[#E8DFC8]">{dayName}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#E8DFC8]/60">Time Slot</span>
                    <span className={`font-bold ${styleTheme.accentText}`}>{event.time}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#E8DFC8]/60">Venue</span>
                    <span className="font-semibold text-[#E8DFC8] text-right">{event.venue}</span>
                  </div>
                  {event.teamSize && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#E8DFC8]/60">Team Size</span>
                      <span className="font-bold text-[#E8C574]">{event.teamSize}</span>
                    </div>
                  )}
                </div>
              </div>

              {event.urlSlug && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <Link
                    to={`/events/${event.urlSlug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E8C574] hover:text-[#FFF3C4] transition-colors"
                  >
                    <Award className="w-3.5 h-3.5 text-[#C69B43]" />
                    <span>Open Full Arena Details &amp; Judging Criteria</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </Motion.div>
        )}
      </AnimatePresence>
    </article>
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
  const [showPosterPreview, setShowPosterPreview] = useState(false);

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
          item.venue.toLowerCase().includes(normalizedSearch) ||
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
      className="relative py-12 sm:py-16 px-4 sm:px-6 lg:px-8 bg-[#0C1611] scroll-mt-24"
    >
      <div className="max-w-6xl mx-auto space-y-8 sm:space-y-10">
        {/* Control Bar: Day Switcher, Search & Category Filters */}
        <div className="rounded-xl lc-stone-surface lc-carved-border p-4 sm:p-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Day View Switcher */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'All', label: 'All Days (22)' },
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
                    className={`px-4 py-2 rounded-sm lc-font-heading text-xs font-extrabold uppercase tracking-[0.14em] transition-all cursor-pointer ${
                      isActive
                        ? 'lc-gold-btn shadow-md'
                        : 'lc-stone-btn text-[#E8DFC8]/85 hover:text-[#E8C574]'
                    }`}
                  >
                    {btn.label}
                  </button>
                );
              })}
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-[#C69B43] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search event, time, or venue..."
                aria-label="Search schedule events"
                className="w-full pl-9 pr-8 py-2 rounded-sm bg-[#080D0B]/90 border border-[#C69B43]/35 focus:border-[#E8C574] text-xs sm:text-sm text-[#E8DFC8] placeholder-[#E8DFC8]/45 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#E8DFC8]/60 hover:text-[#E8C574] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Category Filter Chips + Result Count */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#C69B43]/15">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 rounded-sm text-[11px] font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#C69B43] text-[#080D0B] border-[#E8C574]'
                        : 'bg-[#080D0B]/70 text-[#E8DFC8]/75 border-[#C69B43]/25 hover:border-[#C69B43]/60'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-[#E8C574]">
                Showing <strong>{totalVisible}</strong> {totalVisible === 1 ? 'session' : 'sessions'}
              </span>
              <button
                type="button"
                onClick={() => setShowPosterPreview((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-sm bg-[#101D16] border border-[#C69B43]/40 hover:border-[#E8C574] text-[11px] font-bold uppercase tracking-wider text-[#E8C574] cursor-pointer transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{showPosterPreview ? 'Hide Poster' : 'Preview Poster'}</span>
              </button>
            </div>
          </div>

          {/* Optional Quick Inline Schedule Poster Preview */}
          {showPosterPreview && (
            <div className="pt-3 border-t border-[#C69B43]/20 space-y-3">
              <div className="rounded-lg overflow-hidden border border-[#C69B43]/40 bg-[#080D0B]">
                <img
                  src="/schedule.png"
                  alt="CROSSROADS 2027 Official Program Schedule Poster"
                  className="w-full h-auto object-contain max-h-[75vh] mx-auto"
                />
              </div>
              <div className="flex justify-center">
                <SchedulePosterActions size="compact" variant="gold" />
              </div>
            </div>
          )}
        </div>

        {/* Day-Wise Schedule Sections */}
        {totalVisible === 0 ? (
          <div className="rounded-xl lc-stone-surface lc-carved-border p-10 text-center space-y-3">
            <Calendar className="w-8 h-8 text-[#C69B43] mx-auto" />
            <h3 className="lc-font-heading text-lg font-bold text-[#E8DFC8]">
              No matching schedule entries found
            </h3>
            <p className="text-xs sm:text-sm text-[#E8DFC8]/70">
              Try clearing your search or switching back to All Days / All categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
                onSelectDay('All');
              }}
              className="lc-gold-btn lc-font-heading px-5 py-2.5 rounded-sm text-xs font-extrabold uppercase tracking-wider cursor-pointer"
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
                  <div className="rounded-xl bg-[#101D16]/95 border border-[#C69B43]/45 p-5 sm:p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="inline-flex items-center gap-2 text-[10px] sm:text-xs font-mono uppercase tracking-[0.2em] text-[#E8C574] font-bold mb-1">
                        <Calendar className="w-3.5 h-3.5 text-[#C69B43]" />
                        <span>{meta.span}</span>
                        <span>•</span>
                        <span>{items.length} Events</span>
                      </div>
                      <h2 className="lc-font-display text-2xl sm:text-3xl font-black tracking-wide text-[#E8DFC8]">
                        {meta.heading}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#E8DFC8]/75 mt-1">{meta.subtitle}</p>
                    </div>

                    {activeDay === 'All' && (
                      <button
                        type="button"
                        onClick={() => onSelectDay(dayName)}
                        className="lc-stone-btn lc-font-heading shrink-0 px-4 py-2 rounded-sm text-[11px] font-bold uppercase tracking-[0.14em] text-[#E8C574] cursor-pointer"
                      >
                        Focus {dayName} Only
                      </button>
                    )}
                  </div>

                  {/* Two-Column Clean Card Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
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
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Prominent Official Schedule Poster Banner Card */}
        <div className="rounded-xl lc-stone-surface lc-carved-border p-5 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-4 text-center sm:text-left flex-col sm:flex-row">
            <a
              href="/schedule.png"
              target="_blank"
              rel="noopener noreferrer"
              className="w-28 h-20 rounded-md overflow-hidden border border-[#C69B43]/45 shrink-0 hover:border-[#E8C574] transition-colors"
            >
              <img
                src="/schedule.png"
                alt="Official CROSSROADS 2027 Schedule Poster thumbnail"
                className="w-full h-full object-cover"
              />
            </a>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#C69B43] font-bold block">
                Official Timetable Image
              </span>
              <h3 className="lc-font-heading text-lg sm:text-xl font-bold text-[#E8DFC8]">
                Want to Save the Full Schedule Poster?
              </h3>
              <p className="text-xs sm:text-sm text-[#E8DFC8]/75 mt-0.5">
                Open the high-resolution Day 1 &amp; Day 2 poster or download it directly to your phone.
              </p>
            </div>
          </div>

          <SchedulePosterActions size="md" variant="gold" />
        </div>
      </div>
    </section>
  );
}
