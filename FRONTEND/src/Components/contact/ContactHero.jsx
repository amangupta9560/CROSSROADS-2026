import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion as Motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  Check,
  Compass,
  Copy,
  Mail,
  MapPin,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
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
  'Connect directly with Our Convenors on WhatsApp.',
  'Tap a convenor card for an auto-filled inquiry template.',
  'Venue: HIET Ghaziabad • NH-9 Campus.',
];

const CONVENORS = [
  {
    id: 'bhaskar-sharma',
    name: 'Mr. Bhaskar Sharma',
    role: 'Convenor',
    whatsappDisplay: '+91 9911368061',
    waNumber: '919911368061',
  },
  {
    id: 'tripti-choudhary',
    name: 'Dr. Tripti Choudhary',
    role: 'Convenor',
    whatsappDisplay: '+91 79837 27005',
    waNumber: '917983727005',
  },
];

const WHATSAPP_TOPICS = [
  {
    id: 'general',
    label: 'General Query',
    detail: 'General Fest Information',
  },
  {
    id: 'registration',
    label: 'Registration',
    detail: 'Team Registration / Pass Issue',
  },
  {
    id: 'events',
    label: 'Event Rules',
    detail: 'Event Guidelines & Eligibility',
  },
  {
    id: 'schedule',
    label: 'Schedule & Venue',
    detail: 'Timings & Campus Venue',
  },
];

function buildConvenorWhatsAppMessage(convenorName, topicObj) {
  return [
    `Hello ${convenorName},`,
    '',
    `I am reaching out regarding *CROSSROADS 2k27* (HIET Ghaziabad Annual Fest).`,
    '',
    `• Topic: ${topicObj.detail}`,
    `• Participant Name: `,
    `• College / Course: `,
    `• Event Name: `,
    `• Query: `,
    '',
    `Kindly assist with this query. Thank you!`,
  ].join('\n');
}

function buildConvenorWhatsAppUrl(waNumber, convenorName, topicObj) {
  const message = buildConvenorWhatsAppMessage(convenorName, topicObj);
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
}

/**
 * Interactive 3D tilt & pointer-spotlight shell driven by MotionValues (zero React re-renders on hover).
 */
function SpotlightCard({ children, className = '', accentGlow = 'rgba(200, 140, 50, 0.14)', delay = 0 }) {
  const prefersReduced = useReducedMotion();
  const cardRef = useRef(null);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);
  const glowOpacity = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 240, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 240, damping: 24 });
  const smoothGlow = useSpring(glowOpacity, { stiffness: 220, damping: 26 });

  const rotateX = useTransform(smoothY, [0, 1], [4.5, -4.5]);
  const rotateY = useTransform(smoothX, [0, 1], [-4.5, 4.5]);
  const glowX = useTransform(smoothX, (v) => `${v * 100}%`);
  const glowY = useTransform(smoothY, (v) => `${v * 100}%`);
  const spotlightBg = useMotionTemplate`radial-gradient(240px circle at ${glowX} ${glowY}, ${accentGlow}, transparent 75%)`;

  const handlePointerMove = (e) => {
    if (prefersReduced || e.pointerType !== 'mouse' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set(Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1));
    mouseY.set(Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1));
    glowOpacity.set(1);
  };

  const handlePointerLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
    glowOpacity.set(0);
  };

  return (
    <Motion.div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      initial={{ opacity: 0, y: 22, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.62, delay, ease: [0.22, 1, 0.36, 1] }}
      style={
        prefersReduced
          ? undefined
          : {
              transformPerspective: 1000,
              rotateX,
              rotateY,
            }
      }
      className={`group relative bg-white border border-white/70 rounded-xl text-left overflow-hidden shadow-[0_16px_42px_rgba(10,18,38,0.28)] hover:border-[#c88c32]/85 transition-colors duration-300 ${className}`}
    >
      <Motion.div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: prefersReduced ? 0 : smoothGlow,
          background: spotlightBg,
        }}
      />

      <CornerFiligree className="top-2 left-2 opacity-60 group-hover:opacity-100 transition-opacity" />
      <CornerFiligree className="top-2 right-2 rotate-90 opacity-60 group-hover:opacity-100 transition-opacity" />
      <CornerFiligree className="bottom-2 left-2 -rotate-90 opacity-45" />
      <CornerFiligree className="bottom-2 right-2 rotate-180 opacity-45" />

      <div className="relative z-10 h-full">{children}</div>
    </Motion.div>
  );
}

