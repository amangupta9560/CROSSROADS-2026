import { useEffect, useState } from 'react';
import {
  motion as Motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'framer-motion';

const CHAPTERS = [
  { id: 'contact-dispatch', label: '01 CONVENORS' },
  { id: 'contact-transmit', label: '02 MESSAGE' },
  { id: 'contact-portal', label: '03 REGISTER' },
];

/**
 * Scroll-synced expedition waypoint rail for Contact page (desktop) and slim golden progress bar (mobile).
 */
export default function ContactScrollProgress() {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 24,
    restDelta: 0.001,
  });

  const [activeId, setActiveId] = useState('contact-dispatch');
  const [scrollPct, setScrollPct] = useState(0);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    setScrollPct(Math.min(100, Math.max(0, Math.round(latest * 100))));
  });

  useEffect(() => {
    const updateActive = () => {
      const midY = window.scrollY + window.innerHeight * 0.35;
      let current = CHAPTERS[0].id;
      for (const ch of CHAPTERS) {
        const el = document.getElementById(ch.id);
        if (el) {
          const top = el.getBoundingClientRect().top + window.scrollY;
          if (top <= midY) {
            current = ch.id;
          }
        }
      }
      setActiveId(current);
    };

    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateActive);
      window.removeEventListener('resize', updateActive);
    };
  }, []);

  const handleJump = (id) => {
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <>
      {/* Desktop Left-Edge Sunstone Progress Rail */}
      <nav
        aria-label="Contact page sections"
        className="hidden lg:flex fixed left-4 xl:left-6 top-1/2 -translate-y-1/2 z-[98] flex-col items-start gap-3 pointer-events-auto"
      >
        <div className="relative flex flex-col gap-3 pl-4 py-2.5 pr-3 rounded-xl bg-white/92 border border-[#223668]/15 shadow-lg backdrop-blur-sm border-l-2 border-l-[#223668]/20">
          {/* Active accent fill track */}
          <Motion.div
            aria-hidden="true"
            className="absolute left-[-2px] top-0 w-[2px] h-full origin-top bg-gradient-to-b from-[#223668] via-[#c88c32] to-[#0077be]"
            style={{ scaleY: prefersReduced ? 1 : smoothProgress }}
          />

          <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#223668]/10">
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#6e6e6e]">
              SCROLL
            </span>
            <span className="font-mono text-[10px] font-bold text-[#c88c32]">
              {scrollPct}%
            </span>
          </div>

          {CHAPTERS.map((chapter) => {
            const isActive = activeId === chapter.id;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => handleJump(chapter.id)}
                className={`group relative flex items-center gap-2.5 text-left transition-all duration-300 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#c88c32] rounded px-1 ${
                  isActive ? 'opacity-100 translate-x-0.5' : 'opacity-65 hover:opacity-100'
                }`}
              >
                <span className="relative flex items-center justify-center w-2.5 h-2.5">
                  <span
                    className={`w-2 h-2 rotate-45 transition-all duration-300 border ${
                      isActive
                        ? 'bg-[#c88c32] border-[#c88c32] scale-125 shadow-[0_0_8px_rgba(200,140,50,0.65)]'
                        : 'bg-white border-[#223668]/45 group-hover:border-[#223668]'
                    }`}
                  />
                </span>
                <span
                  className={`lc-font-heading text-[10px] tracking-[0.16em] font-bold transition-colors ${
                    isActive ? 'text-[#223668]' : 'text-[#6e6e6e] group-hover:text-[#223668]'
                  }`}
                >
                  {chapter.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Bottom Progress Bar */}
      <div
        aria-hidden="true"
        className="lg:hidden fixed bottom-0 left-0 right-0 h-[2.5px] bg-[#223668]/20 z-[98] pointer-events-none"
      >
        <Motion.div
          className="h-full origin-left bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#0077be]"
          style={{ scaleX: prefersReduced ? 1 : smoothProgress }}
        />
      </div>
    </>
  );
}
