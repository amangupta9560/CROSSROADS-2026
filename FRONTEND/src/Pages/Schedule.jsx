import { useEffect, useMemo, useRef, useState } from 'react';
import { motion as Motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Sparkles, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import '../Components/home/lostCivilization.css';
import SeoHead from '../Components/common/SeoHead.jsx';
import SchedulePosterActions from '../Components/common/SchedulePosterActions.jsx';
import FloatingParticles from '../Components/home/FloatingParticles.jsx';
import { TempleDivider } from '../Components/home/OrnamentDivider.jsx';
import { FadeContent, ShinyText, SplitText } from '../Components/home/ReactBitsMotion.jsx';
import { AncientSunDisc } from '../Components/about/JungleCanopyVectors.jsx';
import { SCHEDULE_DATA } from '../Components/schedule/scheduleData.js';
import ScheduleHero from '../Components/schedule/ScheduleHero.jsx';
import ScheduleTimelineSection from '../Components/schedule/ScheduleTimelineSection.jsx';
import { ROUTE_PATHS, SITE_URL, buildBreadcrumbJsonLd } from '../config/siteConfig.js';

export default function Schedule() {
  const [activeDay, setActiveDay] = useState('All');
  const [expandedKey, setExpandedKey] = useState(null);
  const [countdown, setCountdown] = useState('');

  const prefersReduced = useReducedMotion();
  const gatewayRef = useRef(null);

  const { scrollYProgress: gatewayScroll } = useScroll({
    target: gatewayRef,
    offset: ['start end', 'end start'],
  });
  const chestScale = useTransform(gatewayScroll, [0, 1], [1.14, 1.0]);
  const discRotate = useTransform(gatewayScroll, [0, 1], [-20, 26]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Countdown to Feb 26, 2027 10:00 AM IST
  useEffect(() => {
    const eventDate = new Date('2027-02-26T10:00:00+05:30').getTime();
    const update = () => {
      const distance = eventDate - Date.now();
      if (distance < 0) {
        setCountdown('Event Started!');
        return;
      }
      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hrs = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const mins = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((distance % (1000 * 60)) / 1000);
      if (days > 0) setCountdown(`${days}d ${hrs}h ${mins}m`);
      else if (hrs > 0) setCountdown(`${hrs}h ${mins}m ${secs}s`);
      else setCountdown(`${mins}m ${secs}s`);
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleSelectDay = (day, { scrollToTimeline = false } = {}) => {
    setActiveDay(day);
    setExpandedKey(null);
    if (scrollToTimeline) {
      window.requestAnimationFrame(() => {
        document.getElementById('schedule-timeline')?.scrollIntoView({
          behavior: prefersReduced ? 'auto' : 'smooth',
          block: 'start',
        });
      });
    }
  };

  const jsonLd = useMemo(
    () => [
      buildBreadcrumbJsonLd([
        { name: 'Home', path: ROUTE_PATHS.home },
        { name: 'Schedule', path: ROUTE_PATHS.schedule },
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'CROSSROADS 2k27 Two-Day Annual Fest Schedule',
        url: `${SITE_URL}/schedule`,
        itemListElement: [...(SCHEDULE_DATA['Day 1'] || []), ...(SCHEDULE_DATA['Day 2'] || [])].map(
          (slot, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: `${slot.title} (${slot.time})`,
          })
        ),
      },
    ],
    []
  );

  return (
    <main className="lc-root min-h-[100dvh] overflow-x-clip relative selection:bg-[#223668] selection:text-white">
      <SeoHead
        title="Event Schedule (Feb 26–27, 2027) | CROSSROADS 2k27 — HIET Ghaziabad"
        description="View the complete Day 1 (Feb 26, opening with Inauguration, Project Exhibition, Reel Making & Rangoli) and Day 2 (Feb 27, Coding, Robotics, E-Sports & Celebrity Night) schedule for CROSSROADS 2k27 at Hi-Tech Institute of Engineering & Technology Ghaziabad."
        path={ROUTE_PATHS.schedule}
        jsonLd={jsonLd}
      />
      {/* Hero with Quick Day Tabs & Detailed Schedule Image Link */}
      <ScheduleHero
        countdown={countdown}
        scheduleData={SCHEDULE_DATA}
        activeDay={activeDay}
        onSelectDay={handleSelectDay}
      />

      {/* Interactive Two-Day Timetable Explorer */}
      <ScheduleTimelineSection
        scheduleData={SCHEDULE_DATA}
        activeDay={activeDay}
        onSelectDay={handleSelectDay}
        expandedKey={expandedKey}
        setExpandedKey={setExpandedKey}
      />

      {/* Closing Gateway CTA */}
      <section
        id="schedule-gateway"
        ref={gatewayRef}
        aria-label="Schedule Registration Gateway"
        className="relative py-20 sm:py-24 px-4 sm:px-6 lg:px-8 text-center overflow-hidden ss-ocean-section ss-ocean border-t border-white/15 scroll-mt-24"
      >
        <Motion.div
          aria-hidden="true"
          style={!prefersReduced ? { scale: chestScale } : undefined}
          className="absolute inset-0 pointer-events-none will-change-transform"
        >
          <img
            src="/assets/sunstone-fest/prize-trophy.png"
            alt="CROSSROADS 2k27 Grand Prize Pool Trophies"
            loading="lazy"
            className="w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(16,78,115,0.45)_0%,rgba(6,41,62,0.88)_72%,rgba(6,41,62,0.96)_100%)]" />
        </Motion.div>

        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <Motion.div
            style={!prefersReduced ? { rotate: discRotate } : undefined}
            className="w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] opacity-[0.12] text-[#70cbff] will-change-transform"
          >
            <AncientSunDisc className="w-full h-full" />
          </Motion.div>
        </div>

        <FloatingParticles density="sparse" />

        <FadeContent effect="focus" duration={0.9} stagger={0.08} threshold={0.12} className="relative z-10 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-white/12 border border-[#dec8a0]/40 mb-5 shadow-md">
            <Trophy className="w-4 h-4 text-[#dec8a0]" />
            <span className="lc-font-heading text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-[#dec8a0]">
              Celebrate &amp; Shine at CROSSROADS 2k27!
            </span>
            <Sparkles className="w-4 h-4 text-[#dec8a0]" />
          </div>

          <h2 className="lc-font-display text-3xl sm:text-5xl font-extrabold text-white tracking-tight mb-3">
            <SplitText text="RESERVE YOUR" by="chars" stagger={0.03} wordClassName="text-white" />{' '}
            <ShinyText className="text-[#dec8a0]">FEST PASS</ShinyText>
          </h2>

          <TempleDivider className="my-4" />

          <p className="text-sm sm:text-lg text-white/85 max-w-xl mx-auto mb-8">
            Two days of celebrations await across HIET Ghaziabad. Lock your slot before
            registrations close on February 10, 2027.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 max-w-2xl mx-auto">
            <Link
              to={ROUTE_PATHS.register}
              className="flex-1 px-7 py-4 rounded bg-[#c88c32] hover:bg-[#b57b28] text-white lc-font-heading font-bold text-xs sm:text-sm uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 shadow-lg transition-all group"
            >
              <span>Register Your Squad</span>
              <ArrowUpRight
                size={16}
                className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
              />
            </Link>

            <Link
              to="/events"
              className="px-6 py-4 rounded bg-white text-[#223668] hover:bg-[#f2e8d9] lc-font-heading font-bold text-xs sm:text-sm uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 shadow-lg transition-all"
            >
              <span>All 17 Events</span>
              <ArrowRight size={15} className="text-[#c88c32]" />
            </Link>

            <SchedulePosterActions size="lg" showDownload={false} />
          </div>
        </FadeContent>
      </section>
    </main>
  );
}
