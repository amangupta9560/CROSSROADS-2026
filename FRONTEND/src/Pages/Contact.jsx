import { useEffect, useMemo, useRef, useState } from 'react';
import { motion as Motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import '../Components/home/lostCivilization.css';
import SeoHead from '../Components/common/SeoHead.jsx';
import StackingChapter from '../Components/about/StackingChapter.jsx';
import FloatingParticles from '../Components/home/FloatingParticles.jsx';
import { TempleDivider } from '../Components/home/OrnamentDivider.jsx';
import { AncientSunDisc } from '../Components/about/JungleCanopyVectors.jsx';
import ContactScrollProgress from '../Components/contact/ContactScrollProgress.jsx';
import ContactHero from '../Components/contact/ContactHero.jsx';
import ContactFormSection from '../Components/contact/ContactFormSection.jsx';
import {
  ROUTE_PATHS,
  SITE_URL,
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
} from '../config/siteConfig.js';

export default function Contact() {
  const [formSuccess, setFormSuccess] = useState(false);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const timeoutRef = useRef(null);
  const gatewayRef = useRef(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress: gatewayScroll } = useScroll({
    target: gatewayRef,
    offset: ['start end', 'end start'],
  });
  const portalScale = useTransform(gatewayScroll, [0, 1], [1.14, 1.0]);
  const portalDiscRotate = useTransform(gatewayScroll, [0, 1], [-18, 28]);

  const jsonLd = useMemo(
    () => [
      buildBreadcrumbJsonLd([
        { name: 'Home', path: ROUTE_PATHS.home },
        { name: 'Contact', path: ROUTE_PATHS.contact },
      ]),
      buildOrganizationJsonLd(),
      {
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        name: 'Contact CROSSROADS 2k27 — HIET Ghaziabad',
        url: `${SITE_URL}/contact`,
        mainEntity: { '@id': `${SITE_URL}/#organization` },
      },
    ],
    []
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormError('');
    setFormSuccess(false);

    const form = e.target;
    const formData = new FormData(form);

    try {
      const response = await fetch('https://forminit.com/f/azygdkgb', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        setFormSuccess(true);
        form.reset();
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => setFormSuccess(false), 5000);
      } else {
        setFormError('Something went wrong submitting your message. Please try again.');
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => setFormError(''), 5000);
      }
    } catch {
      setFormError('Network error while submitting form. Please try again.');
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setFormError(''), 5000);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="lc-root min-h-[100dvh] overflow-x-clip relative selection:bg-[#223668] selection:text-white">
      <SeoHead
        title="Contact Fest Helpdesk & HIET Campus Directions | CROSSROADS 2k27"
        description="Reach the CROSSROADS 2k27 organizing committee via WhatsApp (+91 8377916454), email (crossroads2k27@hietgroup.org), or visit HIET Ghaziabad on NH-9."
        path={ROUTE_PATHS.contact}
        jsonLd={jsonLd}
      />
      <ContactScrollProgress />

      {/* Chapter 01: Dispatch Beacon Hero & Direct Channels */}
      <StackingChapter anchorId="contact-dispatch" zIndex={10} isFirst>
        <ContactHero />
      </StackingChapter>

      {/* Chapter 02: Expedition Message Tablet & HIET Campus Locator */}
      <StackingChapter anchorId="contact-transmit" zIndex={20}>
        <ContactFormSection
          formSuccess={formSuccess}
          formError={formError}
          isSubmitting={isSubmitting}
          onSubmit={handleSubmit}
        />
      </StackingChapter>

      {/* Chapter 03: Final Expedition Gateway */}
      <StackingChapter anchorId="contact-portal" zIndex={30} isLast>
        <section
          ref={gatewayRef}
          aria-label="Annual Fest Registration Portal"
          className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8 text-center overflow-hidden ss-navy-section ss-dark"
        >
          <Motion.div
            aria-hidden="true"
            style={!prefersReduced ? { scale: portalScale } : undefined}
            className="absolute inset-0 pointer-events-none will-change-transform"
          >
            <img
              src="/assets/sunstone-fest/gateway-celebration.jpg"
              alt="CROSSROADS 2k27 Campus Celebration"
              loading="lazy"
              className="w-full h-full object-cover opacity-45"
            />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(34,54,104,0.52)_0%,rgba(22,37,75,0.88)_72%,rgba(21,31,56,0.97)_100%)]" />
          </Motion.div>

          <div
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
          >
            <Motion.div
              style={!prefersReduced ? { rotate: portalDiscRotate } : undefined}
              className="w-[360px] h-[360px] sm:w-[500px] sm:h-[500px] opacity-[0.12] text-[#dec8a0] will-change-transform"
            >
              <AncientSunDisc className="w-full h-full" />
            </Motion.div>
          </div>

          <FloatingParticles density="sparse" />

          <div className="relative z-10 max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-[#dec8a0]/40 text-[#dec8a0] text-[10px] sm:text-[11px] uppercase tracking-[0.2em] font-bold mb-4">
              <Compass size={13} className="text-[#c88c32]" />
              <span>HIET GHAZIABAD × SUNSTONE</span>
            </span>

            <h2 className="lc-font-display text-3xl sm:text-5xl font-extrabold text-white tracking-tight mb-3">
              JOIN <span className="text-[#dec8a0]">CROSSROADS 2k27</span>
            </h2>

            <TempleDivider className="my-4" />

            <p className="text-sm sm:text-lg text-white/85 max-w-xl mx-auto mb-8">
              Got your question answered? Explore all 17 Annual Fest events or register your squad
              before entries close on January 31, 2027.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 max-w-md mx-auto">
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
                <span>Explore Events</span>
                <ArrowRight size={15} className="text-[#c88c32]" />
              </Link>
            </div>
          </div>
        </section>
      </StackingChapter>
    </main>
  );
}
