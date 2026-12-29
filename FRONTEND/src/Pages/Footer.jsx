import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import {
  Linkedin,
  Youtube,
  Instagram,
  Mail,
  ArrowUp,
  MapPin,
  Calendar,
  Award,
  Clock,
  Phone,
  Compass,
} from 'lucide-react';
import '../Components/home/lostCivilization.css';
import { CornerFiligree, TempleDivider } from '../Components/home/OrnamentDivider.jsx';
import {
  LogoLoop,
  Magnet,
  ShinyText,
  SplitText,
  SpotlightCard,
} from '../Components/home/ReactBitsMotion.jsx';

const FOOTER_LOOP_ITEMS = [
  'CROSSROADS 2K27 • FEB 26–27',
  '17 ANNUAL FEST COMPETITIONS',
  'UP TO ₹3 LAKH IN CASH PRIZES',
  '100+ PARTICIPATING CAMPUSES',
  'HIET GHAZIABAD • NH-9',
  'MANAGED BY TEAM TECH FUSION',
];

const Footer = () => {
  const [hoveredEventIdx, setHoveredEventIdx] = useState(null);
  const events = [
    { label: 'Project Exhibition', slug: 'project-exhibition' },
    { label: 'Coding Competition', slug: 'code-puzzle' },
    { label: 'Robot Competition', slug: 'robo-race' },
    { label: 'Poster Making', slug: 'technical-poster' },
    { label: 'Online Game', slug: 'online-game' },
    { label: 'Reel Making', slug: 'short-film-making' },
    { label: 'Solo Dance', slug: 'dance-competition' },
    { label: 'Group Dance', slug: 'cultural-events' },
    { label: 'Rock Band', slug: 'rock-band' },
    { label: 'Rangoli', slug: 'rangoli-competition' },
    { label: 'Food Without Fire', slug: 'food-without-fire' },
    { label: 'Youth Parliament', slug: 'youth-parliament' },
    { label: 'Ad-Mad Show', slug: 'ad-mad-show' },
    { label: 'Nukkad-Natak', slug: 'nukkad-natak' },
    { label: 'Fashion Show', slug: 'fashion-show' },
    { label: 'Treasure Hunt', slug: 'treasure-hunt' },
    { label: 'Celebrity Night', slug: 'closing-ceremony' },
  ];

  const quickLinks = [
    { label: 'Home', path: '/' },
    { label: 'About', path: '/about' },
    { label: 'Events', path: '/events' },
    { label: 'Schedule', path: '/schedule' },
    { label: 'Team', path: '/team' },
    { label: 'Register', path: '/register' },
    { label: 'Student Portal', path: '/student/login' },
    { label: 'Coordinator Portal', path: '/coordinator/login' },
    { label: 'Contact', path: '/contact' },
  ];

  const socialLinks = [
    {
      name: 'LinkedIn',
      icon: Linkedin,
      url: 'https://www.linkedin.com/company/hi-tech-institute-of-engineering-and-technology/',
    },
    {
      name: 'YouTube',
      icon: Youtube,
      url: 'https://www.youtube.com/@hietgroup',
    },
    {
      name: 'Instagram',
      icon: Instagram,
      url: 'https://www.instagram.com/hitech_college_',
    },
    {
      name: 'Email',
      icon: Mail,
      url: 'mailto:crossroads2k27@hietgroup.org',
    },
  ];

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative bg-[#f5f6fa] text-[#222222] overflow-hidden border-t border-[#223668]/12">
      {/* Seamless LogoLoop Fest Highlight Strip */}
      <div className="bg-[#151f38] border-b border-[#dec8a0]/25 py-2.5 text-[#dec8a0]">
        <LogoLoop
          items={FOOTER_LOOP_ITEMS}
          speedSeconds={34}
          pauseOnHover
          itemClassName="lc-font-heading text-[10px] sm:text-xs font-bold uppercase tracking-[0.18em]"
        />
      </div>

      {/* Subtle Top Sunstone Accent Line */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#223668] pointer-events-none"
      />

      <div className="relative z-10 w-full px-4 sm:px-6 lg:px-8 pt-12 sm:pt-14 pb-10">
        <div className="max-w-7xl mx-auto">
          {/* Tech Fusion Management Credit Block */}
          <Motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="border-b border-[#0d0d0d]/10 pb-9 mb-9"
          >
            <div className="text-center mb-5">
              <span className="inline-flex items-center gap-2 text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[#223668] font-bold px-3.5 py-1 rounded-full bg-white border border-[#223668]/15 shadow-xs mb-2.5">
                <Compass size={12} className="text-[#c88c32]" />
                <span>Tech Club</span>
              </span>
              <h3 className="lc-font-heading text-base sm:text-xl font-bold text-[#0d0d0d] tracking-tight">
                Website is Managed by Tech Fusion
              </h3>
            </div>

            <div className="flex justify-center">
              <SpotlightCard
                glowColor="rgba(200, 140, 50, 0.16)"
                className="rounded-xl bg-white border border-[#223668]/15 hover:border-[#c88c32] transition-all duration-300 shadow-[4px_4px_12px_rgba(13,13,13,0.05)] hover:shadow-[0_14px_30px_rgba(34,54,104,0.14)] max-w-md w-full"
              >
                <Link
                  to="/team#techfusion"
                  onClick={scrollToTop}
                  className="group relative inline-flex items-center gap-4 px-5 sm:px-7 py-4 w-full justify-center"
                >
                  <div className="bg-[#f5f6fa] border border-[#0d0d0d]/5 p-2 rounded-lg flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300">
                    <img
                      src="/techfusion.png"
                      alt="Website is Managed by Team Tech Fusion"
                      loading="lazy"
                      className="h-11 sm:h-12 w-auto object-contain max-w-[130px]"
                    />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="text-[10px] uppercase tracking-[0.14em] text-[#c88c32] font-bold block">
                      Official Tech Club · Est. 2024
                    </span>
                    <span className="lc-font-heading text-sm sm:text-base font-bold text-[#223668] group-hover:text-[#c88c32] transition-colors block truncate">
                      Team Tech Fusion
                    </span>
                    <span className="text-[11px] text-[#6e6e6e] block">
                      Click to explore Club &amp; Team page →
                    </span>
                  </div>
                </Link>
              </SpotlightCard>
            </div>
          </Motion.div>

          {/* Main 3-Column Sunstone Footer Grid */}
          <Motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10 mb-8"
          >
            {/* Column 1: Events (FlowingMenu gliding highlight band) */}
            <div className="space-y-3.5">
              <h3 className="lc-font-heading text-base md:text-lg font-bold text-[#223668] relative inline-block pb-1.5 tracking-wide uppercase">
                Fest Events
                <span className="absolute bottom-0 left-0 w-14 h-[2px] bg-[#c88c32]" />
              </h3>
              <div
                onMouseLeave={() => setHoveredEventIdx(null)}
                className="grid grid-cols-2 gap-x-2 gap-y-1"
              >
                {events.map((event, idx) => (
                  <Link
                    key={event.slug}
                    to={`/events/${event.slug}`}
                    onMouseEnter={() => setHoveredEventIdx(idx)}
                    className="group relative flex items-center gap-2 text-xs text-[#222222]/85 hover:text-[#223668] transition-colors duration-200 px-2 py-1.5 rounded-md font-medium"
                  >
                    {hoveredEventIdx === idx && (
                      <Motion.span
                        layoutId="footerFlowingEventBg"
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-md bg-white border border-[#223668]/15 shadow-xs"
                      />
                    )}
                    <span className="relative z-10 w-1.5 h-1.5 rotate-45 bg-[#c88c32]/75 group-hover:bg-[#223668] group-hover:scale-125 transition-all duration-200 shrink-0" />
                    <span className="relative z-10 group-hover:translate-x-0.5 transition-transform duration-200 truncate">
                      {event.label}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Column 2: Quick Links, Connect & Follow Us */}
            <div className="space-y-6">
              <div>
                <h3 className="lc-font-heading text-base md:text-lg font-bold text-[#223668] relative inline-block pb-1.5 mb-3 tracking-wide uppercase">
                  Quick Links
                  <span className="absolute bottom-0 left-0 w-14 h-[2px] bg-[#c88c32]" />
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {quickLinks.map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      className="text-xs font-semibold text-[#22366a]/85 hover:text-[#c88c32] transition-colors py-1"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 text-xs text-[#222222]">
                <h3 className="lc-font-heading text-base md:text-lg font-bold text-[#223668] relative inline-block pb-1.5 mb-1 tracking-wide uppercase">
                  Connect &amp; Follow Us
                  <span className="absolute bottom-0 left-0 w-14 h-[2px] bg-[#c88c32]" />
                </h3>

                <div className="flex flex-col gap-2 pb-2">
                  <a
                    href="mailto:crossroads2k27@hietgroup.org"
                    className="inline-flex items-center gap-2 text-[#222222] hover:text-[#223668] font-medium transition-colors w-fit"
                  >
                    <Mail size={14} className="text-[#c88c32] shrink-0" />
                    <span>crossroads2k27@hietgroup.org</span>
                  </a>
                  <a
                    href="https://wa.me/918377916454"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-[#222222] hover:text-[#223668] font-medium transition-colors w-fit"
                  >
                    <Phone size={14} className="text-[#c88c32] shrink-0" />
                    <span>+91 8377916454 (WhatsApp)</span>
                  </a>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {socialLinks.map((social) => {
                    const SocialIcon = social.icon;
                    return (
                      <Magnet key={social.name} strength={0.28}>
                        <a
                          href={social.url}
                          target={social.name === 'Email' ? undefined : '_blank'}
                          rel={social.name === 'Email' ? undefined : 'noopener noreferrer'}
                          aria-label={social.name}
                          className="group block bg-white p-2.5 rounded border border-[#0d0d0d]/10 hover:border-[#223668] transition-all duration-300 shadow-xs hover:shadow-md cursor-pointer"
                        >
                          <SocialIcon
                            size={17}
                            className="text-[#223668] group-hover:text-[#c88c32] transition-colors duration-300"
                          />
                        </a>
                      </Magnet>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Column 3: Fest Info Card (SpotlightCard) */}
            <div className="md:col-span-2 lg:col-span-1">
              <SpotlightCard
                glowColor="rgba(200, 140, 50, 0.14)"
                className="bg-white border border-[#223668]/15 shadow-[4px_4px_12px_rgba(13,13,13,0.06)] p-5 rounded-lg"
              >
                <CornerFiligree className="top-1.5 left-1.5 opacity-80" />
                <CornerFiligree className="bottom-1.5 right-1.5 rotate-180 opacity-80" />

                <div className="relative z-10">
                  <h2 className="lc-font-display text-xl md:text-2xl font-black tracking-tight mb-2">
                    <span className="text-[#223668]">CROSSROADS</span>
                    <ShinyText className="text-[#c88c32] mx-1">2k27</ShinyText>
                  </h2>
                  <div className="h-[2px] w-20 bg-gradient-to-r from-[#c88c32] to-transparent mb-4" />

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                    <div className="bg-[#f5f6fa] p-2.5 rounded border border-[#0d0d0d]/8 hover:border-[#223668]/30 transition-colors">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <Award className="text-[#c88c32] w-3.5 h-3.5 shrink-0" />
                        <p className="text-[10px] tracking-[0.14em] text-[#223668] font-bold uppercase">
                          FESTIVAL
                        </p>
                      </div>
                      <p className="text-xs font-semibold text-[#0d0d0d]">
                        Crossroads 2k27 Annual Fest
                      </p>
                    </div>

                    <div className="bg-[#f5f6fa] p-2.5 rounded border border-[#0d0d0d]/8 hover:border-[#223668]/30 transition-colors">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <MapPin className="text-[#c88c32] w-3.5 h-3.5 shrink-0" />
                        <p className="text-[10px] tracking-[0.14em] text-[#223668] font-bold uppercase">
                          CAMPUS
                        </p>
                      </div>
                      <p className="text-xs font-semibold text-[#0d0d0d]">
                        Hi-Tech Institute of Engineering &amp; Technology Ghaziabad
                      </p>
                    </div>

                    <div className="bg-[#f5f6fa] p-2.5 rounded border border-[#0d0d0d]/8 hover:border-[#223668]/30 transition-colors">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <Calendar className="text-[#c88c32] w-3.5 h-3.5 shrink-0" />
                        <p className="text-[10px] tracking-[0.14em] text-[#223668] font-bold uppercase">
                          EVENT DATE
                        </p>
                      </div>
                      <p className="text-xs font-bold text-[#223668]">
                        26–27 Feb 2027
                      </p>
                    </div>

                    <div className="bg-[#f5f6fa] p-2.5 rounded border border-[#0d0d0d]/8 hover:border-[#223668]/30 transition-colors">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <Clock className="text-[#c88c32] w-3.5 h-3.5 shrink-0" />
                        <p className="text-[10px] tracking-[0.14em] text-[#223668] font-bold uppercase">
                          REGISTRATION WINDOW
                        </p>
                      </div>
                      <p className="text-xs font-bold text-[#223668] leading-snug">
                        Starts: 15 Dec 2026
                      </p>
                      <p className="text-xs font-bold text-[#223668] leading-snug">
                        Last Date: 10 Feb 2027
                      </p>
                    </div>
                  </div>
                </div>
              </SpotlightCard>
            </div>
          </Motion.div>

          <TempleDivider className="my-6" />

          <div className="text-center max-w-3xl mx-auto pb-4">
            <h2 className="lc-font-display text-lg md:text-xl font-black tracking-tight mb-2">
              <SplitText text="CROSSROADS" by="chars" stagger={0.025} wordClassName="text-[#223668]" />{' '}
              <ShinyText className="text-[#c88c32]">2k27</ShinyText>
            </h2>
            <p className="text-[#6e6e6e] text-xs md:text-sm leading-relaxed">
              CROSSROADS 2k27 is the Annual Fest of Hi-Tech Institute of Engineering &amp; Technology
              Ghaziabad, celebrating innovation, E-Sports, performing arts, creativity, culture, and
              unforgettable campus spirit.
            </p>
          </div>
        </div>
      </div>

      {/* Deep Navy Bottom Bar */}
      <div className="bg-[#151f38] text-white border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="space-y-0.5 text-xs text-white/75">
            <p>© 2027 CROSSROADS 2k27 Annual Fest · Hi-Tech Institute of Engineering &amp; Technology Ghaziabad. All rights reserved.</p>
            <p className="text-white/60">
              Website Managed by Tech Club:{' '}
              <Link
                to="/team#techfusion"
                onClick={scrollToTop}
                className="text-[#dec8a0] font-semibold hover:text-white hover:underline transition-colors"
              >
                Team Tech Fusion
              </Link>
            </p>
          </div>

          <Magnet strength={0.22}>
            <button
              type="button"
              onClick={scrollToTop}
              className="rb-specular-btn inline-flex items-center gap-2 px-4 py-2 rounded bg-[#c88c32] hover:bg-[#b57b28] text-white text-[11px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
              aria-label="Scroll to top"
            >
              <span>Top</span>
              <ArrowUp size={14} className="text-white" />
            </button>
          </Magnet>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
