import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  motion as Motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'framer-motion';

/**
 * ReactBits-inspired BlurText: Staggered word/character reveal transitioning smoothly
 * from soft blur and vertical offset into crisp focus when entering the viewport.
 */
export function BlurText({
  text = '',
  className = '',
  wordClassName = '',
  delay = 0,
  stagger = 0.055,
  as = 'span',
  immediate = false,
}) {
  const prefersReduced = useReducedMotion();
  const words = String(text).split(' ').filter(Boolean);
  const Tag = as;

  if (prefersReduced) {
    return <Tag className={className}>{text}</Tag>;
  }

  return (
    <Tag className={`inline-flex flex-wrap justify-center gap-x-[0.28em] ${className}`}>
      {words.map((word, idx) => (
        <Motion.span
          key={`${word}-${idx}`}
          initial={{ opacity: 0, filter: 'blur(10px)', y: 14 }}
          animate={immediate ? { opacity: 1, filter: 'blur(0px)', y: 0 } : undefined}
          whileInView={immediate ? undefined : { opacity: 1, filter: 'blur(0px)', y: 0 }}
          viewport={immediate ? undefined : { once: true, amount: 0.35 }}
          transition={{
            duration: 0.55,
            delay: delay + idx * stagger,
            ease: [0.22, 1, 0.36, 1],
          }}
          className={`inline-block will-change-transform ${wordClassName}`}
        >
          {word}
        </Motion.span>
      ))}
    </Tag>
  );
}

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#@%&*';

/**
 * ReactBits-inspired DecryptedText: Cycles scrambled tactical glyphs into the final text
 * upon scroll-into-view or hover, respecting prefers-reduced-motion.
 */
export function DecryptedText({
  text = '',
  className = '',
  speedMs = 28,
  revealOnHover = true,
}) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(text);
  const hasPlayedRef = useRef(false);
  const containerRef = useRef(null);
  const timerRef = useRef(null);

  const runScramble = useCallback(() => {
    if (prefersReduced) {
      setDisplay(text);
      return;
    }
    if (timerRef.current) window.clearInterval(timerRef.current);

    let iteration = 0;
    const total = text.length;
    timerRef.current = window.setInterval(() => {
      const next = text
        .split('')
        .map((char, idx) => {
          if (char === ' ' || char === '•' || char === '–' || char === '-') return char;
          if (idx < iteration) return text[idx];
          return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        })
        .join('');

      setDisplay(next);
      iteration += 0.65;
      if (iteration >= total) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
        setDisplay(text);
      }
    }, speedMs);
  }, [prefersReduced, speedMs, text]);

  useEffect(() => {
    if (prefersReduced) return undefined;
    const node = containerRef.current;
    if (!node) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasPlayedRef.current) {
          hasPlayedRef.current = true;
          runScramble();
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(node);

    return () => {
      observer.disconnect();
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [prefersReduced, runScramble]);

  return (
    <span
      ref={containerRef}
      onMouseEnter={revealOnHover ? runScramble : undefined}
      className={className}
    >
      {prefersReduced ? text : display}
    </span>
  );
}

/**
 * ReactBits-inspired ShinyText: Sweeps a subtle metallic light shimmer across text.
 */
export function ShinyText({ children, className = '', shimmerColor = 'rgba(255,255,255,0.85)' }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <span className={className}>{children}</span>;
  }

  return (
    <span className={`relative inline-block overflow-hidden ${className}`}>
      <span>{children}</span>
      <Motion.span
        aria-hidden="true"
        initial={{ x: '-120%' }}
        animate={{ x: '220%' }}
        transition={{
          duration: 3.4,
          repeat: Infinity,
          repeatDelay: 2.2,
          ease: [0.22, 1, 0.36, 1],
        }}
        style={{
          background: `linear-gradient(105deg, transparent 25%, ${shimmerColor} 50%, transparent 75%)`,
        }}
        className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 mix-blend-overlay opacity-70"
      />
    </span>
  );
}

/**
 * ReactBits-inspired CircularTextRing: Renders circular typography along an SVG ring
 * that rotates continuously and gains orbital velocity directly from page scroll.
 */
