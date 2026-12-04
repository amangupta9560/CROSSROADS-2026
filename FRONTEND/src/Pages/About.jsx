import { useEffect, useMemo } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import '../Components/home/lostCivilization.css';
import SeoHead from '../Components/common/SeoHead.jsx';
import StackingChapter from '../Components/about/StackingChapter.jsx';
import AboutHero from '../Components/about/AboutHero.jsx';
import ScrollJourney from '../Components/about/ScrollJourney.jsx';
import VisionMission from '../Components/about/VisionMission.jsx';
import StatsReveal from '../Components/about/StatsReveal.jsx';
import FeatureChambers from '../Components/about/FeatureChambers.jsx';
import ArenaShowcase from '../Components/about/ArenaShowcase.jsx';
import { ScrollExpand } from '../Components/home/ReactBitsMotion.jsx';
import EligibilitySection from '../Components/about/EligibilitySection.jsx';
import WhyJoinSection from '../Components/about/WhyJoinSection.jsx';
import ExpeditionTimeline from '../Components/about/ExpeditionTimeline.jsx';
import AboutFinalGateway from '../Components/about/AboutFinalGateway.jsx';
import { ROUTE_PATHS, SITE_URL, buildBreadcrumbJsonLd } from '../config/siteConfig.js';

gsap.registerPlugin(ScrollTrigger);

const About = () => {
  const jsonLd = useMemo(
    () => [
      buildBreadcrumbJsonLd([
        { name: 'Home', path: ROUTE_PATHS.home },
        { name: 'About', path: ROUTE_PATHS.about },
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: 'About CROSSROADS 2k27 | Hi-Tech Institute of Engineering & Technology Ghaziabad',
        url: `${SITE_URL}/about`,
        description:
          'Discover the story, vision, eligibility guidelines, ₹3 Lakh+ prize pool, and HIET Ghaziabad campus culture behind CROSSROADS 2k27.',
        mainEntity: { '@id': `${SITE_URL}/#festival` },
      },
    ],
    []
  );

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

  return (
    <main className="lc-root min-h-[100dvh] overflow-x-clip relative selection:bg-[#223668] selection:text-white">
      <SeoHead
        title="About CROSSROADS 2k27 — Story, Vision & Guidelines | HIET Ghaziabad"
        description="Discover CROSSROADS 2k27 at Hi-Tech Institute of Engineering & Technology Ghaziabad: Technocrat, UG, PG & school eligibility guidelines, up to ₹3 Lakh in cash prizes, 17 annual events & Grand Celebrity Night."
        path={ROUTE_PATHS.about}
        jsonLd={jsonLd}
      />

      {/* Chapter 01: Opening Hero (Stacks cleanly under ScrollJourney) */}
      <StackingChapter anchorId="about-beginning" zIndex={10} isFirst>
        <AboutHero />
      </StackingChapter>

      {/* Chapter 02: Pinned 3D Jungle Camera Journey (Slides over Hero) */}
      <span id="about-origin" aria-hidden="true" className="block h-0 w-0 pointer-events-none" />
      <ScrollJourney />

      {/* Chapter 03: Vision & Mission Pillars */}
      <StackingChapter anchorId="about-vision" zIndex={30}>
        <VisionMission />
      </StackingChapter>

      {/* Chapter 04: By The Numbers */}
      <StackingChapter anchorId="about-numbers" zIndex={40}>
        <StatsReveal />
      </StackingChapter>

      {/* Chapter 05: Pinned Horizontal Feature Chambers (Slides over Numbers) */}
      <span id="about-features" aria-hidden="true" className="block h-0 w-0 pointer-events-none" />
      <FeatureChambers />

      {/* Chapter 05b: Expandable Campus Spotlight */}
      <section aria-label="HIET Ghaziabad Campus Fest Arena" className="relative z-[55] bg-[#151f38] border-y border-white/15">
        <ScrollExpand
          src="/assets/sunstone-fest/hero-campus.jpg"
          alt="Hi-Tech Institute of Engineering and Technology Campus Amphitheatre"
          title="HIET GHAZIABAD"
          scrollHint="Scroll to expand campus spotlight"
          startWidth={46}
          startHeight={60}
          startRadius={24}
          endRadius={0}
          mediaZoom={1.3}
          scrollDistance={0.9}
          holdDistance={0.22}
          overlayScrim={0.55}
          useWindowScroll
        >
          <div className="max-w-3xl mx-auto text-white space-y-3">
            <span className="inline-block px-4 py-1.5 rounded-full bg-white/15 border border-[#dec8a0]/45 text-[#dec8a0] lc-font-heading text-[11px] font-bold uppercase tracking-[0.2em]">
              Annual Fest Destination
            </span>
            <h2 className="lc-font-display text-3xl sm:text-5xl font-extrabold tracking-tight drop-shadow-lg">
              BUILT FOR <span className="text-[#dec8a0]">INNOVATORS &amp; PERFORMERS</span>
            </h2>
            <p className="text-sm sm:text-lg text-white/90 max-w-xl mx-auto leading-relaxed">
              Hi-Tech Institute of Engineering &amp; Technology turns into a multi-arena festival hub
              hosting 100+ college delegations across Feb 05–06, 2027.
            </p>
          </div>
        </ScrollExpand>
      </section>

      {/* Chapter 06: Arenas & Domains */}
      <StackingChapter anchorId="about-arenas" zIndex={60}>
        <ArenaShowcase />
      </StackingChapter>

      {/* Chapter 07: Eligibility Recruitment Board */}
      <StackingChapter anchorId="about-experience" zIndex={70}>
        <EligibilitySection />
      </StackingChapter>

      {/* Chapter 08: Why Join Artifacts */}
      <StackingChapter zIndex={80}>
        <WhyJoinSection />
      </StackingChapter>

      {/* Chapter 09: Expedition Map Timeline */}
      <StackingChapter anchorId="about-timeline" zIndex={90}>
        <ExpeditionTimeline />
      </StackingChapter>

      {/* Chapter 10: Final Temple Gateway */}
      <StackingChapter anchorId="about-gateway" zIndex={95} isLast>
        <AboutFinalGateway />
      </StackingChapter>
    </main>
  );
};

export default About;
