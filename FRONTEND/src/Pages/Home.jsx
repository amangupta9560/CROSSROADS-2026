import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import '../Components/home/lostCivilization.css';
import SeoHead from '../Components/common/SeoHead.jsx';
import PreloaderCurtain from '../Components/home/PreloaderCurtain.jsx';
import StackingChapter from '../Components/about/StackingChapter.jsx';
import HeroSection from '../Components/home/HeroSection.jsx';
import FeaturedArenas from '../Components/home/FeaturedArenas.jsx';
import StatsSection from '../Components/home/StatsSection.jsx';
import PrizeShowcase from '../Components/home/PrizeShowcase.jsx';
import LeadershipSection from '../Components/home/LeadershipSection.jsx';
import EducationalPartnersSection from '../Components/home/EducationalPartnersSection.jsx';
import { ScrollExpand } from '../Components/home/ReactBitsMotion.jsx';
import FAQSection from '../Components/home/FAQSection.jsx';
import FinalGateway from '../Components/home/FinalGateway.jsx';
import { faqs } from '../Components/home/homeData.js';
import {
  ROUTE_PATHS,
  buildFestivalJsonLd,
  buildOrganizationJsonLd,
  buildWebsiteJsonLd,
} from '../config/siteConfig.js';

gsap.registerPlugin(ScrollTrigger);

const Home = () => {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    expired: false,
  });

  const [openFAQ, setOpenFAQ] = useState(null);
  const [registrationOpen, setRegistrationOpen] = useState(true);
  const [teamCategory, setTeamCategory] = useState('All');

  const jsonLd = useMemo(
    () => [
      buildOrganizationJsonLd(),
      buildWebsiteJsonLd(),
      buildFestivalJsonLd(),
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
    []
  );

  // Live countdown to February 26, 2027, 09:00 AM IST & backend registration status fetch
  useEffect(() => {
    const controller = new AbortController();

    const calculateTimeLeft = () => {
      const eventDate = new Date('2027-02-26T09:00:00+05:30').getTime();
      const now = Date.now();
      const difference = eventDate - now;

      if (difference > 0) {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);

        setTimeLeft({ days, hours, minutes, seconds, expired: false });
      } else {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, expired: true });
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);

    // Fetch site registration status
    fetch(`${import.meta.env.VITE_BACKEND_URL || ''}/api/settings`, {
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data) => {
        if (data && data.registrationOpen !== undefined) {
          setRegistrationOpen(data.registrationOpen);
        }
      })
      .catch(() => {});

    return () => {
      clearInterval(timer);
      controller.abort();
    };
  }, []);

  // Re-sync ScrollTrigger pin offsets once web fonts / initial layout settle
  useEffect(() => {
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 350);
    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) ScrollTrigger.refresh();
      });
    }
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, []);

  // Re-sync downstream FinalGateway ScrollTrigger when team filter or FAQ changes page height
  useEffect(() => {
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 320);
    return () => window.clearTimeout(id);
  }, [teamCategory, openFAQ]);

  const toggleFAQ = (index) => {
    setOpenFAQ((prev) => (prev === index ? null : index));
  };

  return (
    <main className="lc-root min-h-screen overflow-x-clip relative selection:bg-[#223668] selection:text-white">
      <SeoHead
        title="CROSSROADS 2k27 — Annual Fest | Hi-Tech Institute of Engineering & Technology Ghaziabad"
        description="Join CROSSROADS 2k27, the Annual Fest at Hi-Tech Institute of Engineering & Technology Ghaziabad on February 26–27, 2027. Innovation, coding, robotics, E-Sports, culture, music, dance, fine arts & Celebrity Night. Up to ₹3 Lakh+ in cash prizes. Free registrations open Dec 15, 2026 – Jan 20, 2027."
        path={ROUTE_PATHS.home}
        jsonLd={jsonLd}
      />
      <PreloaderCurtain />
      <HeroSection timeLeft={timeLeft} registrationOpen={registrationOpen} />

      {/* Overlapping Pair 1: StatsSection glides smoothly over FeaturedArenas */}
      <div className="relative">
        <StackingChapter anchorId="arenas" zIndex={10} isFirst>
          <FeaturedArenas />
        </StackingChapter>
        <StackingChapter anchorId="scale" zIndex={20} isLast>
          <StatsSection />
        </StackingChapter>
      </div>

      <PrizeShowcase />

      {/* Overlapping Pair 2: EducationalPartnersSection glides over LeadershipSection */}
      <div className="relative">
        <StackingChapter anchorId="guardians" zIndex={10} isFirst>
          <LeadershipSection teamCategory={teamCategory} setTeamCategory={setTeamCategory} />
        </StackingChapter>
        <StackingChapter anchorId="partners" zIndex={20} isLast>
          <EducationalPartnersSection />
        </StackingChapter>
      </div>

      {/* Scroll-Expand Fullscreen Stage Reveal */}
      <section aria-label="CROSSROADS 2k27 Grand Stage Reveal" className="relative z-10 bg-[#151f38] border-t border-white/15">
        <ScrollExpand
          src="/assets/sunstone-fest/gateway-celebration.jpg"
          alt="CROSSROADS 2k27 Celebrity Night and Amphitheatre Stage at HIET Ghaziabad"
          title="THE GRAND STAGE"
          scrollHint="Scroll to expand stage view"
          startWidth={44}
          startHeight={58}
          startRadius={26}
          endRadius={0}
          mediaZoom={1.32}
          scrollDistance={0.95}
          holdDistance={0.25}
          overlayScrim={0.58}
          useWindowScroll
        >
          <div className="max-w-3xl mx-auto text-white space-y-4">
            <span className="inline-block px-4 py-1.5 rounded-full bg-[#c88c32] text-white lc-font-heading text-[11px] font-bold uppercase tracking-[0.2em] shadow-md">
              Feb 26–27, 2027 • HIET Ghaziabad
            </span>
            <h2 className="lc-font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight drop-shadow-lg">
              ONE CAMPUS. <span className="text-[#dec8a0]">17 COMPETITIONS.</span>
            </h2>
            <p className="text-sm sm:text-lg text-white/90 max-w-xl mx-auto leading-relaxed">
              From Robo Races and Code Puzzles to Live Rock Bands, Fashion Runway &amp;
              Celebrity Night — compete alongside 100+ participating campuses.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/events"
                className="px-6 py-3 rounded-lg bg-[#c88c32] hover:bg-[#b57b28] text-white lc-font-heading text-xs font-bold uppercase tracking-[0.14em] shadow-lg transition-colors"
              >
                Browse All 17 Events
              </Link>
              <Link
                to="/schedule"
                className="px-6 py-3 rounded-lg bg-white text-[#223668] hover:bg-[#f2e8d9] lc-font-heading text-xs font-bold uppercase tracking-[0.14em] shadow-lg transition-colors"
              >
                View 2-Day Schedule
              </Link>
            </div>
          </div>
        </ScrollExpand>
      </section>

      <FAQSection openFAQ={openFAQ} toggleFAQ={toggleFAQ} />
      <FinalGateway registrationOpen={registrationOpen} />
    </main>
  );
};

export default Home;
