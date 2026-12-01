import { Calendar, Clock, Sparkles, Zap } from 'lucide-react';
import { CornerFiligree, TempleDivider } from '../home/OrnamentDivider.jsx';
import Breadcrumbs from '../common/Breadcrumbs.jsx';
import SchedulePosterActions from '../common/SchedulePosterActions.jsx';
import { AncientSunDisc } from '../about/JungleCanopyVectors.jsx';

/**
 * Compact, immediate hero header for the recreated CROSSROADS 2027 Schedule page.
 * Keeps Day 1 / Day 2 controls and the official schedule poster CTA cleanly above the fold.
 */
export default function ScheduleHero({
  countdown,
  scheduleData,
  activeDay,
  onSelectDay,
}) {
  const day1Count = scheduleData['Day 1']?.length || 0;
  const day2Count = scheduleData['Day 2']?.length || 0;
  const totalCount = day1Count + day2Count;

  const dayTabs = [
    { key: 'All', label: 'All Days', sub: 'Feb 05 & 06', count: totalCount },
    { key: 'Day 1', label: 'Day 1 • Feb 05', sub: 'Friday', count: day1Count },
    { key: 'Day 2', label: 'Day 2 • Feb 06', sub: 'Saturday', count: day2Count },
  ];

  return (
    <section
      id="schedule-hero"
      aria-label="CROSSROADS 2027 Event Schedule"
      className="relative pt-28 sm:pt-32 pb-12 sm:pb-16 px-4 sm:px-6 lg:px-8 overflow-hidden bg-[#080D0B] border-b border-[#C69B43]/25"
    >
      {/* Background Atmospheric Parchment & Treasure Glow */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        <img
          src="/assets/lost-civilization/arena-treasure-hunt.webp"
          alt=""
          className="w-full h-full object-cover opacity-28"
        />
        <img
          src="/assets/lost-civilization/parchment-map.webp"
          alt=""
          className="w-full h-full object-cover opacity-22 mix-blend-screen"
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(198,155,67,0.16)_0%,rgba(16,29,22,0.82)_55%,rgba(8,13,11,0.98)_100%)]" />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[28rem] sm:w-[40rem] opacity-[0.06] text-[#C69B43]"
      >
        <AncientSunDisc className="w-full h-auto lc-animate-spin-slow" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto text-center">
        <div className="mb-4 flex justify-center">
          <Breadcrumbs
            items={[
              { name: 'Home', path: '/' },
              { name: 'Schedule' },
            ]}
          />
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-sm bg-[#101D16]/90 border border-[#C69B43]/45 text-[#E8C574] text-[10px] sm:text-xs font-bold tracking-[0.22em] uppercase mb-4 shadow-lg">
          <Calendar className="w-3.5 h-3.5 text-[#C69B43]" />
          <span>05 Feb &amp; 06 Feb 2027 • Two-Day Program</span>
          <Sparkles className="w-3.5 h-3.5 text-[#C69B43]" />
        </div>

        <h1 className="lc-font-display text-4xl sm:text-6xl font-black tracking-wide text-[#E8DFC8] mb-2">
          EVENT <span className="lc-gold-text">SCHEDULE</span>
        </h1>

        <TempleDivider className="my-3.5" />

        <p className="text-sm sm:text-base text-[#E8DFC8]/85 max-w-2xl mx-auto leading-relaxed mb-6">
          Explore the complete Day 1 (Feb 05) and Day 2 (Feb 06) timetable across all 16 arenas,
          award ceremonies, Celebrity Night &amp; Flower Holi at HIET Ghaziabad.
        </p>

        {/* Compact Status & Official Detailed Schedule Poster CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-5 mb-7">
          <div className="relative inline-flex items-center gap-3 px-5 py-2.5 rounded-lg lc-stone-surface lc-carved-border shadow-lg">
            <CornerFiligree className="top-1 left-1 opacity-55" />
            <CornerFiligree className="bottom-1 right-1 rotate-180 opacity-55" />
            <div className="w-8 h-8 rounded-md bg-[#101D16] border border-[#C69B43]/40 flex items-center justify-center text-[#E8C574]">
              <Clock className="w-4 h-4" />
            </div>
            <div className="text-left">
              <span className="block lc-font-heading text-[9px] tracking-[0.22em] uppercase text-[#E8DFC8]/65">
                Fest Countdown
              </span>
              <span className="lc-font-heading text-sm sm:text-base font-black lc-gold-text tracking-wide">
                {countdown || 'Loading...'}
              </span>
            </div>
          </div>

          <SchedulePosterActions size="md" variant="gold" />
        </div>

        {/* Immediate Day Switcher Tabs */}
        <div className="flex justify-center gap-2.5 sm:gap-3.5 flex-wrap">
          {dayTabs.map((tab) => {
            const isSelected = activeDay === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectDay(tab.key, { scrollToTimeline: true })}
                className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-sm lc-font-heading font-extrabold text-xs sm:text-sm uppercase tracking-[0.14em] transition-all cursor-pointer inline-flex items-center gap-2 ${
                  isSelected
                    ? 'lc-gold-btn shadow-[0_12px_30px_rgba(198,155,67,0.3)]'
                    : 'lc-stone-btn text-[#E8DFC8]/85 hover:text-[#E8C574]'
                }`}
              >
                <Zap className="w-3.5 h-3.5 shrink-0 pointer-events-none" />
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] opacity-80">({tab.count})</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
