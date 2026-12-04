import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion as Motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  ScrollText,
  Send,
  Sparkles,
} from 'lucide-react';
import { CornerFiligree, TempleDivider } from '../home/OrnamentDivider.jsx';
import FloatingParticles from '../home/FloatingParticles.jsx';
import { AncientSunDisc } from '../about/JungleCanopyVectors.jsx';

const BRANCH_OPTIONS = [
  { value: '', label: 'Select Branch' },
  { value: 'CSE', label: 'CSE' },
  { value: 'IT', label: 'IT' },
  { value: 'ECE', label: 'ECE' },
  { value: 'EE', label: 'EE' },
  { value: 'ME', label: 'ME' },
  { value: 'BCA', label: 'BCA' },
  { value: 'BBA', label: 'BBA' },
  { value: 'MBA', label: 'MBA' },
  { value: 'MCA', label: 'MCA' },
];

const QUICK_INQUIRY_CHIPS = [
  {
    label: 'Event Rules',
    template: 'Hi Team, I need clarification on event rules & team size for ',
  },
  {
    label: 'Registration Help',
    template: 'Hi Team, I need help with our squad registration / confirmation pass for ',
  },
  {
    label: 'Schedule & Venue',
    template: 'Hi Team, could you share the reporting time and venue details for ',
  },
  {
    label: 'Campus Entry',
    template: 'Hi Team, what ID documents and reporting guidelines apply for external college participants?',
  },
];

const INITIAL_FIELDS = {
  name: '',
  email: '',
  mobile: '',
  branch: '',
  message: '',
};

const CAMPUS_ADDRESS =
  'Hi-Tech Institute of Engineering & Technology (HIET), Plot No. 766, 26th KM Milestone, NH-9, Ghaziabad, Uttar Pradesh - 201015';

const MAPS_DIRECTIONS_URL =
  'https://www.google.com/maps/search/?api=1&query=Hi-Tech+Institute+of+Engineering+%26+Technology+Ghaziabad';

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#9e9e9e]/80 text-[#0d0d0d] placeholder-[#929cb5] text-sm transition-all duration-200 focus:outline-none focus:border-[#223668] focus:ring-2 focus:ring-[#223668]/20';

const LABEL_CLASS =
  'flex items-center justify-between lc-font-heading text-[10px] font-bold uppercase tracking-[0.14em] text-[#223668] mb-1.5';

/**
 * Expedition message dispatch tablet and HIET Ghaziabad campus sanctuary locator with scroll parallax layers and interactive completion feedback.
 */
