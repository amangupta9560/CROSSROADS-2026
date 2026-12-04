import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Compass, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import FloatingParticles from './FloatingParticles.jsx';
import { TempleDivider } from './OrnamentDivider.jsx';
import { CircularTextRing } from './ReactBitsMotion.jsx';

gsap.registerPlugin(ScrollTrigger);

const FINALE_WORDS = [
  { text: 'YOUR', gold: false },
  { text: 'FEST', gold: true },
  { text: 'MOMENT', gold: false },
  { text: 'STARTS', gold: false },
  { text: 'HERE.', gold: true },
];

export default function FinalGateway({ registrationOpen }) {
  const sectionRef = useRef(null);
  const bgRef = useRef(null);
  const portalBeamRef = useRef(null);
  const wordsContainerRef = useRef(null);
  const leftFrameRef = useRef(null);
  const rightFrameRef = useRef(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !sectionRef.current) return undefined;

    const ctx = gsap.context(() => {
      if (bgRef.current) {
        gsap.fromTo(
          bgRef.current,
          { scale: 1.16 },
          {
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top bottom',
              end: 'bottom bottom',
              scrub: 0.7,
              refreshPriority: 0,
            },
          }
        );
      }

      if (portalBeamRef.current) {
        gsap.fromTo(
          portalBeamRef.current,
          { opacity: 0.15, scaleX: 0.6 },
          {
            opacity: 0.75,
            scaleX: 1.1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 80%',
              end: 'center center',
              scrub: 0.6,
              refreshPriority: 0,
            },
          }
        );
      }

      // Parting side horizon gate frames
      if (leftFrameRef.current && rightFrameRef.current) {
        gsap.fromTo(
          leftFrameRef.current,
          { x: 36, opacity: 0.2 },
          {
            x: 0,
            opacity: 0.85,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 85%',
              end: 'center center',
              scrub: 0.65,
              refreshPriority: 0,
            },
          }
        );
        gsap.fromTo(
          rightFrameRef.current,
          { x: -36, opacity: 0.2 },
          {
            x: 0,
            opacity: 0.85,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 85%',
              end: 'center center',
              scrub: 0.65,
              refreshPriority: 0,
            },
          }
        );
      }

      // Hacknovate-inspired character-by-character scroll assembly
      if (wordsContainerRef.current) {
        const charEls = wordsContainerRef.current.querySelectorAll('.lc-finale-char');
        gsap.fromTo(
          charEls,
          { opacity: 0.16, y: 26, rotateX: 38, scale: 0.9 },
          {
            opacity: 1,
            y: 0,
            rotateX: 0,
            scale: 1,
            stagger: 0.045,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 84%',
              end: 'center center',
              scrub: 0.55,
              refreshPriority: 0,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="gateway"
      ref={sectionRef}
      aria-label="Final Registration Gateway"
      className="relative z-10 min-h-[78dvh] sm:min-h-[84dvh] py-20 sm:py-32 px-4 sm:px-6 lg:px-8 flex items-center justify-center text-center overflow-hidden ss-navy-section ss-dark border-t border-[#dec8a0]/25"
    >
      {/* Campus Annual Fest Grand Celebration Environment */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <img
          ref={bgRef}
          src="/assets/sunstone-fest/gateway-celebration.jpg"
          alt="CROSSROADS 2k27 Annual Fest Celebration at HIET Ghaziabad"
          loading="lazy"
          className="w-full h-full object-cover object-center opacity-50 will-change-transform"
        />
        <div
          ref={portalBeamRef}
          aria-hidden="true"
          className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[28rem] sm:w-[44rem] bg-[radial-gradient(ellipse_at_center,rgba(200,140,50,0.22)_0%,rgba(23,107,155,0.12)_48%,transparent_75%)] blur-2xl"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(34,54,104,0.55)_0%,rgba(22,37,75,0.85)_68%,rgba(21,31,56,0.96)_100%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#16254b]/85 via-transparent to-[#151f38]"
        />
      </div>

      {/* Circular Portal Vortex Ring */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.14]"
      >
        <CircularTextRing
          text="JOIN CROSSROADS 2K27 • REGISTER FREE • FEB 05–06 • "
          sizeClass="w-[340px] h-[340px] sm:w-[500px] sm:h-[500px]"
          textColor="#dec8a0"
          ringColor="#c88c32"
          baseSpeed={7}
          direction={-1}
        />
      </div>

      {/* Parting Horizon Corner Brackets */}
      <div
        ref={leftFrameRef}
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute left-8 lg:left-16 top-1/2 -translate-y-1/2 w-10 h-44 border-l-2 border-t-2 border-b-2 border-[#dec8a0]/40 rounded-l-lg"
      />
      <div
        ref={rightFrameRef}
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute right-8 lg:right-16 top-1/2 -translate-y-1/2 w-10 h-44 border-r-2 border-t-2 border-b-2 border-[#dec8a0]/40 rounded-r-lg"
      />

      <FloatingParticles density="normal" />

      <div className="relative z-10 max-w-4xl mx-auto">
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-[#dec8a0]/40 text-[#dec8a0] text-[10px] sm:text-[11px] uppercase tracking-[0.2em] font-bold mb-6">
          <Compass size={13} className="text-[#c88c32]" />
          <span>HIET GHAZIABAD // JOIN CROSSROADS 2k27</span>
        </span>

        {/* Kinetic Scroll-Assembled Character Display Words */}
        <h2
          ref={wordsContainerRef}
          style={{ perspective: '900px' }}
          className="lc-font-display text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.08] drop-shadow-[0_12px_36px_rgba(0,0,0,0.65)] flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-1"
        >
          {FINALE_WORDS.map((word) => (
            <span
              key={word.text}
              className={`inline-flex ${word.gold ? 'text-[#dec8a0]' : 'text-white'}`}
            >
              {word.text.split('').map((ch, charIdx) => (
                <span
                  key={`${word.text}-${charIdx}`}
                  className="lc-finale-char inline-block will-change-transform"
                >
                  {ch}
                </span>
              ))}
            </span>
          ))}
        </h2>

        <TempleDivider className="my-6" />

        <p className="text-sm sm:text-xl text-white/88 max-w-2xl mx-auto leading-relaxed mb-9 sm:mb-10">
          Two unforgettable days of campus celebration, live stage spotlights, competitions, and
          Celebrity Night await you. Reserve your free pass before slots fill up.
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 sm:gap-4 max-w-xl mx-auto">
          {registrationOpen ? (
            <Link
              to="/register"
              className="flex-1 px-8 py-4 rounded bg-[#c88c32] hover:bg-[#b57b28] text-white lc-font-heading font-bold text-xs sm:text-sm uppercase tracking-[0.14em] whitespace-nowrap inline-flex items-center justify-center gap-2.5 shadow-lg transition-all group cursor-pointer"
            >
              <Sparkles size={16} className="text-[#f2e8d9]" />
              <span>REGISTER NOW FOR FREE</span>
              <ArrowRight
                size={16}
                className="text-white group-hover:translate-x-1 transition-transform duration-200"
              />
            </Link>
          ) : (
            <Link
              to="/events"
              className="flex-1 px-8 py-4 rounded bg-white text-[#223668] hover:bg-[#f5f6fa] lc-font-heading font-bold text-xs sm:text-sm uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Registrations Paused • View Events</span>
            </Link>
          )}

          <Link
            to="/events"
            className="px-7 py-4 rounded bg-white text-[#223668] hover:bg-[#f2e8d9] lc-font-heading font-bold text-xs sm:text-sm uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
          >
            <span>Explore Events</span>
            <ArrowRight size={15} className="text-[#c88c32]" />
          </Link>
        </div>
      </div>
    </section>
  );
}
