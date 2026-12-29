import { useEffect } from 'react';
import { motion as Motion } from 'framer-motion';
import { ArrowRight, Compass, ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import '../Components/home/lostCivilization.css';
import SeoHead from '../Components/common/SeoHead.jsx';
import Breadcrumbs from '../Components/common/Breadcrumbs.jsx';
import FloatingParticles from '../Components/home/FloatingParticles.jsx';
import { CornerFiligree, TempleDivider } from '../Components/home/OrnamentDivider.jsx';
import {
  Magnet,
  ProfileCard,
  ShinyText,
  SplitText,
  SpotlightCard,
} from '../Components/home/ReactBitsMotion.jsx';
import { AncientSunDisc } from '../Components/about/JungleCanopyVectors.jsx';
import { institutionalPartners, teamMembers } from '../Components/home/homeData.js';
import { ROUTE_PATHS, SITE_URL, buildBreadcrumbJsonLd } from '../config/siteConfig.js';

const Team = () => {
  const { hash } = useLocation();

  useEffect(() => {
    if (hash === '#techfusion') {
      const target = document.getElementById('techfusion');
      if (target) {
        window.setTimeout(() => {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 120);
      }
    }
  }, [hash]);

  const jsonLd = [
    buildBreadcrumbJsonLd([
      { name: 'Home', path: ROUTE_PATHS.home },
      { name: 'Leadership & Team', path: ROUTE_PATHS.team },
    ]),
    {
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      name: 'CROSSROADS 2k27 Leadership & Organizing Team',
      url: `${SITE_URL}/team`,
      about: { '@id': `${SITE_URL}/#organization` },
    },
  ];

  return (
    <main className="lc-root relative py-28 sm:py-32 px-4 sm:px-6 lg:px-8 bg-[#f5f6fa] text-[#0d0d0d] min-h-screen overflow-hidden selection:bg-[#223668] selection:text-white">
      <SeoHead
        title="Leadership Council & Faculty Team | CROSSROADS 2k27 — HIET Ghaziabad"
        description="Meet the Hi-Tech Institute of Engineering & Technology Ghaziabad executive leadership council, Heads of Department, and program heads guiding CROSSROADS 2k27 Annual Fest."
        path={ROUTE_PATHS.team}
        jsonLd={jsonLd}
      />

      {/* Subtle Sunstone Geometric Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            'radial-gradient(rgba(34, 54, 104, 0.08) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/75 via-transparent to-[#f2e8d9]/65"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-24 -translate-x-1/2 w-[36rem] h-[36rem] opacity-[0.06] text-[#223668]"
      >
        <AncientSunDisc className="w-full h-full lc-animate-spin-slow" />
      </div>
      <FloatingParticles density="sparse" />

      <div className="relative z-10 max-w-7xl mx-auto">
        <div className="text-center mb-12 sm:mb-16">
          <div className="mb-5 flex justify-center">
            <Breadcrumbs
              items={[
                { name: 'Home', path: ROUTE_PATHS.home },
                { name: 'Leadership & Team' },
              ]}
            />
          </div>

          <Motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-[#223668]/15 shadow-xs mb-5"
          >
            <Compass className="w-3.5 h-3.5 text-[#c88c32]" />
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#223668] font-bold">
              HIET Council &amp; Patronage
            </span>
          </Motion.div>

          <h1 className="lc-font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#0d0d0d] mb-3">
            <SplitText text="COUNCIL &" immediate by="chars" stagger={0.025} wordClassName="text-[#0d0d0d]" />{' '}
            <ShinyText className="text-[#c88c32]">LEADERSHIP TEAM</ShinyText>
          </h1>

          <TempleDivider className="my-4" />

          <Motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.65 }}
            className="text-sm sm:text-lg text-[#6e6e6e] max-w-2xl mx-auto leading-relaxed px-2"
          >
            Visionary patrons, academic mentors, Heads of Department, and faculty leaders guiding
            CROSSROADS 2k27 Annual Fest at Hi-Tech Institute of Engineering &amp; Technology Ghaziabad.
          </Motion.p>

          {/* Host Institution, Powered By & Tech Club Cards */}
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-5 mt-8">
            {institutionalPartners.map((partner) => (
              <a
                key={partner.title}
                href={partner.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 px-4 py-2.5 rounded-lg bg-white border border-[#0d0d0d]/10 hover:border-[#223668]/35 transition-all duration-300 shadow-[4px_4px_12px_rgba(13,13,13,0.05)] hover:-translate-y-0.5"
              >
                <div className="bg-[#f5f6fa] border border-[#0d0d0d]/5 p-1.5 rounded-md flex items-center justify-center">
                  <img
                    src={partner.logo}
                    alt={`${partner.alt} Official Emblem`}
                    className="h-8 sm:h-9 w-auto object-contain max-w-[110px]"
                  />
                </div>
                <div className="text-left">
                  <span className="text-[10px] uppercase tracking-[0.14em] text-[#c88c32] font-bold block">
                    {partner.eyebrow}
                  </span>
                  <span className="lc-font-heading text-xs sm:text-sm font-bold text-[#223668] group-hover:text-[#c88c32] transition-colors block">
                    {partner.title}
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* Leadership Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-7">
          {teamMembers.map((member, index) => (
            <ProfileCard
              key={member.name}
              maxTilt={7}
              delay={Math.min((index % 4) * 0.06, 0.24)}
              glowColor="rgba(200, 140, 50, 0.22)"
              className="rounded-xl overflow-hidden bg-white border border-[#223668]/12 shadow-[4px_6px_16px_rgba(13,13,13,0.06)] hover:border-[#c88c32]/55 hover:shadow-[0_18px_38px_rgba(34,54,104,0.16)] transition-colors duration-300 flex flex-col"
            >
              <span
                aria-hidden="true"
                className="absolute top-0 inset-x-0 h-[3px] z-30 bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#223668] opacity-35 group-hover:opacity-100 transition-opacity duration-300"
              />
              <CornerFiligree className="top-2 left-2 z-20 opacity-65 group-hover:opacity-100 transition-opacity" />

              {member.featured && (
                <div className="absolute top-3 right-3 z-20 px-2.5 py-1 rounded bg-[#223668] border border-[#dec8a0]/35 shadow-md">
                  <span className="text-[10px] font-bold text-[#dec8a0] flex items-center gap-1 uppercase tracking-[0.12em]">
                    <Sparkles className="w-3 h-3 animate-pulse" />
                    Leadership
                  </span>
                </div>
              )}

              <div className="relative h-64 sm:h-72 overflow-hidden bg-[#f5f6fa]">
                <img
                  src={member.image}
                  alt={`${member.name} — ${member.role}, ${member.dept}`}
                  loading="lazy"
                  className="w-full h-full object-cover object-top transition-all duration-700 group-hover:scale-108 group-hover:contrast-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-white/55 via-transparent to-transparent" />
              </div>

              <div className="relative p-5 text-center border-t border-[#223668]/10 flex-1 flex flex-col justify-between bg-white">
                <div>
                  <h2 className="lc-font-heading text-lg font-bold text-[#223668] mb-2 group-hover:text-[#c88c32] transition-colors leading-snug">
                    {member.name}
                  </h2>
                  <div className="inline-block px-3 py-1 rounded-xl bg-[#f5f6fa] group-hover:bg-[#f2e8d9]/65 border border-[#223668]/15 group-hover:border-[#c88c32]/45 mb-2 transition-colors">
                    <span className="text-[#c88c32] font-bold text-[11px] sm:text-xs uppercase tracking-[0.06em] leading-snug block">
                      {member.role}
                    </span>
                  </div>
                </div>
                <p className="text-[#6e6e6e] text-xs mt-1 leading-relaxed">{member.dept}</p>
              </div>
            </ProfileCard>
          ))}
        </div>

        {/* Team Tech Fusion Official Club Spotlight */}
        <SpotlightCard
          glowColor="rgba(34, 54, 104, 0.14)"
          className="mt-14 scroll-mt-28 rounded-xl bg-white border border-[#223668]/20 shadow-[4px_4px_20px_rgba(34,54,104,0.08)] p-6 sm:p-8 max-w-4xl mx-auto"
        >
          <section
            id="techfusion"
            aria-label="Team Tech Fusion — Official Tech Club"
            className="flex flex-col sm:flex-row items-center justify-between gap-6"
          >
            <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
              <div className="p-3 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 shrink-0">
                <img
                  src="/techfusion.png"
                  alt="Team Tech Fusion Official Emblem"
                  className="h-16 sm:h-20 w-auto object-contain"
                />
              </div>
              <div>
                <span className="inline-block px-3 py-0.5 rounded-full bg-[#f2e8d9] border border-[#c88c32]/40 text-[#9c691b] text-[10px] font-bold uppercase tracking-[0.16em] mb-2">
                  Tech Club · Est. 2024
                </span>
                <h2 className="lc-font-display text-xl sm:text-2xl font-extrabold text-[#223668]">
                  Team Tech Fusion
                </h2>
                <p className="text-xs sm:text-sm text-[#6e6e6e] mt-1 max-w-lg leading-relaxed">
                  Official Tech Club of Hi-Tech Institute of Engineering &amp; Technology Ghaziabad —
                  designing, engineering, and managing the CROSSROADS 2k27 digital web experience.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 shrink-0">
              <Magnet strength={0.18}>
                <a
                  href="https://www.linkedin.com/company/hi-tech-institute-of-engineering-and-technology/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rb-specular-btn px-4 py-2.5 rounded-lg bg-[#223668] hover:bg-[#16254b] text-white lc-font-heading text-xs font-bold uppercase tracking-[0.1em] inline-flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <span>LinkedIn</span>
                  <ExternalLink size={13} />
                </a>
              </Magnet>
              <Magnet strength={0.18}>
                <a
                  href="https://www.instagram.com/hitech_college_"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-lg bg-[#f5f6fa] hover:bg-[#eef1f8] text-[#223668] border border-[#223668]/20 lc-font-heading text-xs font-bold uppercase tracking-[0.1em] inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Instagram</span>
                  <ExternalLink size={13} className="text-[#c88c32]" />
                </a>
              </Magnet>
            </div>
          </section>
        </SpotlightCard>

        {/* Internal Cross-Links Band */}
        <div className="mt-10 text-center bg-white border border-[#223668]/15 shadow-[4px_4px_16px_rgba(34,54,104,0.08)] rounded-xl p-7 sm:p-9 max-w-4xl mx-auto">
          <p className="text-[#222222]/85 text-sm sm:text-base mb-5 font-medium">
            Explore all 17 Annual Fest events or register your squad free of cost for February
            26–27, 2027.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to={ROUTE_PATHS.register}
              className="px-6 py-3 rounded bg-[#c88c32] hover:bg-[#b57b28] text-white lc-font-heading font-bold text-xs uppercase tracking-[0.14em] inline-flex items-center gap-2 shadow-md transition-colors"
            >
              <span>Register Your Squad</span>
              <ArrowRight size={14} />
            </Link>
            <Link
              to={ROUTE_PATHS.events}
              className="lc-stone-btn lc-font-heading px-6 py-3 rounded font-bold text-xs uppercase tracking-[0.14em] inline-flex items-center gap-2"
            >
              <span>Explore 17 Events</span>
              <ArrowRight size={14} className="text-[#c88c32]" />
            </Link>
            <Link
              to={ROUTE_PATHS.contact}
              className="lc-stone-btn lc-font-heading px-6 py-3 rounded font-bold text-xs uppercase tracking-[0.14em] inline-flex items-center gap-2"
            >
              <span>Contact Organizers</span>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
};

export default Team;