export function CircularTextRing({
  text = 'CROSSROADS 2K27 • HIET GHAZIABAD • INNOVATION & CULTURE • ',
  sizeClass = 'w-56 h-56',
  textColor = 'currentColor',
  ringColor = 'currentColor',
  baseSpeed = 8,
  direction = 1,
  className = '',
}) {
  const prefersReduced = useReducedMotion();
  const rotation = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { damping: 45, stiffness: 320 });
  const velocityBoost = useTransform(smoothVelocity, [-2000, 0, 2000], [-3.2, 0, 3.2]);
  const reactId = useId();
  const pathId = `cr-circle-${reactId.replace(/:/g, '')}`;

  useAnimationFrame((_t, delta) => {
    if (prefersReduced) return;
    const clampedDelta = Math.min(delta, 48) / 1000;
    const boost = velocityBoost.get();
    const step = direction * (baseSpeed + Math.abs(boost) * 14) * clampedDelta;
    rotation.set((rotation.get() + step) % 360);
  });

  return (
    <Motion.div
      aria-hidden="true"
      style={prefersReduced ? undefined : { rotate: rotation }}
      className={`pointer-events-none select-none ${sizeClass} ${className}`}
    >
      <svg viewBox="0 0 240 240" className="w-full h-full overflow-visible">
        <defs>
          <path
            id={pathId}
            d="M 120, 120 m -92, 0 a 92,92 0 1,1 184,0 a 92,92 0 1,1 -184,0"
          />
        </defs>
        <circle
          cx="120"
          cy="120"
          r="108"
          fill="none"
          stroke={ringColor}
          strokeOpacity="0.22"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <circle
          cx="120"
          cy="120"
          r="76"
          fill="none"
          stroke={ringColor}
          strokeOpacity="0.16"
          strokeWidth="1"
        />
        <text
          fill={textColor}
          fontSize="11.2"
          fontWeight="700"
          letterSpacing="3.4"
          className="uppercase font-mono"
        >
          <textPath href={`#${pathId}`} startOffset="0%">
            {text}
          </textPath>
        </text>
      </svg>
    </Motion.div>
  );
}

/**
 * ReactBits-inspired ScrollVelocityMarquee: Seamless dual-direction kinetic marquee
 * whose speed dynamically accelerates and reverses with vertical scroll velocity.
 */
export function ScrollVelocityMarquee({
  items = [],
  baseVelocity = -18,
  className = '',
  itemClassName = '',
}) {
  const prefersReduced = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { damping: 50, stiffness: 360 });
  const velocityFactor = useTransform(smoothVelocity, [0, 1000], [0, 2.8], { clamp: false });
  const directionFactor = useRef(1);

  useAnimationFrame((_t, delta) => {
    if (prefersReduced) return;
    const clampedDelta = Math.min(delta, 48) / 1000;
    const vf = velocityFactor.get();
    if (vf < 0) directionFactor.current = -1;
    else if (vf > 0) directionFactor.current = 1;

    let moveBy = directionFactor.current * baseVelocity * clampedDelta;
    moveBy += directionFactor.current * moveBy * Math.min(Math.abs(vf), 3.5);

    let next = baseX.get() + moveBy;
    if (next <= -50) next += 50;
    if (next > 0) next -= 50;
    baseX.set(next);
  });

  const xPercent = useTransform(baseX, (v) => `${v}%`);
  const doubled = [...items, ...items];

  return (
    <div className={`relative w-full overflow-hidden select-none ${className}`}>
      <Motion.div
        style={prefersReduced ? undefined : { x: xPercent }}
        className="flex w-max items-center gap-3 will-change-transform"
      >
        {doubled.map((item, idx) => (
          <span
            key={`${item}-${idx}`}
            className={`inline-flex items-center gap-2.5 whitespace-nowrap ${itemClassName}`}
          >
            <span>{item}</span>
            <span className="w-1.5 h-1.5 rotate-45 bg-[#c88c32]/75 shrink-0" aria-hidden="true" />
          </span>
        ))}
      </Motion.div>
    </div>
  );
}
