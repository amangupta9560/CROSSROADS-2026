import { useEffect, useMemo, useRef, useState } from 'react';
import {
  motion as Motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowRight, ArrowUpRight, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import '../Components/home/lostCivilization.css';
import SeoHead from '../Components/common/SeoHead.jsx';
import FloatingParticles from '../Components/home/FloatingParticles.jsx';
import { TempleDivider } from '../Components/home/OrnamentDivider.jsx';
import { Magnet, ShinyText, SplitText } from '../Components/home/ReactBitsMotion.jsx';
import { AncientSunDisc } from '../Components/about/JungleCanopyVectors.jsx';
import ContactHero from '../Components/contact/ContactHero.jsx';
import ContactFormSection from '../Components/contact/ContactFormSection.jsx';
import {
  ROUTE_PATHS,
  SITE_URL,
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
} from '../config/siteConfig.js';

const FORMINIT_ENDPOINT = 'https://forminit.com/f/ar7gq3aqeeg';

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
  const smoothGateway = useSpring(gatewayScroll, {
    stiffness: 140,
    damping: 26,
    mass: 0.4,
  });

  const portalScale = useTransform(smoothGateway, [0, 1], [1.08, 1.0]);
  const portalDiscRotate = useTransform(smoothGateway, [0, 1], [-18, 22]);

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
    window.scrollTo({ top: 0, behavior: 'auto' });
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleSubmit = async (e, resetFields) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormError('');
    setFormSuccess(false);

    const form = e.target;
    const rawForm = new FormData(form);
    const fullName = String(rawForm.get('name') || '').trim();
    const email = String(rawForm.get('email') || '').trim();
    const rawMobile = String(rawForm.get('mobile') || '').replace(/\D/g, '');
    const phoneE164 =
      rawMobile.length === 10
        ? `+91${rawMobile}`
        : rawMobile.length > 10
          ? `+${rawMobile}`
          : '';
    const branch = String(rawForm.get('branch') || '').trim();
    const message = String(rawForm.get('message') || '').trim();

    // Forminit requires fi-{blockType}-{name} field keys and E.164 phone format
    const payload = new FormData();
    payload.append('fi-sender-fullName', fullName);
    payload.append('fi-sender-email', email);
    if (phoneE164) payload.append('fi-sender-phone', phoneE164);
    if (branch) payload.append('fi-select-branch', branch);
    payload.append('fi-text-message', message);

    try {
      const response = await fetch(FORMINIT_ENDPOINT, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
        },
        body: payload,
      });

      let result = null;
      try {
        result = await response.json();
      } catch {
        result = null;
      }

      if (response.ok && !result?.error) {
        setFormSuccess(true);
        form.reset();
        resetFields?.();
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => setFormSuccess(false), 5000);
      } else {
        const apiMessage =
          result?.error?.message ||
          result?.message ||
          'Something went wrong submitting your message. Please try again.';
        setFormError(apiMessage);
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => setFormError(''), 6000);
      }
    } catch {
      setFormError('Network error while submitting form. Please try again.');
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setFormError(''), 5500);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="lc-root min-h-[100dvh] overflow-x-clip relative selection:bg-[#223668] selection:text-white">
      <SeoHead
        title="Contact Fest Convenors & HIET Campus Directions | CROSSROADS 2k27"
        description="Connect with CROSSROADS 2k27 Convenors (Mr. Bhaskar Sharma & Dr. Tripti Choudhary) on WhatsApp, email (crossroads2k27@hietgroup.org), or visit HIET Ghaziabad on NH-9."
        path={ROUTE_PATHS.contact}
        jsonLd={jsonLd}
      />

      {/* Section 01: Compact Hero & Our Convenors */}
      <div id="contact-dispatch" className="relative">
        <ContactHero />
      </div>

      {/* Animated Golden Seam Bridge */}
      <div aria-hidden="true" className="relative h-1 bg-[#151f38] overflow-hidden">
        <Motion.div
          initial={prefersReduced ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, amount: 0.8 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="h-full w-full origin-center bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#223668]"
        />
      </div>

      {/* Section 02: Split-Converge Inquiry Form & Campus Locator */}
      <div id="contact-transmit" className="relative scroll-mt-6">
        <ContactFormSection
          formSuccess={formSuccess}
          formError={formError}
          isSubmitting={isSubmitting}
          onSubmit={handleSubmit}
        />
      </div>

      {/* Section 03: Compact Final Expedition Gateway */}
      <section
        id="contact-portal"
        ref={gatewayRef}
        aria-label="Annual Fest Registration Portal"
        className="relative py-11 sm:py-16 px-4 sm:px-6 lg:px-8 text-center overflow-hidden ss-navy-section ss-dark border-t border-[#c88c32]/30"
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
            className="w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(34,54,104,0.52)_0%,rgba(22,37,75,0.88)_72%,rgba(21,31,56,0.97)_100%)]" />
        </Motion.div>

        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <Motion.div
            style={!prefersReduced ? { rotate: portalDiscRotate } : undefined}
            className="w-[260px] h-[260px] sm:w-[380px] sm:h-[380px] opacity-[0.12] text-[#dec8a0] will-change-transform"
          >
            <AncientSunDisc className="w-full h-full" />
          </Motion.div>
        </div>

        <FloatingParticles density="sparse" />

        <Motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 24, scale: 0.97 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 max-w-3xl mx-auto will-change-transform"
        >
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-[#dec8a0]/40 text-[#dec8a0] text-[10px] uppercase tracking-[0.2em] font-bold mb-3">
            <Compass size={12} className="text-[#c88c32]" />
            <span>HIET GHAZIABAD</span>
          </span>

          <h2 className="lc-font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight mb-2">
            <SplitText text="JOIN" by="chars" stagger={0.03} wordClassName="text-white" />{' '}
            <ShinyText className="text-[#dec8a0]">CROSSROADS 2k27</ShinyText>
          </h2>

          <TempleDivider className="my-2.5" />

          <p className="text-xs sm:text-base text-white/85 max-w-xl mx-auto mb-6">
            Got your question answered? Explore all 17 Annual Fest events or register your squad
            before entries close on February 10, 2027.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 max-w-md mx-auto">
            <Magnet strength={0.18} className="flex-1">
              <Link
                to={ROUTE_PATHS.register}
                className="lc-gold-btn rb-specular-btn w-full px-6 py-3 rounded-lg bg-[#c88c32] hover:bg-[#b57b28] text-white lc-font-heading font-bold text-xs sm:text-sm uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 shadow-lg transition-all group"
              >
                <span>Register Your Squad</span>
                <ArrowUpRight
                  size={16}
                  className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                />
              </Link>
            </Magnet>

            <Magnet strength={0.18}>
              <Link
                to="/events"
                className="w-full px-5 py-3 rounded-lg bg-white text-[#223668] hover:bg-[#f2e8d9] lc-font-heading font-bold text-xs sm:text-sm uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 shadow-lg transition-all"
              >
                <span>Explore Events</span>
                <ArrowRight size={15} className="text-[#c88c32]" />
              </Link>
            </Magnet>
          </div>
        </Motion.div>
      </section>
    </main>
  );
}