export default function ContactFormSection({
  formSuccess,
  formError,
  isSubmitting,
  onSubmit,
}) {
  const sectionRef = useRef(null);
  const messageInputRef = useRef(null);
  const copyTimerRef = useRef(null);
  const prefersReduced = useReducedMotion();

  const [focusedField, setFocusedField] = useState('');
  const [fields, setFields] = useState(INITIAL_FIELDS);
  const [copiedAddress, setCopiedAddress] = useState(false);

  const resetFields = useCallback(() => {
    setFields(INITIAL_FIELDS);
    setFocusedField('');
  }, []);

  const handleFormSubmit = useCallback(
    (e) => {
      onSubmit(e, resetFields);
    },
    [onSubmit, resetFields]
  );

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleFieldChange = useCallback((e) => {
    const { name, value } = e.target;
    if (name === 'mobile') {
      const digitsOnly = value.replace(/\D/g, '').slice(0, 10);
      setFields((prev) => ({ ...prev, mobile: digitsOnly }));
      return;
    }
    if (name === 'message') {
      setFields((prev) => ({ ...prev, message: value.slice(0, 500) }));
      return;
    }
    setFields((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleApplyChip = useCallback((template) => {
    setFields((prev) => ({
      ...prev,
      message: template.slice(0, 500),
    }));
    setFocusedField('MESSAGE');
    messageInputRef.current?.focus();
  }, []);

  const handleCopyAddress = useCallback(() => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(CAMPUS_ADDRESS).catch(() => {});
    }
    setCopiedAddress(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedAddress(false), 1800);
  }, []);

  const validation = useMemo(() => {
    const nameValid = fields.name.trim().length >= 2;
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim());
    const mobileValid = /^[6-9]\d{9}$/.test(fields.mobile.trim());
    const branchValid = Boolean(fields.branch);
    const messageValid = fields.message.trim().length >= 5;
    const readyCount = [nameValid, emailValid, mobileValid, branchValid, messageValid].filter(
      Boolean
    ).length;

    return {
      nameValid,
      emailValid,
      mobileValid,
      branchValid,
      messageValid,
      readyCount,
      pct: Math.round((readyCount / 5) * 100),
    };
  }, [fields]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    mass: 0.4,
  });

  const textureY = useTransform(smoothScroll, [0, 1], [-24, 24]);
  const watermarkX = useTransform(smoothScroll, [0, 1], ['-10%', '12%']);
  const compassRotate = useTransform(smoothScroll, [0, 1], [0, 64]);
  const formCardY = useTransform(smoothScroll, [0, 1], [10, -10]);
  const mapCardY = useTransform(smoothScroll, [0, 1], [22, -18]);
  const accentScaleX = useTransform(smoothScroll, [0.05, 0.55], [0.15, 1]);

  return (
    <section
      ref={sectionRef}
      aria-label="Send Message and Visit HIET"
      className="relative py-10 sm:py-14 px-4 sm:px-6 lg:px-8 bg-[#f5f6fa] overflow-hidden"
    >
      {/* Subtle Parallax Grid Pattern */}
      <Motion.div
        aria-hidden="true"
        style={!prefersReduced ? { y: textureY } : undefined}
        className="absolute -inset-8 pointer-events-none opacity-45 will-change-transform"
      >
        <div
          className="w-full h-full"
          style={{
            backgroundImage:
              'radial-gradient(rgba(34, 54, 104, 0.08) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        />
      </Motion.div>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-white/75 via-transparent to-[#f2e8d9]/65 pointer-events-none"
      />

      {/* Scroll-Rotating Background Disc */}
      <div
        aria-hidden="true"
        className="hidden md:flex absolute -right-24 top-1/4 w-[380px] h-[380px] opacity-[0.06] text-[#223668] pointer-events-none"
      >
        <Motion.div
          style={!prefersReduced ? { rotate: compassRotate } : undefined}
          className="w-full h-full will-change-transform"
        >
          <AncientSunDisc className="w-full h-full" />
        </Motion.div>
      </div>

      <FloatingParticles density="sparse" />

      {/* Scrubbed Horizontal Campus Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none overflow-hidden mb-5 relative z-[2]"
      >
        <Motion.div
          style={!prefersReduced ? { x: watermarkX } : undefined}
          className="lc-watermark-text text-[1.75rem] sm:text-[3.2rem] lg:text-[4.4rem] whitespace-nowrap leading-none text-center will-change-transform"
        >
          CONNECT WITH US • HIET GHAZIABAD
        </Motion.div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
        {/* Left: Message Form */}
        <Motion.div
          style={!prefersReduced ? { y: formCardY } : undefined}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-7 relative bg-white border border-[#223668]/15 shadow-[0_16px_44px_rgba(34,54,104,0.1)] rounded-xl p-5 sm:p-7 will-change-transform"
        >
          <CornerFiligree className="top-2.5 left-2.5 opacity-65" />
          <CornerFiligree className="top-2.5 right-2.5 rotate-90 opacity-65" />
          <CornerFiligree className="bottom-2.5 left-2.5 -rotate-90 opacity-50" />
          <CornerFiligree className="bottom-2.5 right-2.5 rotate-180 opacity-50" />

          {/* Live Scroll Accent Strip */}
          <Motion.div
            aria-hidden="true"
            style={!prefersReduced ? { scaleX: accentScaleX } : undefined}
            className="h-[2px] w-full origin-left bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#0077be] rounded-full mb-4"
          />

          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
            <div>
              <div className="inline-flex items-center gap-2 text-[#c88c32] lc-font-heading text-[10px] tracking-[0.18em] uppercase font-bold mb-1">
                <ScrollText className="w-3.5 h-3.5" />
                <span>Fest Inquiry Desk</span>
              </div>
              <h2 className="lc-font-display text-2xl sm:text-3xl font-extrabold text-[#0d0d0d] tracking-tight">
                Send us a <span className="text-[#c88c32]">Message</span>
              </h2>
              <p className="text-xs sm:text-sm text-[#6e6e6e] mt-1">
                Fill out the form below and Team Tech Fusion will get back to you soon.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <AnimatePresence mode="wait">
                {focusedField && (
                  <Motion.span
                    key={focusedField}
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    transition={{ duration: 0.16 }}
                    className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f5f6fa] border border-[#223668]/20 text-[#223668] font-mono text-[10px] font-bold uppercase tracking-widest shrink-0"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#c88c32] animate-pulse" />
                    {focusedField}
                  </Motion.span>
                )}
              </AnimatePresence>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono text-[10px] font-bold border transition-colors ${
                  validation.readyCount === 5
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                    : 'bg-[#f5f6fa] border-[#223668]/15 text-[#223668]'
                }`}
              >
                {validation.readyCount === 5 && <Check className="w-3 h-3" />}
                <span>{validation.readyCount}/5 Ready</span>
              </span>
            </div>
          </div>

          {/* Live Form Readiness Meter */}
          <div className="w-full h-1.5 rounded-full bg-[#f5f6fa] overflow-hidden mb-3.5 border border-[#223668]/10">
            <Motion.div
              className="h-full rounded-full"
              initial={false}
              animate={{
                width: `${validation.pct}%`,
                backgroundColor:
                  validation.readyCount === 5
                    ? '#10b981'
                    : validation.readyCount >= 3
                      ? '#c88c32'
                      : '#223668',
              }}
              transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            />
          </div>

          <TempleDivider className="my-3" />

          <AnimatePresence mode="wait">
            {formSuccess && (
              <Motion.div
                key="contact-success"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                role="status"
                className="mb-4 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-3 text-xs sm:text-sm font-medium"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Message sent successfully! We will get back to you soon.</span>
              </Motion.div>
            )}

            {formError && (
              <Motion.div
                key="contact-error"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                role="alert"
                className="mb-4 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 flex items-center gap-3 text-xs sm:text-sm font-medium"
              >
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                <span>{formError}</span>
              </Motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleFormSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="contact-name" className={LABEL_CLASS}>
                  <span>Full Name *</span>
                  {validation.nameValid && (
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  )}
                </label>
                <input
                  id="contact-name"
                  type="text"
                  name="name"
                  required
                  value={fields.name}
                  onChange={handleFieldChange}
                  placeholder="Aarav Sharma"
                  onFocus={() => setFocusedField('FULL NAME')}
                  onBlur={() => setFocusedField('')}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="contact-email" className={LABEL_CLASS}>
                  <span>Email *</span>
                  {validation.emailValid && (
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  )}
                </label>
                <input
                  id="contact-email"
                  type="email"
                  name="email"
                  required
                  value={fields.email}
                  onChange={handleFieldChange}
                  placeholder="aarav.sharma@college.edu"
                  onFocus={() => setFocusedField('EMAIL')}
                  onBlur={() => setFocusedField('')}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="contact-mobile" className={LABEL_CLASS}>
                  <span>WhatsApp / Mobile *</span>
                  <span
                    className={`font-mono text-[10px] normal-case ${
                      validation.mobileValid ? 'text-emerald-600 font-bold' : 'text-[#6e6e6e]'
                    }`}
                  >
                    {validation.mobileValid
                      ? 'Valid 10-digit'
                      : `${fields.mobile.length}/10 digits`}
                  </span>
                </label>
                <input
                  id="contact-mobile"
                  type="tel"
                  name="mobile"
                  pattern="[6-9][0-9]{9}"
                  inputMode="numeric"
                  required
                  value={fields.mobile}
                  onChange={handleFieldChange}
                  placeholder="9876543210"
                  onFocus={() => setFocusedField('MOBILE')}
                  onBlur={() => setFocusedField('')}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="contact-branch" className={LABEL_CLASS}>
                  <span>Branch *</span>
                  {validation.branchValid && (
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  )}
                </label>
                <select
                  id="contact-branch"
                  name="branch"
                  required
                  value={fields.branch}
                  onChange={handleFieldChange}
                  onFocus={() => setFocusedField('BRANCH')}
                  onBlur={() => setFocusedField('')}
                  className={`${INPUT_CLASS} cursor-pointer`}
                >
                  {BRANCH_OPTIONS.map((opt) => (
                    <option
                      key={opt.value || 'empty'}
                      value={opt.value}
                      className="bg-white text-[#0d0d0d]"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label htmlFor="contact-message" className="lc-font-heading text-[10px] font-bold uppercase tracking-[0.14em] text-[#223668]">
                  Message *
                </label>
                <span className="font-mono text-[10px] text-[#6e6e6e]">
                  {fields.message.length}/500
                </span>
              </div>

              {/* Quick Inquiry Template Chips */}
              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#c88c32] mr-0.5">
                  <Sparkles className="w-3 h-3" />
                  Quick fill:
                </span>
                {QUICK_INQUIRY_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => handleApplyChip(chip.template)}
                    className="px-2 py-0.5 rounded-full bg-[#f5f6fa] hover:bg-[#f2e8d9] border border-[#223668]/15 hover:border-[#c88c32]/50 text-[10px] font-semibold text-[#223668] transition-colors cursor-pointer"
                  >
                    + {chip.label}
                  </button>
                ))}
              </div>

              <textarea
                ref={messageInputRef}
                id="contact-message"
                name="message"
                required
                rows="3"
                value={fields.message}
                onChange={handleFieldChange}
                placeholder="Tell us about your query or event interest..."
                onFocus={() => setFocusedField('MESSAGE')}
                onBlur={() => setFocusedField('')}
                className={`${INPUT_CLASS} resize-none`}
              />
            </div>

            <Motion.button
              type="submit"
              disabled={isSubmitting}
              whileHover={!isSubmitting && !prefersReduced ? { scale: 1.012 } : undefined}
              whileTap={!isSubmitting && !prefersReduced ? { scale: 0.988 } : undefined}
              className="lc-gold-btn w-full py-3.5 rounded-lg bg-[#c88c32] hover:bg-[#b57b28] text-white lc-font-heading font-bold text-xs sm:text-sm uppercase tracking-[0.14em] flex items-center justify-center gap-2.5 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer shadow-md transition-colors"
              style={{ backgroundColor: '#c88c32' }}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>SUBMITTING...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>SUBMIT CONTACT FORM</span>
                </>
              )}
            </Motion.button>
          </form>
        </Motion.div>

        {/* Right: Visit Us Card + Campus Map */}
        <Motion.div
          style={!prefersReduced ? { y: mapCardY } : undefined}
          className="lg:col-span-5 flex flex-col gap-4 will-change-transform"
        >
          <Motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="relative bg-white border border-[#223668]/15 shadow-[4px_4px_16px_rgba(34,54,104,0.08)] rounded-xl p-5"
          >
            <CornerFiligree className="top-2.5 right-2.5 rotate-90 opacity-60" />

            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-lg bg-[#223668] flex items-center justify-center text-[#dec8a0] shrink-0 shadow-sm">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="lc-font-heading text-[10px] tracking-[0.18em] uppercase text-[#c88c32] font-bold">
                  CAMPUS LOCATION
                </span>
                <h3 className="lc-font-heading text-lg sm:text-xl font-bold text-[#0d0d0d] mt-0.5">
                  Visit Us
                </h3>
                <p className="text-xs sm:text-sm text-[#223668] font-bold mt-0.5">
                  HIET Ghaziabad Campus
                </p>
                <p className="text-xs text-[#6e6e6e] mt-1 leading-relaxed">
                  Plot No. 766, 26th KM Milestone, NH-9, Ghaziabad, UP – 201015
                </p>

                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <a
                    href={MAPS_DIRECTIONS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#223668] hover:bg-[#16254b] text-white text-[11px] font-bold uppercase tracking-[0.08em] transition-colors"
                  >
                    <span>Open in Maps</span>
                    <ExternalLink className="w-3 h-3 text-[#dec8a0]" />
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#f5f6fa] hover:bg-[#f2e8d9]/60 border border-[#223668]/15 text-[#223668] text-[11px] font-bold uppercase tracking-[0.08em] transition-colors cursor-pointer"
                  >
                    {copiedAddress ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-700">Copied Address</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-[#c88c32]" />
                        <span>Copy Address</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </Motion.div>

          <Motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="relative bg-white border border-[#223668]/15 shadow-[4px_4px_16px_rgba(34,54,104,0.08)] rounded-xl p-2.5 sm:p-3"
          >
            <div className="flex items-center justify-between px-1.5 pb-2 text-[10px] font-mono uppercase tracking-[0.14em] text-[#223668] font-bold">
              <span className="inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#c88c32]" />
                <span>CAMPUS DIRECTIONS</span>
              </span>
              <span className="text-[#6e6e6e]">28.6733° N, 77.4913° E</span>
            </div>

            <div className="relative h-52 sm:h-60 rounded-lg overflow-hidden border border-[#0d0d0d]/10 bg-[#f5f6fa]">
              <iframe
                title="HIET Ghaziabad Campus Map"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3500.545251972305!2d77.49128877566565!3d28.673331882226368!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390cf2c4cac27f99%3A0xd9961659aee6d5b2!2sHi-Tech%20Institute%20of%20Engineering%20%26%20Technology!5e0!3m2!1sen!2sin!4v1739723721387!5m2!1sen!2sin"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </Motion.div>
        </Motion.div>
      </div>
    </section>
  );
}
