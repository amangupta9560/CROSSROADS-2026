import { useRef } from 'react';
import {
  AnimatePresence,
  motion as Motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'framer-motion';
import { ChevronDown, ScrollText } from 'lucide-react';
import { faqs } from './homeData.js';
import { CornerFiligree, TempleDivider } from './OrnamentDivider.jsx';
import { BlurText, ShinyText } from './ReactBitsMotion.jsx';

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

export default function FAQSection({ openFAQ, toggleFAQ }) {
  const prefersReduced = useReducedMotion();
  const listRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: listRef,
    offset: ['start 80%', 'end 60%'],
  });
  const spineScaleY = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 26,
    restDelta: 0.001,
  });

  return (
    <section
      id="faq"
      className="relative z-10 py-18 sm:py-28 px-4 sm:px-6 lg:px-8 bg-white border-t border-[#0d0d0d]/10 overflow-hidden"
    >
      <div className="max-w-4xl mx-auto">
        <Motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-10 sm:mb-14"
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#f5f6fa] border border-[#223668]/15 text-[#223668] text-[10px] sm:text-[11px] uppercase tracking-[0.22em] font-bold mb-4">
            <ScrollText size={13} className="text-[#c88c32]" />
            <span>Help &amp; Guidelines</span>
          </span>
          <h2 className="lc-font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0d0d0d]">
            <BlurText text="FREQUENTLY ASKED" wordClassName="text-[#0d0d0d]" />{' '}
            <ShinyText className="text-[#c88c32]">QUESTIONS</ShinyText>
          </h2>
          <TempleDivider className="my-4" />
          <p className="text-[#6e6e6e] text-sm sm:text-lg max-w-xl mx-auto">
            Everything you need to know about participating in CROSSROADS 2k27.
          </p>
        </Motion.div>

        <div ref={listRef} className="relative pl-0 sm:pl-7">
          {/* Scroll-Driven Vertical Reading Spine */}
          <div
            aria-hidden="true"
            className="hidden sm:block absolute left-2 top-2 bottom-2 w-[2px] rounded-full bg-[#223668]/12 overflow-hidden"
          >
            <Motion.div
              className="w-full h-full origin-top bg-gradient-to-b from-[#223668] via-[#c88c32] to-[#0077be]"
              style={{ scaleY: prefersReduced ? 1 : spineScaleY }}
            />
          </div>

          <div className="space-y-3.5 sm:space-y-4">
            {faqs.map((faq, idx) => {
              const isOpen = openFAQ === idx;
              const fromLeft = idx % 2 === 0;
              return (
                <Motion.div
                  key={faq.question}
                  initial={
                    prefersReduced
                      ? false
                      : { opacity: 0, x: fromLeft ? -22 : 22, y: 12 }
                  }
                  whileInView={{ opacity: 1, x: 0, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{
                    type: 'spring',
                    stiffness: 155,
                    damping: 20,
                    delay: idx * 0.04,
                  }}
                  className={`relative rounded-lg border transition-all duration-300 overflow-hidden ${
                    isOpen
                      ? 'bg-white border-[#223668]/35 shadow-[0_14px_32px_-12px_rgba(34,54,104,0.14)]'
                      : 'bg-[#f5f6fa]/75 border-[#0d0d0d]/10 hover:border-[#223668]/30 hover:bg-white'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-0 bottom-0 w-[3px] bg-gradient-to-b from-[#223668] to-[#c88c32] transition-opacity duration-300 ${
                      isOpen ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  <CornerFiligree
                    className={`absolute top-1.5 left-1.5 transition-opacity ${
                      isOpen ? 'opacity-80' : 'opacity-30'
                    }`}
                  />

                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleFAQ(idx)}
                    className="w-full p-4 sm:p-6 text-left flex items-center justify-between gap-3 sm:gap-4 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 sm:gap-4 pl-2">
                      <Motion.span
                        initial={prefersReduced ? false : { rotate: -90, scale: 0.7 }}
                        whileInView={{ rotate: 0, scale: 1 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.4, delay: idx * 0.04 }}
                        className={`lc-font-heading shrink-0 w-8 h-8 rounded border flex items-center justify-center text-xs font-bold transition-colors ${
                          isOpen
                            ? 'bg-[#223668] border-[#223668] text-white'
                            : 'bg-white border-[#223668]/20 text-[#223668]'
                        }`}
                      >
                        {ROMAN_NUMERALS[idx] || idx + 1}
                      </Motion.span>
                      <span className="lc-font-heading text-sm sm:text-lg font-bold text-[#0d0d0d] tracking-tight">
                        {faq.question}
                      </span>
                    </div>
                    <ChevronDown
                      size={20}
                      className={`text-[#223668] shrink-0 transition-transform duration-300 ${
                        isOpen ? 'rotate-180 text-[#c88c32]' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <Motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <Motion.div
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.25, delay: 0.05 }}
                          className="px-5 sm:px-8 pb-5 sm:pb-6 pt-3 border-t border-[#0d0d0d]/10 text-sm sm:text-base text-[#222222]/85 leading-relaxed"
                        >
                          {faq.answer}
                        </Motion.div>
                      </Motion.div>
                    )}
                  </AnimatePresence>
                </Motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