/**
 * Contact page compact opening temple beacon hero with scroll parallax, Our Convenors WhatsApp quick-template launcher, and official email card.
 */
export default function ContactHero() {
  const heroRef = useRef(null);
  const prefersReduced = useReducedMotion();
  const [selectedTopicId, setSelectedTopicId] = useState(WHATSAPP_TOPICS[0].id);
  const [copiedKey, setCopiedKey] = useState('');
  const copyTimerRef = useRef(null);

  const selectedTopic =
    WHATSAPP_TOPICS.find((t) => t.id === selectedTopicId) || WHATSAPP_TOPICS[0];

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopy = useCallback((e, key, value) => {
    e.preventDefault();
    e.stopPropagation();
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedKey(key);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedKey(''), 1800);
  }, []);

  const handleScrollToForm = () => {
    const target = document.getElementById('contact-transmit');
    if (!target) return;
    target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
  };

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 26,
    mass: 0.4,
  });

  const bgScale = useTransform(smoothScroll, [0, 1], [1, 1.1]);
  const bgY = useTransform(smoothScroll, [0, 1], [0, 48]);
  const foliageY = useTransform(smoothScroll, [0, 1], [0, 36]);
  const discRotate = useTransform(smoothScroll, [0, 1], [0, 36]);
  const contentY = useTransform(smoothScroll, [0, 1], [0, 22]);
  const contentOpacity = useTransform(smoothScroll, [0, 0.88, 1], [1, 1, 0.45]);

  return (
    <section
      ref={heroRef}
      aria-label="Contact Helpdesk and Convenors"
      className="relative pt-22 sm:pt-24 pb-8 sm:pb-12 px-4 sm:px-6 lg:px-8 overflow-hidden ss-navy-hero text-white"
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
          className="w-full h-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-[radial-gradient(214.2%_217.67%_at_14.44%_13.61%,rgba(34,54,104,0.84)_0%,rgba(22,32,58,0.93)_65%,rgba(21,31,56,0.98)_100%)]" />
      </Motion.div>

      {/* Scroll-driven Geometric Disc & Signal Rings */}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden"
      >
        <Motion.div
          style={!prefersReduced ? { rotate: discRotate } : undefined}
          className="w-[380px] h-[380px] sm:w-[520px] sm:h-[520px] opacity-[0.07] text-[#dec8a0] will-change-transform"
        >
          <AncientSunDisc className="w-full h-full" />
        </Motion.div>

        {!prefersReduced && (
          <>
            <Motion.div
              animate={{ scale: [0.85, 1.32], opacity: [0.25, 0] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: 'easeOut' }}
              className="absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full border border-[#dec8a0]/35"
            />
            <Motion.div
              animate={{ scale: [0.78, 1.5], opacity: [0.18, 0] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: 'easeOut', delay: 2.1 }}
              className="absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full border border-[#70cbff]/25"
            />
          </>
        )}
      </div>

      {/* Silhouette canopy wings */}
      <Motion.div
        aria-hidden="true"
        style={!prefersReduced ? { y: foliageY } : undefined}
        className="absolute inset-x-0 top-0 bottom-0 pointer-events-none opacity-15 hidden md:flex justify-between items-end will-change-transform"
      >
        <JungleFoliageLeft className="w-36 lg:w-52 h-auto -ml-6" />
        <JungleFoliageRight className="w-36 lg:w-52 h-auto -mr-6" />
      </Motion.div>

      <FloatingParticles density="sparse" />

      <Motion.div
        style={!prefersReduced ? { y: contentY, opacity: contentOpacity } : undefined}
        className="relative z-10 max-w-5xl mx-auto w-full text-center will-change-transform"
      >
        <div className="mb-2.5 flex justify-center">
          <Breadcrumbs
            items={[
              { name: 'Home', path: '/' },
              { name: 'Contact' },
            ]}
          />
        </div>

        <Motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/20 text-[#dec8a0] text-[10px] sm:text-[11px] font-bold tracking-[0.2em] uppercase mb-3 shadow-sm"
        >
          <Sparkles className="w-3 h-3 text-[#c88c32]" />
          <span>CROSSROADS 2k27 • 05 FEB &amp; 06 FEB 2027</span>
        </Motion.div>

        <Motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.06 }}
          className="lc-font-display text-3xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight text-white mb-2 leading-[1.08]"
        >
          Contact <span className="text-[#dec8a0]">Us</span>
        </Motion.h1>

        <TempleDivider className="my-2.5" />

        <div className="min-h-[1.5rem] flex items-center justify-center mb-2 px-2">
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
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.12 }}
          className="text-xs sm:text-base text-white/85 max-w-2xl mx-auto leading-relaxed mb-6"
        >
          Reach out to our fest convenors on WhatsApp with a pre-filled inquiry template or send us
          a message for CROSSROADS 2k27 at HIET Ghaziabad.
        </Motion.p>

        {/* Quick-Access Direct Channels: Our Convenor's WhatsApp + Official Email */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 max-w-5xl mx-auto items-stretch">
          {/* Our Convenor's WhatsApp Card */}
          <SpotlightCard
            delay={0.14}
            accentGlow="rgba(37, 211, 102, 0.12)"
            className="lg:col-span-7 p-5 sm:p-6"
          >
            <div className="flex flex-col h-full justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="relative w-11 h-11 rounded-lg bg-[#223668] flex items-center justify-center text-[#dec8a0] shadow-inner shrink-0">
                      <WhatsAppIcon className="w-5 h-5" />
                      <span
                        aria-hidden="true"
                        className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#25D366] ring-2 ring-white animate-pulse"
                      />
                    </div>
                    <div>
                      <h2 className="lc-font-heading text-lg sm:text-xl font-bold text-[#0d0d0d] leading-tight">
                        Our Convenors
                      </h2>
                      <p className="text-[11px] sm:text-xs text-[#6e6e6e]">
                        Tap a convenor to open WhatsApp with an auto-filled template
                      </p>
                    </div>
                  </div>
                  <span className="lc-font-heading text-[10px] tracking-[0.16em] font-bold uppercase px-2.5 py-1 rounded-full bg-[#e8f8ee] border border-[#25D366]/35 text-[#128C7E]">
                    WHATSAPP DIRECT
                  </span>
                </div>

                {/* Custom Interactive Topic Selector for Predefined WhatsApp Message */}
                <div className="mb-3">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#223668]">
                      Select Query Topic (Auto-fills WhatsApp)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select WhatsApp query topic">
                    {WHATSAPP_TOPICS.map((topic) => {
                      const active = topic.id === selectedTopicId;
                      return (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => setSelectedTopicId(topic.id)}
                          className={`relative px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'text-white'
                              : 'bg-[#f5f6fa] text-[#223668] hover:bg-[#eef1f8] border border-[#223668]/15'
                          }`}
                        >
                          {active && (
                            <Motion.span
                              layoutId="convenorTopicPill"
                              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                              className="absolute inset-0 rounded-full bg-[#223668] shadow-xs"
                            />
                          )}
                          <span className="relative z-10">{topic.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Two Convenor WhatsApp Rows */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CONVENORS.map((conv) => {
                    const waUrl = buildConvenorWhatsAppUrl(
                      conv.waNumber,
                      conv.name,
                      selectedTopic
                    );
                    const isCopied = copiedKey === conv.id;

                    return (
                      <Motion.a
                        key={conv.id}
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        whileHover={!prefersReduced ? { y: -2 } : undefined}
                        whileTap={!prefersReduced ? { scale: 0.985 } : undefined}
                        className="group/row relative flex flex-col justify-between p-3.5 rounded-lg bg-[#f5f6fa] hover:bg-white border border-[#223668]/15 hover:border-[#25D366]/65 hover:shadow-[0_10px_24px_rgba(34,54,104,0.1)] transition-all duration-200"
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="min-w-0">
                            <span className="inline-block text-[9px] font-bold uppercase tracking-[0.14em] text-[#c88c32]">
                              {conv.role}
                            </span>
                            <h3 className="lc-font-heading text-sm sm:text-[15px] font-bold text-[#0d0d0d] truncate">
                              {conv.name}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => handleCopy(e, conv.id, conv.whatsappDisplay)}
                            title={`Copy ${conv.name} WhatsApp number`}
                            aria-label={`Copy ${conv.name} WhatsApp number`}
                            className="p-1.5 rounded-md bg-white border border-[#223668]/15 text-[#223668] hover:border-[#c88c32] hover:text-[#c88c32] transition-colors shrink-0 cursor-pointer"
                          >
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#223668]/10">
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#223668]">
                            <WhatsAppIcon className="w-3.5 h-3.5 text-[#128C7E] shrink-0" />
                            <span>{conv.whatsappDisplay}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#128C7E] group-hover/row:text-[#c88c32] transition-colors shrink-0">
                            <span>{isCopied ? 'Copied' : 'Chat'}</span>
                            <ArrowRight className="w-3.5 h-3.5 group-hover/row:translate-x-1 transition-transform" />
                          </span>
                        </div>
                      </Motion.a>
                    );
                  })}
                </div>
              </div>

              {/* Predefined Template Preview Strip */}
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#f2e8d9]/55 border border-[#c88c32]/25 text-[11px] text-[#223668]">
                <MessageSquareText className="w-3.5 h-3.5 text-[#c88c32] shrink-0" />
                <AnimatePresence mode="wait">
                  <Motion.p
                    key={selectedTopic.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="truncate text-left"
                  >
                    <span className="font-bold">Template ready:</span>{' '}
                    &ldquo;Hello [Convenor], reaching out for CROSSROADS 2k27 ({selectedTopic.detail})...&rdquo;
                  </Motion.p>
                </AnimatePresence>
              </div>
            </div>
          </SpotlightCard>

          {/* Official Email & Quick Desk Card */}
          <SpotlightCard
            delay={0.22}
            accentGlow="rgba(200, 140, 50, 0.16)"
            className="lg:col-span-5 p-5 sm:p-6"
          >
            <div className="flex flex-col h-full justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-lg bg-[#223668] flex items-center justify-center text-[#dec8a0] shadow-inner shrink-0">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="lc-font-heading text-lg sm:text-xl font-bold text-[#0d0d0d] leading-tight">
                        Official Email
                      </h2>
                      <p className="text-[11px] sm:text-xs text-[#6e6e6e]">
                        Drop us a message anytime
                      </p>
                    </div>
                  </div>
                  <span className="lc-font-heading text-[10px] tracking-[0.16em] font-bold uppercase px-2.5 py-1 rounded-full bg-[#f5f6fa] border border-[#223668]/15 text-[#223668]">
                    HELP DESK
                  </span>
                </div>

                <div className="p-3.5 rounded-lg bg-[#f5f6fa] border border-[#223668]/12 mb-3">
                  <p className="font-mono text-xs sm:text-sm font-bold text-[#223668] break-all mb-2.5">
                    crossroads2k27@hietgroup.org
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href="mailto:crossroads2k27@hietgroup.org?subject=CROSSROADS%202k27%20%E2%80%94%20Fest%20Inquiry"
                      className="flex-1 min-w-[125px] py-2 px-3 rounded bg-[#223668] hover:bg-[#16254b] text-white lc-font-heading text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Send Email</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#dec8a0]" />
                    </a>
                    <button
                      type="button"
                      onClick={(e) => handleCopy(e, 'email', 'crossroads2k27@hietgroup.org')}
                      className="py-2 px-3 rounded bg-white hover:bg-[#f2e8d9]/50 border border-[#223668]/20 text-[#223668] lc-font-heading text-[11px] font-bold uppercase tracking-[0.1em] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedKey === 'email' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-700">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#c88c32]" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Campus Strip + Jump Action */}
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#f5f6fa] border border-[#0d0d0d]/10 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-[#223668] font-medium truncate">
                  <MapPin className="w-3.5 h-3.5 text-[#c88c32] shrink-0" />
                  <span className="truncate">HIET Ghaziabad • NH-9</span>
                </span>
                <button
                  type="button"
                  onClick={handleScrollToForm}
                  className="inline-flex items-center gap-1 text-[#c88c32] hover:text-[#223668] font-bold uppercase tracking-[0.1em] text-[10px] transition-colors shrink-0 cursor-pointer"
                >
                  <span>Inquiry Form</span>
                  <ArrowDown className="w-3 h-3 animate-bounce" />
                </button>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </Motion.div>
    </section>
  );
}
