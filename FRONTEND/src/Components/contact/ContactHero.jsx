import { useRef, useState } from 'react';
import { motion as Motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Compass, Mail, Sparkles } from 'lucide-react';
import WhatsAppIcon from '../common/WhatsAppIcon.jsx';
import Breadcrumbs from '../common/Breadcrumbs.jsx';
import { CornerFiligree, TempleDivider } from '../home/OrnamentDivider.jsx';
import FloatingParticles from '../home/FloatingParticles.jsx';
import GhostTypeText from '../about/GhostTypeText.jsx';
import {
  AncientSunDisc,
  JungleFoliageLeft,
  JungleFoliageRight,
} from '../about/JungleCanopyVectors.jsx';

const HERO_COMPLETIONS = [
  'Establish direct link with the Fest Organizing Team.',
  'Send fest inquiries via WhatsApp or the form below.',
  'Location: HIET Ghaziabad • NH-9 Campus.',
];

function DispatchCard({ href, external = false, icon, badge, title, subtitle, value, ctaLabel, accentGlow }) {
  const prefersReduced = useReducedMotion();
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  const CardIcon = icon;

  const handleMouseMove = (e) => {
    if (prefersReduced || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 9,
      ry: (x - 0.5) * 9,
      gx: x * 100,
      gy: y * 100,
      active: true,
    });
  };

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <Motion.a
      ref={cardRef}
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      style={{
        transform: prefersReduced
          ? undefined
          : `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(${tilt.active ? -4 : 0}px)`,
        transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), border-color 250ms ease',
      }}
      className="group relative bg-white border border-white/60 rounded-lg p-6 sm:p-7 text-left block overflow-hidden shadow-[0_18px_48px_rgba(10,18,38,0.28)] hover:border-[#c88c32]"
    >
      {/* Interactive pointer accent glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none transition-opacity duration-300"
        style={{
          opacity: tilt.active ? 0.9 : 0,
          background: `radial-gradient(circle 220px at ${tilt.gx}% ${tilt.gy}%, ${accentGlow}, transparent 75%)`,
        }}
      />

      <CornerFiligree className="top-2.5 left-2.5 opacity-60 group-hover:opacity-100 transition-opacity" />
      <CornerFiligree className="top-2.5 right-2.5 rotate-90 opacity-60 group-hover:opacity-100 transition-opacity" />
      <CornerFiligree className="bottom-2.5 left-2.5 -rotate-90 opacity-45" />
      <CornerFiligree className="bottom-2.5 right-2.5 rotate-180 opacity-45" />

      <div className="relative z-10 flex items-start justify-between gap-4 mb-5">
        <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-md bg-[#223668] flex items-center justify-center text-[#dec8a0] shadow-inner group-hover:scale-105 transition-all duration-300">
          <CardIcon className="w-6 h-6 sm:w-7 sm:h-7" />
        </div>
        <span className="lc-font-heading text-[10px] tracking-[0.18em] font-bold uppercase px-2.5 py-1 rounded-full bg-[#f5f6fa] border border-[#223668]/15 text-[#223668]">
          {badge}
        </span>
      </div>

      <div className="relative z-10">
        <h2 className="lc-font-heading text-xl sm:text-2xl font-bold text-[#0d0d0d] tracking-tight mb-1.5">
          {title}
        </h2>
        <p className="text-xs sm:text-sm text-[#6e6e6e] mb-4">{subtitle}</p>
        <p className="font-mono text-sm sm:text-base font-bold text-[#223668] tracking-wide mb-4 break-all">
          {value}
        </p>

        <div className="inline-flex items-center gap-2 lc-font-heading text-[11px] uppercase tracking-[0.14em] font-bold text-[#223668] group-hover:text-[#c88c32] transition-colors">
          <span>{ctaLabel}</span>
          <ArrowRight className="w-4 h-4 text-[#c88c32] group-hover:translate-x-1.5 transition-transform" />
        </div>
      </div>
    </Motion.a>
  );
}

/**
 * Contact page opening temple beacon hero with scroll parallax astrolabe, ghost-typing dispatches, and 3D tilt cards.
 */
export default function ContactHero() {
  const heroRef = useRef(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const bgY = useTransform(scrollYProgress, [0, 1], [0, 68]);
  const foliageY = useTransform(scrollYProgress, [0, 1], [0, 52]);
  const discRotate = useTransform(scrollYProgress, [0, 1], [0, 42]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, 34]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.85, 1], [1, 1, 0.28]);

  return (
    <section
      ref={heroRef}
      aria-label="Contact Helpdesk"
      className="relative min-h-[92dvh] pt-28 sm:pt-32 pb-16 sm:pb-24 px-4 sm:px-6 lg:px-8 overflow-hidden ss-navy-hero text-white flex items-center"
    >
      {/* Distant campus backdrop with scroll zoom */}
      <Motion.div
        aria-hidden="true"
        style={!prefersReduced ? { scale: bgScale, y: bgY } : undefined}
        className="absolute inset-0 pointer-events-none will-change-transform"
      >
        <img
          src="/assets/sunstone-fest/hero-campus.jpg"
          alt="HIET Campus Evening Amphitheatre"
          className="w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-[radial-gradient(214.2%_217.67%_at_14.44%_13.61%,rgba(34,54,104,0.82)_0%,rgba(22,32,58,0.92)_65%,rgba(21,31,56,0.97)_100%)]" />
      </Motion.div>

      {/* Scroll-driven Geometric Disc & Signal Rings */}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden"
      >
        <Motion.div
          style={!prefersReduced ? { rotate: discRotate } : undefined}
          className="w-[460px] h-[460px] sm:w-[660px] sm:h-[660px] opacity-[0.07] text-[#dec8a0] will-change-transform"
        >
          <AncientSunDisc className="w-full h-full" />
        </Motion.div>

        {!prefersReduced && (
          <>
            <Motion.div
              animate={{ scale: [0.82, 1.35], opacity: [0.28, 0] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: 'easeOut' }}
              className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full border border-[#dec8a0]/35"
            />
            <Motion.div
              animate={{ scale: [0.75, 1.55], opacity: [0.2, 0] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: 'easeOut', delay: 2.1 }}
              className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full border border-[#70cbff]/25"
            />
          </>
        )}
      </div>

      {/* Silhouette canopy wings */}
      <Motion.div
        aria-hidden="true"
        style={!prefersReduced ? { y: foliageY } : undefined}
        className="absolute inset-x-0 top-0 bottom-0 pointer-events-none opacity-18 hidden md:flex justify-between items-end will-change-transform"
      >
        <JungleFoliageLeft className="w-44 lg:w-64 h-auto -ml-6" />
        <JungleFoliageRight className="w-44 lg:w-64 h-auto -mr-6" />
      </Motion.div>

      <FloatingParticles density="normal" />

      <Motion.div
        style={!prefersReduced ? { y: contentY, opacity: contentOpacity } : undefined}
        className="relative z-10 max-w-5xl mx-auto w-full text-center will-change-transform"
      >
        <div className="mb-4 flex justify-center">
          <Breadcrumbs
            items={[
              { name: 'Home', path: '/' },
              { name: 'Contact' },
            ]}
          />
        </div>
        <Motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-[#dec8a0] text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase mb-5 shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#c88c32]" />
          <span>CROSSROADS 2k27 • 05 FEB &amp; 06 FEB 2027</span>
        </Motion.div>

        <Motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.72, delay: 0.08 }}
          className="lc-font-display text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white mb-3"
        >
          Contact <span className="text-[#dec8a0]">Us</span>
        </Motion.h1>

        <TempleDivider className="my-4" />

        <div className="min-h-[1.75rem] flex items-center justify-center mb-3 px-2">
          <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#dec8a0]">
            <Compass className="w-4 h-4 text-[#c88c32] shrink-0" />
            <GhostTypeText
              text="Fest Helpdesk: "
              completions={HERO_COMPLETIONS}
              as="span"
              className="font-mono text-xs sm:text-sm text-white"
              accentColor="#dec8a0"
            />
          </span>
        </div>

        <Motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.72, delay: 0.16 }}
          className="text-sm sm:text-lg text-white/85 max-w-2xl mx-auto leading-relaxed mb-10 sm:mb-12"
        >
          Join us for two unforgettable days of innovation, culture, talent, and campus celebration at
          Hi-Tech Institute of Engineering &amp; Technology Ghaziabad. Registrations open December 15, 2026 – January 20, 2027.
        </Motion.p>

        {/* Quick-Access Direct Channels */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-7 max-w-4xl mx-auto">
          <DispatchCard
            href="https://wa.me/918377916454"
            external
            icon={WhatsAppIcon}
            badge="INSTANT REPLY"
            title="WhatsApp"
            subtitle="Chat with our helpdesk instantly"
            value="+91 8377916454"
            ctaLabel="Open WhatsApp"
            accentGlow="rgba(34, 54, 104, 0.08)"
          />
          <DispatchCard
            href="mailto:crossroads2k27@hietgroup.org"
            icon={Mail}
            badge="OFFICIAL EMAIL"
            title="Email"
            subtitle="Drop us a message anytime"
            value="crossroads2k27@hietgroup.org"
            ctaLabel="Send Email"
            accentGlow="rgba(200, 140, 50, 0.12)"
          />
        </div>
      </Motion.div>
    </section>
  );
}
