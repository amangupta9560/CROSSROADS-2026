import { useRef, useState } from 'react';
import { AnimatePresence, motion as Motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Loader2,
  MapPin,
  ScrollText,
  Send,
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

const INPUT_CLASS =
  'w-full px-4 py-3.5 rounded bg-white border border-[#9e9e9e] text-[#0d0d0d] placeholder-[#929cb5] text-sm sm:text-base transition-all duration-300 focus:outline-none focus:border-[#223668] focus:ring-2 focus:ring-[#223668]/20';

const LABEL_CLASS =
  'block lc-font-heading text-[11px] font-bold uppercase tracking-[0.14em] text-[#223668] mb-2';

/**
 * Expedition message dispatch tablet and HIET Ghaziabad campus sanctuary locator with scroll parallax layers.
 */
export default function ContactFormSection({
  formSuccess,
  formError,
  isSubmitting,
  onSubmit,
}) {
  const sectionRef = useRef(null);
  const prefersReduced = useReducedMotion();
  const [focusedField, setFocusedField] = useState('');

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const textureY = useTransform(scrollYProgress, [0, 1], [-32, 32]);
  const watermarkX = useTransform(scrollYProgress, [0, 1], ['-10%', '14%']);
  const compassRotate = useTransform(scrollYProgress, [0, 1], [0, 56]);
  const mapCardY = useTransform(scrollYProgress, [0, 1], [16, -16]);

  return (
    <section
      ref={sectionRef}
      aria-label="Send Message and Visit HIET"
      className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8 bg-[#f5f6fa] overflow-hidden"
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
            backgroundSize: '28px 28px',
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
        className="hidden md:flex absolute -right-28 top-1/4 w-[460px] h-[460px] opacity-[0.06] text-[#223668] pointer-events-none"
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
        className="pointer-events-none select-none overflow-hidden mb-10 relative z-[2]"
      >
        <Motion.div
          style={!prefersReduced ? { x: watermarkX } : undefined}
          className="lc-watermark-text text-[2.2rem] sm:text-[4.2rem] lg:text-[5.8rem] whitespace-nowrap leading-none text-center will-change-transform"
        >
          CONNECT WITH US • HIET GHAZIABAD × SUNSTONE
        </Motion.div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
        {/* Left: Message Form */}
        <Motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-7 relative bg-white border border-[#223668]/15 shadow-[0_18px_50px_rgba(34,54,104,0.1)] rounded-xl p-6 sm:p-9 lg:p-10"
        >
          <CornerFiligree className="top-3 left-3 opacity-65" />
          <CornerFiligree className="top-3 right-3 rotate-90 opacity-65" />
          <CornerFiligree className="bottom-3 left-3 -rotate-90 opacity-50" />
          <CornerFiligree className="bottom-3 right-3 rotate-180 opacity-50" />

          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <div className="inline-flex items-center gap-2 text-[#c88c32] lc-font-heading text-[10px] tracking-[0.18em] uppercase font-bold mb-2">
                <ScrollText className="w-3.5 h-3.5" />
                <span>Fest Inquiry Desk</span>
              </div>
              <h2 className="lc-font-display text-2xl sm:text-4xl font-extrabold text-[#0d0d0d] tracking-tight">
                Send us a <span className="text-[#c88c32]">Message</span>
              </h2>
              <p className="text-xs sm:text-sm text-[#6e6e6e] mt-2">
                Fill out the form below and Team Tech Fusion will get back to you soon.
              </p>
            </div>
            {focusedField && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f5f6fa] border border-[#223668]/20 text-[#223668] font-mono text-[10px] font-bold uppercase tracking-widest shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-[#c88c32] animate-pulse" />
                {focusedField}
              </span>
            )}
          </div>

          <TempleDivider className="my-5" />

          <AnimatePresence mode="wait">
            {formSuccess && (
              <Motion.div
                key="contact-success"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                role="status"
                className="mb-6 p-4 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-3 text-sm font-medium"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Message sent successfully! We will get back to you soon.</span>
              </Motion.div>
            )}

            {formError && (
              <Motion.div
                key="contact-error"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                role="alert"
                className="mb-6 p-4 rounded bg-red-50 border border-red-200 text-red-800 flex items-center gap-3 text-sm font-medium"
              >
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                <span>{formError}</span>
              </Motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={onSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              <div>
                <label htmlFor="contact-name" className={LABEL_CLASS}>
                  Full Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  name="name"
                  required
                  placeholder="Aarav Sharma"
                  onFocus={() => setFocusedField('FULL NAME')}
                  onBlur={() => setFocusedField('')}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="contact-email" className={LABEL_CLASS}>
                  Email *
                </label>
                <input
                  id="contact-email"
                  type="email"
                  name="email"
                  required
                  placeholder="aarav.sharma@college.edu"
                  onFocus={() => setFocusedField('EMAIL')}
                  onBlur={() => setFocusedField('')}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              <div>
                <label htmlFor="contact-mobile" className={LABEL_CLASS}>
                  WhatsApp / Mobile *
                </label>
                <input
                  id="contact-mobile"
                  type="tel"
                  name="mobile"
                  pattern="[6-9][0-9]{9}"
                  required
                  placeholder="9876543210"
                  onFocus={() => setFocusedField('MOBILE')}
                  onBlur={() => setFocusedField('')}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="contact-branch" className={LABEL_CLASS}>
                  Branch *
                </label>
                <select
                  id="contact-branch"
                  name="branch"
                  required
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
              <label htmlFor="contact-message" className={LABEL_CLASS}>
                Message *
              </label>
              <textarea
                id="contact-message"
                name="message"
                required
                rows="4"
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
              className="w-full py-4 rounded bg-[#c88c32] hover:bg-[#b57b28] text-white lc-font-heading font-bold text-xs sm:text-sm uppercase tracking-[0.14em] flex items-center justify-center gap-2.5 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer shadow-md transition-colors"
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
          className="lg:col-span-5 flex flex-col gap-6 will-change-transform"
        >
          <Motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="relative bg-white border border-[#223668]/15 shadow-[4px_4px_16px_rgba(34,54,104,0.08)] rounded-xl p-6 sm:p-7"
          >
            <CornerFiligree className="top-2.5 right-2.5 rotate-90 opacity-60" />

            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-md bg-[#223668] flex items-center justify-center text-[#dec8a0] shrink-0 shadow-sm">
                <MapPin className="w-6 h-6" />
              </div>
              <div>
                <span className="lc-font-heading text-[10px] tracking-[0.18em] uppercase text-[#c88c32] font-bold">
                  CAMPUS LOCATION
                </span>
                <h3 className="lc-font-heading text-xl sm:text-2xl font-bold text-[#0d0d0d] mt-1">
                  Visit Us
                </h3>
                <p className="text-sm sm:text-base text-[#223668] font-bold mt-1">
                  HIET Ghaziabad Campus
                </p>
                <p className="text-xs sm:text-sm text-[#6e6e6e] mt-2 leading-relaxed">
                  Plot No. 766, 26th KM Milestone, NH-9
                  <br />
                  Ghaziabad, Uttar Pradesh – 201015
                </p>
              </div>
            </div>
          </Motion.div>

          <Motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="relative bg-white border border-[#223668]/15 shadow-[4px_4px_16px_rgba(34,54,104,0.08)] rounded-xl p-2.5 sm:p-3.5"
          >
            <div className="flex items-center justify-between px-2 pb-2.5 text-[10px] font-mono uppercase tracking-[0.14em] text-[#223668] font-bold">
              <span className="inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#c88c32]" />
                <span>CAMPUS DIRECTIONS</span>
              </span>
              <span className="text-[#6e6e6e]">28.6733° N, 77.4913° E</span>
            </div>

            <div className="relative h-72 sm:h-80 rounded-lg overflow-hidden border border-[#0d0d0d]/10 bg-[#f5f6fa]">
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
