import { useEffect, useMemo, useRef, useState } from 'react';
import { motion as Motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Compass } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import '../Components/home/lostCivilization.css';
import SeoHead from '../Components/common/SeoHead.jsx';
import SchedulePosterActions from '../Components/common/SchedulePosterActions.jsx';
import StackingChapter from '../Components/about/StackingChapter.jsx';
import FloatingParticles from '../Components/home/FloatingParticles.jsx';
import { TempleDivider } from '../Components/home/OrnamentDivider.jsx';
import { AncientSunDisc } from '../Components/about/JungleCanopyVectors.jsx';
import { eventsList } from '../Components/events/eventsData.js';
import EventsHero from '../Components/events/EventsHero.jsx';
import EventsGridSection from '../Components/events/EventsGridSection.jsx';
import HallOfFameSection from '../Components/events/HallOfFameSection.jsx';
import EventDetailModal from '../Components/events/EventDetailModal.jsx';
import EventsScrollProgress from '../Components/events/EventsScrollProgress.jsx';
import NotFound from './NotFound.jsx';
import {
  INSTITUTE_INFO,
  OG_IMAGE_URL,
  ROUTE_PATHS,
  SITE_URL,
  buildBreadcrumbJsonLd,
  normalizeEventUrlSlug,
} from '../config/siteConfig.js';

