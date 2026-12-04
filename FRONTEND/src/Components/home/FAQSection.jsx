import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, ScrollText } from 'lucide-react';
import { faqs } from './homeData.js';
import { CornerFiligree, TempleDivider } from './OrnamentDivider.jsx';
import { BlurText, ScrollStack, ScrollStackItem, ShinyText } from './ReactBitsMotion.jsx';

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

export default function FAQSection({ openFAQ, toggleFAQ }) {
  const prefersReduced = useReducedMotion();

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
          className="text-center mb-8 sm:mb-10"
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

        <div className="mb-3 flex items-center justify-between px-1 text-[11px] font-mono uppercase tracking-[0.14em] text-[#223668]/75">
          <span>Scroll card stack to browse FAQ &amp; guidelines</span>
          <span>Tap any card to expand</span>
        </div>

        <div className="h-[520px] sm:h-[580px] rounded-2xl bg-[#f5f6fa] border border-[#223668]/15 shadow-inner overflow-hidden">
          <ScrollStack
            useWindowScroll={false}
            itemDistance={42}
            itemStackDistance={16}
            stackPosition="8%"
            itemScale={0.035}
            baseScale={0.86}
            dimAmount={0.14}
            holdDistance={120}
            smoothScroll
          >
            {faqs.map((faq, idx) => {
              const isOpen = openFAQ === idx;
              return (
                <ScrollStackItem
                  key={faq.question}
                  itemClassName={`!p-0 !rounded-xl border transition-colors duration-300 overflow-hidden ${
                    isOpen
                      ? 'bg-white border-[#223668]/45'
                      : 'bg-white border-[#0d0d0d]/10 hover:border-[#223668]/35'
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
                      <span
                        className={`lc-font-heading shrink-0 w-8 h-8 rounded border flex items-center justify-center text-xs font-bold transition-colors ${
                          isOpen
                            ? 'bg-[#223668] border-[#223668] text-white'
                            : 'bg-[#f5f6fa] border-[#223668]/20 text-[#223668]'
                        }`}
                      >
                        {ROMAN_NUMERALS[idx] || idx + 1}
                      </span>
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
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 sm:px-8 pb-5 sm:pb-6 pt-3 border-t border-[#0d0d0d]/10 text-sm sm:text-base text-[#222222]/85 leading-relaxed bg-[#f5f6fa]/45">
                          {faq.answer}
                        </div>
                      </Motion.div>
                    )}
                  </AnimatePresence>
                </ScrollStackItem>
              );
            })}
          </ScrollStack>
        </div>
      </div>
    </section>
  );
}
