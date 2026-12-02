import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, Compass, Sparkles, Volume2, VolumeX } from 'lucide-react';
import {
  AnimatePresence,
  motion as Motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'framer-motion';
import '../Components/home/lostCivilization.css';
import { useHorrorSound } from '../context/soundStore.js';

const navItems = [
  { name: 'Home', path: '/' },
  { name: 'About', path: '/about' },
  { name: 'Events', path: '/events' },
  { name: 'Schedule', path: '/schedule' },
  { name: 'Coordinator', path: '/coordinator/login' },
  { name: 'Contact', path: '/contact' },
];

const useMagnetic = (disabled) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springConfig = { damping: 18, stiffness: 220 };
  const xSpring = useSpring(x, springConfig);
  const ySpring = useSpring(y, springConfig);

  const handleMouse = (e) => {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    x.set((e.clientX - centerX) * 0.22);
    y.set((e.clientY - centerY) * 0.22);
  };

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return { xSpring, ySpring, handleMouse, reset };
};

const AnimatedNavLink = ({ item, isActive, reducedMotion }) => {
  const { xSpring, ySpring, handleMouse, reset } = useMagnetic(reducedMotion);

  return (
    <li className="relative">
      <NavLink
        to={item.path}
        className="relative block group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c88c32]/80 rounded-lg"
      >
        <Motion.div
          style={reducedMotion ? undefined : { x: xSpring, y: ySpring }}
          onMouseMove={handleMouse}
          onMouseLeave={reset}
          className="relative px-3.5 py-2 lg:px-4 rounded-lg transition-colors duration-300"
        >
          {isActive && (
            <Motion.div
              layoutId="navActivePill"
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="absolute inset-0 rounded-lg bg-[#223668]/[0.08] border border-[#223668]/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]"
            />
          )}

          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at center, rgba(200, 140, 50, 0.12), transparent 72%)',
            }}
          />

          <span
            className={`relative z-10 lc-font-heading text-xs lg:text-[13px] font-bold uppercase tracking-[0.08em] transition-colors duration-300 ${
              isActive
                ? 'text-[#223668]'
                : 'text-[#223668]/85 group-hover:text-[#c88c32]'
            }`}
          >
            {item.name}
          </span>

          {isActive && (
            <Motion.span
              layoutId="navActiveBeam"
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-2/3 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#c88c32] to-transparent"
            />
          )}
        </Motion.div>
      </NavLink>
    </li>
  );
};

const BrandEmblem = () => (
  <NavLink
    to="/"
    className="flex items-center gap-2.5 sm:gap-3 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c88c32] rounded-lg pr-1"
  >
    <div className="relative w-10 h-10 rounded-lg p-[1.5px] bg-gradient-to-br from-[#223668] via-[#2c4688] to-[#c88c32] shadow-[0_4px_14px_rgba(34,54,104,0.22)] group-hover:shadow-[0_6px_20px_rgba(200,140,50,0.32)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105">
      <div className="w-full h-full bg-[#223668] rounded-[7px] flex items-center justify-center relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(222,200,160,0.28),transparent_65%)]"
        />
        <span
          aria-hidden="true"
          className="absolute inset-1.5 border border-[#dec8a0]/40 rotate-45 group-hover:rotate-90 transition-transform duration-500"
        />
        <span className="relative lc-font-display font-black text-xs sm:text-sm tracking-tight text-[#dec8a0]">
          CR
        </span>
      </div>
    </div>

    <div className="flex flex-col">
      <div className="flex items-center gap-2">
        <span className="lc-font-display text-base sm:text-lg md:text-xl font-black tracking-tight text-[#223668] group-hover:text-[#c88c32] transition-colors duration-300">
          CROSSROADS
        </span>
        <span className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#f5f6fa] border border-[#223668]/15 text-[10px] font-mono font-semibold text-[#223668] tracking-wider">
          <Compass size={10} className="text-[#c88c32]" />
          <span>FEB 05–06</span>
        </span>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <span className="text-[10px] sm:text-xs font-mono font-bold text-[#c88c32]">
          2k27
        </span>
        <span className="relative flex h-1.5 w-1.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
        </span>
        <span className="text-[10px] font-mono text-[#6e6e6e] font-semibold uppercase tracking-wider hidden sm:inline-block">
          HIET Annual Fest · Sunstone
        </span>
      </div>
    </div>
  </NavLink>
);

