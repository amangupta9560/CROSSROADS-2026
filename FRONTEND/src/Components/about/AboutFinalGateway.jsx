import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ArrowUpRight, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import FloatingParticles from '../home/FloatingParticles.jsx';
import { TempleDivider } from '../home/OrnamentDivider.jsx';
import GhostTypeText from './GhostTypeText.jsx';

gsap.registerPlugin(ScrollTrigger);

const GATEWAY_WORDS = [
  { text: 'EVERY', gold: false },
  { text: 'MEMORY', gold: true },
  { text: 'BEGINS', gold: false },
  { text: 'WITH', gold: false },
  { text: 'ONE', gold: false },
  { text: 'STEP.', gold: true },
];

export default function AboutFinalGateway() {
  const sectionRef = useRef(null);
  const bgRef = useRef(null);
  const beamRef = useRef(null);
  const wordsRef = useRef(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !sectionRef.current) return undefined;

    const ctx = gsap.context(() => {
      if (bgRef.current) {
        gsap.fromTo(
          bgRef.current,
          { scale: 1.18 },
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

      if (beamRef.current) {
        gsap.fromTo(
          beamRef.current,
          { opacity: 0.15, scaleX: 0.55 },
          {
            opacity: 0.85,
            scaleX: 1.12,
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

      if (wordsRef.current) {
        const words = wordsRef.current.querySelectorAll('.lc-about-finale-word');
        gsap.fromTo(
          words,
          { opacity: 0.22, y: 18 },
          {
            opacity: 1,
            y: 0,
            stagger: 0.14,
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
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Final CROSSROADS 2k27 Gateway"
      className="relative min-h-[85dvh] py-20 sm:py-28 px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center text-center overflow-hidden ss-navy-section ss-dark"
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <img
          ref={bgRef}
          src="/assets/sunstone-fest/gateway-celebration.jpg"
          alt="CROSSROADS 2k27 Celebration at Hi-Tech Institute of Engineering & Technology Ghaziabad"
          loading="lazy"
          className="w-full h-full object-cover object-center opacity-50 will-change-transform"
        />
        <div
          ref={beamRef}
          aria-hidden="true"
          className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[26rem] sm:w-[44rem] bg-[radial-gradient(ellipse_at_center,rgba(200,140,50,0.22)_0%,rgba(23,107,155,0.12)_50%,transparent_76%)] blur-2xl"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(34,54,104,0.52)_0%,rgba(22,37,75,0.88)_68%,rgba(21,31,56,0.97)_100%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#16254b] via-transparent to-[#151f38]"
        />
      </div>

      <FloatingParticles density="normal" />

      <div className="relative z-10 max-w-4xl mx-auto">
        <div className="w-14 h-14 rounded-lg bg-white/10 border border-[#dec8a0]/40 flex items-center justify-center text-[#dec8a0] mx-auto mb-6 shadow-md">
          <Target size={26} />
        </div>

        <h2
          ref={wordsRef}
          className="lc-font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] drop-shadow-[0_12px_36px_rgba(0,0,0,0.55)] flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-1"
        >
          {GATEWAY_WORDS.map((word, idx) => (
            <span
              key={`${word.text}-${idx}`}
              className={`lc-about-finale-word inline-block ${word.gold ? 'text-[#dec8a0]' : 'text-white'
                }`}
            >
              {word.text}
            </span>
          ))}
        </h2>

        <TempleDivider className="my-5" />

        <div className="mb-4 min-h-[26px] flex items-center justify-center">
          <GhostTypeText
            text="THE STAGE OPENS FOR "
            completions={[
              'CREATIVE PERFORMERS.',
              'CAMPUS ARTISTS.',
              'FEARLESS TEAMS.',
              'CROSSROADS 2k27.',
            ]}
            className="lc-font-heading text-xs sm:text-sm uppercase tracking-[0.18em] font-bold text-white"
            accentColor="#dec8a0"
          />
        </div>

        <p className="text-base sm:text-xl text-white/90 max-w-2xl mx-auto leading-relaxed mb-4">
          Your moment awaits. Be part of CROSSROADS 2k27 at{' '}
          <a
            href="https://www.google.com/maps/search/?api=1&query=Hi-Tech+Institute+of+Engineering+%26+Technology+Ghaziabad"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#dec8a0] font-bold underline decoration-[#dec8a0]/50 hover:text-white transition-colors"
          >
            Hi-Tech Institute of Engineering &amp; Technology Ghaziabad
          </a>
          .
        </p>

        <p className="text-xs sm:text-sm text-white/75 max-w-2xl mx-auto leading-relaxed mb-9">
          Registrations open on <strong className="text-white">December 15, 2026</strong> and
          close on <strong className="text-[#dec8a0]">February 10, 2027</strong>. Reserve your pass
          before <strong className="text-[#dec8a0]">26 &amp; 27 February 2027</strong>.
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 sm:gap-4 max-w-xl mx-auto mb-14">
          <Link
            to="/register"
            className="flex-1 px-8 py-4 rounded bg-[#c88c32] hover:bg-[#b57b28] text-white lc-font-heading font-bold text-xs sm:text-sm tracking-[0.14em] uppercase whitespace-nowrap inline-flex items-center justify-center gap-2.5 shadow-lg transition-all group cursor-pointer"
          >
            <span>REGISTER YOUR TEAM</span>
            <ArrowUpRight
              size={17}
              className="text-white shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
            />
          </Link>

          <Link
            to="/events"
            className="px-7 py-4 rounded bg-white text-[#223668] hover:bg-[#f2e8d9] lc-font-heading font-bold text-xs sm:text-sm tracking-[0.14em] uppercase whitespace-nowrap inline-flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
          >
            <span>EXPLORE THE EVENTS</span>
            <ArrowRight size={15} className="text-[#c88c32]" />
          </Link>
        </div>

        <div className="pt-7 border-t border-white/15 text-xs sm:text-sm text-white/75 space-y-1.5">
          <p className="lc-font-heading text-[#dec8a0] font-bold tracking-wider">
            CROSSROADS 2k27 | 26 Feb &amp; 27 Feb 2027
          </p>
          <p className="text-white/75 text-sm sm:text-base font-medium">
            Registration Window: December 15, 2026 – February 10, 2027 •{' '}
            <a
              href="https://www.google.com/maps/search/?api=1&query=Hi-Tech+Institute+of+Engineering+%26+Technology+Ghaziabad"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#dec8a0] hover:text-white underline decoration-[#dec8a0]/40"
            >
              Hi-Tech Institute of Engineering &amp; Technology Ghaziabad ↗
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