const Events = () => {
  const { eventSlug } = useParams();
  const navigate = useNavigate();

  const [filter, setFilter] = useState('All');
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    expired: false,
  });
  const [siteSettings, setSiteSettings] = useState({
    registrationOpen: true,
    eventStatus: {},
  });

  const normalizedSlug = eventSlug ? normalizeEventUrlSlug(eventSlug) : '';
  const selectedEvent = useMemo(() => {
    if (!normalizedSlug) return null;
    return (
      eventsList.find(
        (ev) => ev.urlSlug === normalizedSlug || ev.eventSlug === normalizedSlug
      ) || null
    );
  }, [normalizedSlug]);

  const isInvalidSlug = Boolean(eventSlug && !selectedEvent);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${import.meta.env.VITE_BACKEND_URL || ''}/api/settings`, {
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data) => {
        if (data) setSiteSettings(data);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const targetDate = new Date('2027-02-05T09:00:00+05:30').getTime();
    const updateTimer = () => {
      const now = Date.now();
      const difference = targetDate - now;
      if (difference <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, expired: true });
        return;
      }
      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);
      setTimeLeft({ days, hours, minutes, seconds, expired: false });
    };

    updateTimer();
    const timerId = setInterval(updateTimer, 1000);
    return () => clearInterval(timerId);
  }, []);

  useEffect(() => {
    if (!selectedEvent) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') navigate(ROUTE_PATHS.events);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedEvent, navigate]);

  const prefersReducedMotion = useReducedMotion();
  const gatewayRef = useRef(null);
  const { scrollYProgress: gatewayScroll } = useScroll({
    target: gatewayRef,
    offset: ['start end', 'end start'],
  });
  const gatewayScale = useTransform(gatewayScroll, [0, 1], [1.14, 1.0]);
  const discRotate = useTransform(gatewayScroll, [0, 1], [-22, 26]);
  const leftGateX = useTransform(gatewayScroll, [0, 0.7], ['0%', '-18%']);
  const rightGateX = useTransform(gatewayScroll, [0, 0.7], ['0%', '18%']);

  const jsonLd = useMemo(() => {
    if (selectedEvent) {
      return [
        buildBreadcrumbJsonLd([
          { name: 'Home', path: ROUTE_PATHS.home },
          { name: 'Events', path: ROUTE_PATHS.events },
          { name: selectedEvent.name, path: `/events/${selectedEvent.urlSlug}` },
        ]),
        {
          '@context': 'https://schema.org',
          '@type': 'Event',
          name: `${selectedEvent.name} — CROSSROADS 2k27`,
          description: selectedEvent.details.description,
          startDate: selectedEvent.startDateIso || '2027-02-05T10:00:00+05:30',
          endDate: selectedEvent.endDateIso || '2027-02-05T14:00:00+05:30',
          eventStatus: 'https://schema.org/EventScheduled',
          eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
          isAccessibleForFree: true,
          image: [OG_IMAGE_URL],
          url: `${SITE_URL}/events/${selectedEvent.urlSlug}`,
          location: {
            '@type': 'Place',
            name: `${selectedEvent.details.location}, ${INSTITUTE_INFO.name}`,
            address: {
              '@type': 'PostalAddress',
              streetAddress: INSTITUTE_INFO.streetAddress,
              addressLocality: INSTITUTE_INFO.city,
              addressRegion: INSTITUTE_INFO.region,
              postalCode: INSTITUTE_INFO.postalCode,
              addressCountry: INSTITUTE_INFO.country,
            },
          },
          organizer: { '@id': `${SITE_URL}/#organization` },
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'INR',
            availability: 'https://schema.org/InStock',
            url: selectedEvent.eventSlug
              ? `${SITE_URL}/register?event=${selectedEvent.eventSlug}`
              : `${SITE_URL}/schedule`,
          },
        },
      ];
    }

    return [
      buildBreadcrumbJsonLd([
        { name: 'Home', path: ROUTE_PATHS.home },
        { name: 'Events', path: ROUTE_PATHS.events },
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'CROSSROADS 2k27 Official Annual Fest Events',
        numberOfItems: eventsList.length,
        itemListElement: eventsList.map((ev, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: ev.name,
          url: `${SITE_URL}/events/${ev.urlSlug}`,
        })),
      },
    ];
  }, [selectedEvent]);

  if (isInvalidSlug) {
    return <NotFound />;
  }

  const categories = ['All', 'Cultural', 'Innovation', 'Adventure', 'Ceremony'];
  const filteredEvents =
    filter === 'All' ? eventsList : eventsList.filter((e) => e.category === filter);

  const handleSelectEvent = (ev) => {
    navigate(`/events/${ev.urlSlug}`);
  };

  const handleCloseModal = () => {
    navigate(ROUTE_PATHS.events);
  };

  return (
    <main className="lc-root min-h-[100dvh] overflow-x-clip relative selection:bg-[#223668] selection:text-white">
      <SeoHead
        title={
          selectedEvent
            ? `${selectedEvent.name} (${selectedEvent.dayBadge}) | CROSSROADS 2k27 — HIET Ghaziabad`
            : 'Events & 17 Annual Fest Lineup | CROSSROADS 2k27 — HIET Ghaziabad × Sunstone'
        }
        description={
          selectedEvent
            ? `${selectedEvent.details.description} Venue: ${selectedEvent.details.location}. Free registration for students at HIET Ghaziabad.`
            : 'Explore all 17 Annual Fest events — dance, rock band, rangoli, reels, nukkad-natak, fashion show, youth parliament, coding, robotics, esports, treasure hunt, and Celebrity Night & Flower Holi at CROSSROADS 2k27 (Feb 05–06, 2027) at HIET Ghaziabad.'
        }
        path={selectedEvent ? `/events/${selectedEvent.urlSlug}` : ROUTE_PATHS.events}
        jsonLd={jsonLd}
      />

      <EventsScrollProgress />

      {/* Stacked Chapter 01: Events Hero & Countdown */}
      <StackingChapter anchorId="events-hero" zIndex={10} isFirst disableSticky>
        <EventsHero timeLeft={timeLeft} selectedEvent={selectedEvent} />
      </StackingChapter>

      {/* Stacked Chapter 02: 17 Flagship Events & Filter Grid */}
      <StackingChapter anchorId="events-arenas" zIndex={20} disableSticky>
        <EventsGridSection
          categories={categories}
          filter={filter}
          setFilter={setFilter}
          filteredEvents={filteredEvents}
          onSelectEvent={handleSelectEvent}
        />
      </StackingChapter>

      {/* Stacked Chapter 03: Hall of Fame */}
      <StackingChapter anchorId="events-hall" zIndex={30} disableSticky>
        <HallOfFameSection />
      </StackingChapter>

      {/* Stacked Chapter 04: Final Registration Gateway */}
      <StackingChapter anchorId="events-gateway" zIndex={40} isLast>
        <section
          ref={gatewayRef}
          aria-label="Events Registration Gateway"
          className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8 text-center overflow-hidden ss-navy-section ss-dark"
        >
          <Motion.div
            aria-hidden="true"
            style={!prefersReducedMotion ? { scale: gatewayScale } : undefined}
            className="absolute inset-0 pointer-events-none will-change-transform"
          >
            <img
              src="/assets/sunstone-fest/gateway-celebration.jpg"
              alt="CROSSROADS 2k27 Annual Fest Celebration"
              loading="lazy"
              className="w-full h-full object-cover opacity-45"
            />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(34,54,104,0.52)_0%,rgba(22,37,75,0.88)_70%,rgba(21,31,56,0.97)_100%)]" />
          </Motion.div>

          {/* Scroll-parting navy curtain overlays */}
          {!prefersReducedMotion && (
            <>
              <Motion.div
                aria-hidden="true"
                style={{ x: leftGateX }}
                className="hidden md:block absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-[#151f38]/95 to-transparent pointer-events-none z-[1] will-change-transform"
              />
              <Motion.div
                aria-hidden="true"
                style={{ x: rightGateX }}
                className="hidden md:block absolute inset-y-0 right-0 w-1/4 bg-gradient-to-l from-[#151f38]/95 to-transparent pointer-events-none z-[1] will-change-transform"
              />
            </>
          )}

          {/* Rotating Sunburst Halo behind CTA */}
          <div
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center pointer-events-none z-[1]"
          >
            <Motion.div
              style={!prefersReducedMotion ? { rotate: discRotate } : undefined}
              className="w-[380px] h-[380px] sm:w-[520px] sm:h-[520px] opacity-[0.12] text-[#dec8a0] will-change-transform"
            >
              <AncientSunDisc className="w-full h-full" />
            </Motion.div>
          </div>
          <FloatingParticles density="sparse" />

          <div className="relative z-10 max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-[#dec8a0]/40 text-[#dec8a0] text-[10px] sm:text-[11px] uppercase tracking-[0.2em] font-bold mb-4">
              <Compass size={13} className="text-[#c88c32]" />
              <span>Registrations Open • Jan 10 – Jan 31, 2027</span>
            </span>

            <h2 className="lc-font-display text-3xl sm:text-5xl font-extrabold text-white tracking-tight mb-3">
              READY TO JOIN <span className="text-[#dec8a0]">CROSSROADS 2k27?</span>
            </h2>

            <TempleDivider className="my-4" />

            <p className="text-sm sm:text-lg text-white/85 max-w-xl mx-auto mb-8">
              Choose your favorite Annual Fest events, check official guidelines, and register your
              squad free of cost.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 max-w-2xl mx-auto">
              {siteSettings.registrationOpen ? (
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
              ) : (
                <button
                  type="button"
                  disabled
                  className="flex-1 px-7 py-4 rounded bg-white/15 border border-white/25 text-white/60 font-bold text-xs uppercase tracking-[0.14em] cursor-not-allowed"
                >
                  Registrations Paused
                </button>
              )}

              <Link
                to={ROUTE_PATHS.schedule}
                className="px-6 py-4 rounded bg-white text-[#223668] hover:bg-[#f2e8d9] lc-font-heading font-bold text-xs sm:text-sm uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 shadow-lg transition-all"
              >
                <span>View Schedule</span>
                <ArrowRight size={15} className="text-[#c88c32]" />
              </Link>

              <SchedulePosterActions size="lg" showDownload={false} />
            </div>
          </div>
        </section>
      </StackingChapter>

      {/* Event Detail Modal synced with clean /events/:eventSlug URL */}
      <EventDetailModal
        selectedEvent={selectedEvent}
        onClose={handleCloseModal}
        siteSettings={siteSettings}
      />
    </main>
  );
};

export default Events;