export default function Navbar() {
  const [openPath, setOpenPath] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const prefersReduced = useReducedMotion();
  const { enabled: soundEnabled, unlocked: soundUnlocked, toggleSound } = useHorrorSound();

  const { scrollYProgress } = useScroll();
  const scrollScaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    restDelta: 0.001,
  });

  const open = openPath === location.pathname;
  const setOpen = (val) => {
    const next = typeof val === 'function' ? val(open) : val;
    setOpenPath(next ? location.pathname : null);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpenPath(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow || '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const isRegistrationPage =
    location.pathname === '/register' || location.pathname === '/event-registration';

  const isNavItemActive = (itemPath) => {
    if (itemPath === '/') return location.pathname === '/';
    if (itemPath === '/coordinator/login') {
      return location.pathname.startsWith('/coordinator');
    }
    return location.pathname === itemPath || location.pathname.startsWith(`${itemPath}/`);
  };

  return (
    <>
      <Motion.header
        initial={prefersReduced ? false : { y: -28, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-auto w-full px-3 sm:px-6 lg:px-8 pt-2.5"
      >
        <div
          className={`relative max-w-7xl mx-auto rounded-xl backdrop-blur-xl border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] overflow-hidden ${
            scrolled
              ? 'bg-white/98 border-[#223668]/18 shadow-[0_14px_38px_rgba(13,13,13,0.1)]'
              : 'bg-white/95 border-[#223668]/12 shadow-[0_8px_26px_rgba(13,13,13,0.06)]'
          }`}
        >
          {/* Top Sunstone Navy & Ochre Accent Hairline */}
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#223668] pointer-events-none"
          />

          <div className="relative flex items-center justify-between px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px]">
            <BrandEmblem />

            {/* Desktop Navigation Links & Annual Fest Register CTA */}
            <div className="hidden md:flex items-center gap-3 lg:gap-4">
              <ul className="flex items-center gap-1 lg:gap-1.5 bg-[#f5f6fa] border border-[#0d0d0d]/10 rounded-xl p-1">
                {navItems.map((item) => (
                  <AnimatedNavLink
                    key={item.name}
                    item={item}
                    isActive={isNavItemActive(item.path)}
                    reducedMotion={!!prefersReduced}
                  />
                ))}
              </ul>

              <button
                type="button"
                onClick={toggleSound}
                aria-label={soundEnabled ? 'Mute fest audio' : 'Enable fest audio'}
                title={
                  !soundEnabled
                    ? 'Enable Fest Audio'
                    : soundUnlocked
                    ? 'Mute Fest Audio'
                    : 'Play Fest Audio'
                }
                className={`relative w-10 h-10 rounded-full border flex items-center justify-center transition-all duration-300 cursor-pointer ${
                  soundEnabled && soundUnlocked
                    ? 'bg-[#223668] border-[#223668] text-[#dec8a0] shadow-[0_4px_14px_rgba(34,54,104,0.28)]'
                    : 'bg-[#f5f6fa] border-[#0d0d0d]/15 text-[#22366a] hover:text-[#c88c32] hover:border-[#c88c32]/50'
                }`}
              >
                {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                {soundEnabled && (
                  <span
                    aria-hidden="true"
                    className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full ${
                      soundUnlocked ? 'bg-emerald-500 animate-pulse' : 'bg-[#c88c32] animate-ping'
                    }`}
                  />
                )}
              </button>

              <NavLink
                to="/register"
                className={`lc-gold-btn lc-font-heading group relative inline-flex items-center gap-2.5 pl-4 pr-1.5 py-1.5 rounded font-bold text-xs uppercase tracking-[0.12em] transition-all duration-300 ${
                  isRegistrationPage
                    ? 'ring-2 ring-[#c88c32] shadow-[0_8px_22px_rgba(34,54,104,0.3)]'
                    : 'shadow-[0_6px_18px_rgba(34,54,104,0.2)]'
                }`}
              >
                <Sparkles size={13} className="shrink-0 text-[#dec8a0]" />
                <span>Register</span>
                <span className="w-7 h-7 rounded bg-white/15 flex items-center justify-center group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105 transition-transform duration-300">
                  <ArrowUpRight size={14} />
                </span>
              </NavLink>
            </div>

            {/* Mobile Sound + Hamburger Controls */}
            <div className="md:hidden flex items-center gap-2">
              <button
                type="button"
                onClick={toggleSound}
                aria-label={soundEnabled ? 'Mute fest audio' : 'Enable fest audio'}
                className={`relative w-10 h-10 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                  soundEnabled && soundUnlocked
                    ? 'bg-[#223668] border-[#223668] text-[#dec8a0]'
                    : 'bg-[#f5f6fa] border-[#0d0d0d]/15 text-[#22366a]'
                }`}
              >
                {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>

              <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={open}
                className="relative w-11 h-11 rounded-lg bg-[#f5f6fa] hover:bg-[#eef1f8] border border-[#223668]/20 hover:border-[#223668] flex flex-col items-center justify-center gap-1.5 transition-colors duration-300 cursor-pointer"
              >
                <span
                  className={`block w-5 h-0.5 bg-[#223668] rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    open ? 'rotate-45 translate-y-[4px]' : ''
                  }`}
                />
                <span
                  className={`block w-5 h-0.5 bg-[#223668] rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    open ? '-rotate-45 -translate-y-[4px]' : ''
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Bottom Scroll Progress Sunstone Accent */}
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#223668]/10 pointer-events-none"
          >
            <Motion.div
              className="h-full origin-left bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#0077be]"
              style={{ scaleX: prefersReduced ? 1 : scrollScaleX }}
            />
          </div>
        </div>
      </Motion.header>

      {/* Mobile Sunstone Slide Drawer */}
      <AnimatePresence>
        {open && (
          <>
            <Motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setOpen(false)}
              className="pointer-events-auto fixed inset-0 z-[998] bg-[#151f38]/65 backdrop-blur-sm"
            />

            <Motion.aside
              aria-label="Mobile Navigation Drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 280 }}
              className="pointer-events-auto fixed top-0 right-0 z-[999] min-h-[100dvh] w-[82vw] max-w-sm bg-white p-6 flex flex-col justify-between border-l border-[#223668]/15 shadow-[-20px_0_60px_rgba(21,31,56,0.2)] overflow-hidden"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#0077be]"
              />

              <div className="relative z-10">
                <div className="flex justify-between items-center mb-6 pb-4 border-b border-[#0d0d0d]/10">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-[#223668] flex items-center justify-center lc-font-display font-black text-[#dec8a0] text-xs shadow-md">
                      CR
                    </div>
                    <div>
                      <h2 className="lc-font-display text-sm font-black text-[#223668] leading-none">
                        CROSSROADS 2k27
                      </h2>
                      <span className="text-[10px] font-mono font-semibold text-[#c88c32] tracking-wider">
                        HIET × SUNSTONE
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close menu"
                    className="w-10 h-10 rounded-lg bg-[#f5f6fa] border border-[#0d0d0d]/15 text-[#223668] flex items-center justify-center cursor-pointer hover:bg-[#eef1f8] hover:border-[#223668] transition-colors"
                  >
                    <span className="relative w-4 h-4 flex items-center justify-center">
                      <span className="absolute w-4 h-0.5 bg-[#223668] rotate-45 rounded-full" />
                      <span className="absolute w-4 h-0.5 bg-[#223668] -rotate-45 rounded-full" />
                    </span>
                  </button>
                </div>

                <nav className="space-y-2">
                  {navItems.map((item, idx) => (
                    <Motion.div
                      key={item.name}
                      initial={prefersReduced ? false : { opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        delay: 0.04 + idx * 0.05,
                        duration: 0.35,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <NavLink
                        to={item.path}
                        onClick={() => setOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center justify-between px-4 py-3.5 rounded-lg lc-font-heading text-xs uppercase tracking-[0.12em] font-bold transition-all duration-300 ${
                            isActive
                              ? 'bg-[#223668] text-white border border-[#223668] shadow-sm'
                              : 'text-[#22366a] hover:text-[#223668] hover:bg-[#f5f6fa] border border-transparent'
                          }`
                        }
                      >
                        <span>{item.name}</span>
                        <ArrowUpRight size={15} className="text-[#c88c32]" />
                      </NavLink>
                    </Motion.div>
                  ))}
                </nav>
              </div>

              <div className="relative z-10 pt-6 border-t border-[#0d0d0d]/10 space-y-3">
                <NavLink
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="lc-gold-btn lc-font-heading flex items-center justify-center gap-2 w-full py-3.5 px-6 rounded font-bold text-xs uppercase tracking-[0.14em] shadow-md"
                >
                  <Sparkles size={15} className="text-[#dec8a0]" />
                  <span>Register Now</span>
                </NavLink>
                <div className="text-center font-mono text-[11px] text-[#6e6e6e] space-y-0.5">
                  <p className="text-[#223668] font-bold">
                    Event: 05 &amp; 06 Feb 2027
                  </p>
                  <p>Reg: Jan 10 – Jan 31, 2027</p>
                </div>
              </div>
            </Motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
