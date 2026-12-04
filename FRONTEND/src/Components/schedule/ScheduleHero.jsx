import { Calendar, Clock, Sparkles, Zap } from 'lucide-react';
import { CornerFiligree, TempleDivider } from '../home/OrnamentDivider.jsx';
import { ParticleText } from '../home/ReactBitsMotion.jsx';
import Breadcrumbs from '../common/Breadcrumbs.jsx';
import SchedulePosterActions from '../common/SchedulePosterActions.jsx';
import { AncientSunDisc } from '../about/JungleCanopyVectors.jsx';

/**
 * Compact, immediate hero header for the CROSSROADS 2k27 Schedule page.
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
      aria-label="CROSSROADS 2k27 Event Schedule"
      className="relative pt-28 sm:pt-32 pb-12 sm:pb-16 px-4 sm:px-6 lg:px-8 overflow-hidden ss-navy-hero text-white border-b border-white/15"
    >
      {/* Background Atmospheric Campus Backdrop */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        <img
          src="/assets/sunstone-fest/hero-campus.jpg"
          alt=""
          className="w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-[radial-gradient(214.2%_217.67%_at_14.44%_13.61%,rgba(34,54,104,0.82)_0%,rgba(22,32,58,0.92)_65%,rgba(21,31,56,0.97)_100%)]" />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[28rem] sm:w-[40rem] opacity-[0.06] text-[#dec8a0]"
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

        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-[#dec8a0] text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase mb-4 shadow-sm">
          <Calendar className="w-3.5 h-3.5 text-[#c88c32]" />
          <span>05 Feb &amp; 06 Feb 2027 • Two-Day Annual Fest Schedule</span>
          <Sparkles className="w-3.5 h-3.5 text-[#dec8a0]" />
        </div>

        <div className="relative w-full max-w-3xl mx-auto mb-1">
          <h1 className="sr-only">CROSSROADS 2k27</h1>
          <div className="w-full h-[92px] sm:h-[118px]">
            <ParticleText
              text="CROSSROADS 2k27"
              particleSize={2}
              density={3}
              color="#ffffff"
              highlightColor="#c88c32"
              highlightMode="motion"
              shape="circle"
              intro="scan"
              scatter={120}
              gatherDuration={1400}
              stagger={280}
              clickBurst
              burstStrength={0.9}
              pointerRepel={34}
              repelRadius={100}
              idleDrift={0.55}
              trigger="hover"
              fontSize="clamp(2.2rem, 5.8vw, 4.3rem)"
              fontWeight={800}
              fontFamily="'Public Sans', sans-serif"
              glow
              className="min-h-[92px] sm:min-h-[118px]"
            />
          </div>
        </div>

        <TempleDivider className="my-3.5" />

        <p className="text-sm sm:text-base text-white/85 max-w-2xl mx-auto leading-relaxed mb-6">
          Day 1 opens with Inauguration followed immediately by Project Exhibition, Reel Making, and
          Rangoli, leading into Day 2 Innovation, Coding, E-Sports, Cultural Showcases &amp; Grand Celebrity Night.
        </p>

        {/* Compact Status & Official Detailed Schedule Poster CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-5 mb-7">
          <div className="relative inline-flex items-center gap-3 px-5 py-2.5 rounded-lg bg-white border border-white/60 shadow-lg">
            <CornerFiligree className="top-1 left-1 opacity-60" />
            <CornerFiligree className="bottom-1 right-1 rotate-180 opacity-60" />
            <div className="w-8 h-8 rounded-md bg-[#223668] flex items-center justify-center text-[#dec8a0]">
              <Clock className="w-4 h-4" />
            </div>
            <div className="text-left">
              <span className="block lc-font-heading text-[9px] tracking-[0.18em] uppercase text-[#6e6e6e] font-bold">
                Fest Countdown
              </span>
              <span className="lc-font-heading text-sm sm:text-base font-black text-[#223668] tracking-wide">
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
                className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded lc-font-heading font-bold text-xs sm:text-sm uppercase tracking-[0.12em] transition-all cursor-pointer inline-flex items-center gap-2 ${
                  isSelected
                    ? 'bg-[#c88c32] text-white shadow-lg border border-[#c88c32]'
                    : 'bg-white text-[#223668] hover:bg-[#f2e8d9] border border-white/80'
                }`}
              >
                <Zap className={`w-3.5 h-3.5 shrink-0 pointer-events-none ${isSelected ? 'text-[#f2e8d9]' : 'text-[#c88c32]'}`} />
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] opacity-85">({tab.count})</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
