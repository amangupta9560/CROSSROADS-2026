import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion as Motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Trophy, X } from 'lucide-react';
import { winnersList } from './eventsData.js';
import { TempleDivider } from '../home/OrnamentDivider.jsx';
import { CircularGallery } from '../home/ReactBitsMotion.jsx';
import FloatingParticles from '../home/FloatingParticles.jsx';

export default function HallOfFameSection() {
  const prefersReducedMotion = useReducedMotion();
  const [activeWinner, setActiveWinner] = useState(null);
  const sectionRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const mapParallaxY = useTransform(scrollYProgress, [0, 1], [-28, 28]);
  const watermarkX = useTransform(scrollYProgress, [0, 1], ['-12%', '16%']);

  const galleryItems = useMemo(
    () =>
      winnersList.map((w) => ({
        image: w.imageSrc,
        text: w.edition || w.name,
        description: w.name,
        alt: w.name,
      })),
    []
  );

  useEffect(() => {
    if (!activeWinner) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setActiveWinner(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeWinner]);

  return (
    <section
      ref={sectionRef}
      aria-label="Hall of Fame"
      className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-white via-[#fcfaf5] to-[#f2e8d9] border-t border-[#0d0d0d]/10 overflow-hidden"
    >
      <Motion.div
        aria-hidden="true"
        style={!prefersReducedMotion ? { y: mapParallaxY } : undefined}
        className="absolute -inset-8 pointer-events-none opacity-35 will-change-transform"
      >
        <div
          className="w-full h-full"
          style={{
            backgroundImage:
              'radial-gradient(rgba(200, 140, 50, 0.14) 1px, transparent 1px)',
            backgroundSize: '30px 30px',
          }}
        />
      </Motion.div>
      <FloatingParticles density="sparse" />

      {/* Scrubbed Horizontal Monumental Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none overflow-hidden py-1 mb-2 relative z-[2]"
      >
        <Motion.div
          style={!prefersReducedMotion ? { x: watermarkX } : undefined}
          className="lc-watermark-text text-[2.4rem] sm:text-[4.5rem] lg:text-[6rem] whitespace-nowrap leading-none text-center will-change-transform"
        >
          CHAMPIONS OF CROSSROADS • HALL OF FAME
        </Motion.div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto">
        <Motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-12"
        >
          <div className="w-14 h-14 rounded-lg bg-[#223668] border border-[#223668] flex items-center justify-center text-[#dec8a0] mx-auto mb-5 shadow-md">
            <Trophy className="w-7 h-7" />
          </div>
          <h2 className="lc-font-display text-3xl sm:text-5xl font-extrabold text-[#0d0d0d] tracking-tight">
            HALL OF <span className="text-[#c88c32]">FAME</span>
          </h2>
          <TempleDivider className="my-4" />
          <p className="text-sm sm:text-lg text-[#6e6e6e]">
            Proud Winners • Past Editions of CROSSROADS
          </p>
        </Motion.div>

        <div className="relative h-[430px] sm:h-[520px] rounded-2xl bg-[#151f38] border border-[#223668]/30 shadow-[0_24px_60px_rgba(21,31,56,0.22)] overflow-hidden">
          <CircularGallery
            items={galleryItems}
            bend={2.8}
            itemSize={1}
            itemAspect={0.82}
            gap={0.28}
            borderRadius={0.06}
            wave={1}
            fadeEdges={0.12}
            textColor="#dec8a0"
            font="bold 22px Public Sans, sans-serif"
            showTitles
            scrollSpeed={2}
            scrollEase={0.05}
            autoScroll={!prefersReducedMotion}
            onItemClick={(_item, idx) => {
              const target = winnersList[idx];
              if (target) setActiveWinner(target);
            }}
          />
          <div className="pointer-events-none absolute bottom-3.5 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-[#151f38]/85 border border-[#dec8a0]/35 text-[10px] sm:text-xs font-mono uppercase tracking-[0.16em] text-[#dec8a0] backdrop-blur-sm shadow-md whitespace-nowrap">
            Drag, Scroll, or Click Any Champion Photo
          </div>
        </div>
      </div>

      {/* Lightbox Modal for Past Winner Photos */}
      <AnimatePresence>
        {activeWinner && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setActiveWinner(null)}
            className="fixed inset-0 z-[210] flex items-center justify-center p-4 bg-[#151f38]/75 backdrop-blur-md"
          >
            <Motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-3xl w-full rounded-xl bg-white border border-[#223668]/20 shadow-2xl p-3 sm:p-4"
            >
              <button
                type="button"
                onClick={() => setActiveWinner(null)}
                aria-label="Close winner preview"
                className="absolute top-5 right-5 z-20 p-2 rounded-full bg-white/95 border border-[#223668]/20 text-[#223668] hover:text-[#c88c32] shadow-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={activeWinner.imageSrc}
                alt={activeWinner.name}
                className="w-full max-h-[80dvh] object-contain rounded-lg bg-[#f5f6fa]"
              />
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
