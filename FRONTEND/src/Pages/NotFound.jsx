import { Compass, Home as HomeIcon, Calendar, Layers, ShieldAlert, ArrowRight, Users, Mail } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import '../Components/home/lostCivilization.css';
import SeoHead from '../Components/common/SeoHead.jsx';
import Breadcrumbs from '../Components/common/Breadcrumbs.jsx';
import FloatingParticles from '../Components/home/FloatingParticles.jsx';
import { TempleDivider } from '../Components/home/OrnamentDivider.jsx';
import { AncientSunDisc } from '../Components/about/JungleCanopyVectors.jsx';
import { ROUTE_PATHS, buildBreadcrumbJsonLd } from '../config/siteConfig.js';

const QUICK_DESTINATIONS = [
  { label: 'Fest Home', to: ROUTE_PATHS.home, icon: HomeIcon, desc: 'Annual Fest overview & countdown' },
  { label: '17 Annual Events', to: ROUTE_PATHS.events, icon: Layers, desc: 'Innovation, coding, E-Sports, culture, music & dance tracks' },
  { label: 'Event Schedule', to: ROUTE_PATHS.schedule, icon: Calendar, desc: 'Day 1 & Day 2 timetable' },
  { label: 'Squad Registration', to: ROUTE_PATHS.register, icon: Compass, desc: 'Register free before Jan 20, 2027' },
  { label: 'Leadership & Team', to: ROUTE_PATHS.team, icon: Users, desc: 'HIET leadership & Heads of Department' },
  { label: 'Contact Support', to: ROUTE_PATHS.contact, icon: Mail, desc: 'Team Tech Fusion helpdesk' },
];

export default function NotFound() {
  const location = useLocation();

  return (
    <main className="lc-root min-h-[92dvh] bg-[#f5f6fa] text-[#0d0d0d] flex flex-col items-center justify-center px-4 sm:px-6 pt-32 pb-20 relative overflow-hidden selection:bg-[#223668] selection:text-white">
      <SeoHead
        title="404 — Page Not Found | CROSSROADS 2k27"
        description="The requested CROSSROADS 2k27 page could not be found. Explore the official HIET Ghaziabad Annual Fest events, schedule, leadership team, or squad registration."
        path={location.pathname}
        robots="noindex, nofollow"
        jsonLd={buildBreadcrumbJsonLd([
          { name: 'Home', path: ROUTE_PATHS.home },
          { name: '404 Not Found', path: location.pathname },
        ])}
      />

      {/* Atmospheric Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/75 via-transparent to-[#f2e8d9]/65"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.06] text-[#223668]"
      >
        <AncientSunDisc className="w-[34rem] h-[34rem] lc-animate-spin-slow" />
      </div>
      <FloatingParticles density="sparse" />

      <div className="relative z-10 w-full max-w-4xl mx-auto text-center">
        <div className="mb-5 flex justify-center">
          <Breadcrumbs
            items={[
              { name: 'Home', path: ROUTE_PATHS.home },
              { name: '404 — Page Not Found' },
            ]}
          />
        </div>

        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-[#223668]/15 text-[#223668] font-mono text-[11px] uppercase tracking-[0.2em] font-bold mb-4 shadow-xs">
          <ShieldAlert size={14} className="text-[#c88c32]" />
          <span>Error 404 • Uncharted Page Route</span>
        </span>

        <h1 className="lc-font-display text-4xl sm:text-6xl font-extrabold tracking-tight text-[#0d0d0d] mb-3">
          PAGE <span className="text-[#c88c32]">NOT FOUND</span>
        </h1>

        <TempleDivider className="my-4" />

        <p className="text-sm sm:text-lg text-[#6e6e6e] max-w-xl mx-auto mb-8 leading-relaxed">
          The page coordinate{' '}
          <code className="px-2 py-0.5 rounded bg-white border border-[#223668]/20 text-[#223668] text-xs font-mono font-bold">
            {location.pathname}
          </code>{' '}
          does not exist or may have moved to a new festival section.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mb-12">
          <Link
            to={ROUTE_PATHS.home}
            className="lc-gold-btn lc-font-heading px-7 py-3.5 rounded font-bold text-xs sm:text-sm uppercase tracking-[0.14em] inline-flex items-center gap-2 shadow-md"
          >
            <HomeIcon size={15} />
            <span>Return to Home</span>
          </Link>
          <Link
            to={ROUTE_PATHS.events}
            className="lc-stone-btn lc-font-heading px-7 py-3.5 rounded font-bold text-xs sm:text-sm uppercase tracking-[0.14em] inline-flex items-center gap-2"
          >
            <span>Browse 17 Events</span>
            <ArrowRight size={15} className="text-[#c88c32]" />
          </Link>
        </div>

        {/* Clean Internal Navigation Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-left">
          {QUICK_DESTINATIONS.map((dest) => {
            const Icon = dest.icon;
            return (
              <Link
                key={dest.to}
                to={dest.to}
                className="group p-4 rounded-lg bg-white border border-[#0d0d0d]/10 shadow-[4px_4px_12px_rgba(13,13,13,0.05)] hover:border-[#223668]/35 transition-all duration-300 flex items-start gap-3"
              >
                <div className="w-9 h-9 rounded-md bg-[#f5f6fa] border border-[#223668]/15 flex items-center justify-center text-[#c88c32] shrink-0 group-hover:bg-[#223668] group-hover:text-white transition-colors">
                  <Icon size={16} />
                </div>
                <div className="min-w-0">
                  <h2 className="lc-font-heading text-xs sm:text-sm font-bold text-[#223668] group-hover:text-[#c88c32] transition-colors">
                    {dest.label}
                  </h2>
                  <p className="text-[11px] text-[#6e6e6e] mt-0.5 leading-snug">{dest.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </main>
  );
}
