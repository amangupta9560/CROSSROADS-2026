import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  ArrowUpRight,
  ChevronDown,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  AnimatePresence,
  motion as Motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import '../Components/home/lostCivilization.css';
import { ShinyText } from '../Components/home/ReactBitsMotion.jsx';

const navItems = [
  { name: 'Home', path: '/' },
  { name: 'About', path: '/about' },
  { name: 'Events', path: '/events' },
  { name: 'Schedule', path: '/schedule' },
  { name: 'Contact', path: '/contact' },
];

const loginItems = [
  {
    name: 'Student Login',
    subtitle: 'Team Leader & RSVP Portal',
    path: '/student/login',
    prefix: '/student',
    icon: GraduationCap,
  },
  {
    name: 'Coordinator Login',
    subtitle: 'Event Desk & Attendance',
    path: '/coordinator/login',
    prefix: '/coordinator',
    icon: UserCheck,
  },
  {
    name: 'Admin Login',
    subtitle: 'Fest Control Console',
    path: '/admin/login',
    prefix: '/admin',
    icon: ShieldCheck,
  },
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
          className="relative px-2.5 xl:px-3.5 py-2 rounded-lg transition-colors duration-300 whitespace-nowrap"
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
            className={`relative z-10 lc-font-heading text-[11px] xl:text-[13px] font-bold uppercase tracking-[0.05em] xl:tracking-[0.08em] whitespace-nowrap transition-colors duration-300 ${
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
    aria-label="CROSSROADS 2k27 HIET Ghaziabad Home"
    className="group shrink-0 inline-flex items-center gap-1.5 sm:gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c88c32] rounded-lg px-1.5 sm:px-2 py-1 transition-all"
  >
    <span className="lc-font-display text-base sm:text-xl xl:text-2xl font-black tracking-tight leading-none whitespace-nowrap flex items-center gap-1 sm:gap-1.5">
      <span className="text-[#223668] group-hover:text-[#16254b] transition-colors">
        CROSSROADS
      </span>
      <ShinyText
        className="text-[#c88c32]"
        shimmerColor="rgba(255, 240, 200, 0.9)"
      >
        2K27
      </ShinyText>
    </span>
  </NavLink>
);

export default function Navbar() {
  const [openPath, setOpenPath] = useState(null);
  const [loginMenuPath, setLoginMenuPath] = useState(null);
  const [mobileLoginExpanded, setMobileLoginExpanded] = useState(false);
  const loginDropdownRef = useRef(null);
  const location = useLocation();
  const prefersReduced = useReducedMotion();

  const open = openPath === location.pathname;
  const setOpen = (val) => {
    const next = typeof val === 'function' ? val(open) : val;
    setOpenPath(next ? location.pathname : null);
    if (!next) {
      setMobileLoginExpanded(false);
    }
  };

  const loginMenuOpen = loginMenuPath === location.pathname;
  const setLoginMenuOpen = (val) => {
    const next = typeof val === 'function' ? val(loginMenuOpen) : val;
    setLoginMenuPath(next ? location.pathname : null);
  };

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

  useEffect(() => {
    if (!loginMenuOpen) return undefined;
    const onPointerDown = (e) => {
      if (loginDropdownRef.current && !loginDropdownRef.current.contains(e.target)) {
        setLoginMenuPath(null);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLoginMenuPath(null);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [loginMenuOpen]);

  const isRegistrationPage =
    location.pathname === '/register' || location.pathname === '/event-registration';

  const isLoginActive = loginItems.some((entry) =>
    location.pathname.startsWith(entry.prefix)
  );

  const isNavItemActive = (itemPath) => {
    if (itemPath === '/') return location.pathname === '/';
    return location.pathname === itemPath || location.pathname.startsWith(`${itemPath}/`);
  };

  return (
    <div className="contents">
      <Motion.header
        initial={prefersReduced ? false : { y: -28, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-auto w-full px-3 sm:px-6 lg:px-8 pt-2.5"
      >
        <div
          className="relative max-w-7xl mx-auto rounded-xl backdrop-blur-xl border bg-white/95 border-[#223668]/15 shadow-[0_8px_26px_rgba(13,13,13,0.08)] overflow-visible"
        >
          {/* Top Sunstone Navy & Ochre Accent Hairline */}
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-[2px] rounded-t-xl bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#223668] pointer-events-none"
          />

          <div className="relative flex items-center justify-between gap-2 px-3 sm:px-5 xl:px-8 h-14 sm:h-[68px]">
            <BrandEmblem />

            {/* Desktop Navigation Links & Annual Fest Register CTA (>= 1024px) */}
            <div className="hidden lg:flex items-center gap-2 xl:gap-4 min-w-0">
              <ul className="flex items-center gap-0.5 xl:gap-1 bg-[#f5f6fa] border border-[#0d0d0d]/10 rounded-xl p-1 min-w-0">
                {navItems.map((item) => (
                  <AnimatedNavLink
                    key={item.name}
                    item={item}
                    isActive={isNavItemActive(item.path)}
                    reducedMotion={!!prefersReduced}
                  />
                ))}

                {/* Login Dropdown (after Contact) */}
                <li
                  ref={loginDropdownRef}
                  className="relative"
                  onMouseEnter={() => setLoginMenuOpen(true)}
                  onMouseLeave={() => setLoginMenuOpen(false)}
                >
                  <button
                    type="button"
                    onClick={() => setLoginMenuOpen((prev) => !prev)}
                    aria-haspopup="menu"
                    aria-expanded={loginMenuOpen}
                    className="relative block group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c88c32]/80 rounded-lg cursor-pointer"
                  >
                    <div className="relative px-2.5 xl:px-3.5 py-2 rounded-lg transition-colors duration-300 whitespace-nowrap flex items-center gap-1.5">
                      {isLoginActive && (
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
                        className={`relative z-10 lc-font-heading text-[11px] xl:text-[13px] font-bold uppercase tracking-[0.05em] xl:tracking-[0.08em] whitespace-nowrap transition-colors duration-300 ${
                          isLoginActive || loginMenuOpen
                            ? 'text-[#223668]'
                            : 'text-[#223668]/85 group-hover:text-[#c88c32]'
                        }`}
                      >
                        Login
                      </span>
                      <ChevronDown
                        size={14}
                        className={`relative z-10 transition-transform duration-200 ${
                          loginMenuOpen
                            ? 'rotate-180 text-[#c88c32]'
                            : isLoginActive
                              ? 'text-[#223668]'
                              : 'text-[#223668]/75 group-hover:text-[#c88c32]'
                        }`}
                      />
                      {isLoginActive && (
                        <Motion.span
                          layoutId="navActiveBeam"
                          transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                          className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-2/3 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#c88c32] to-transparent"
                        />
                      )}
                    </div>
                  </button>

                  <AnimatePresence>
                    {loginMenuOpen && (
                      <Motion.div
                        initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.97 }}
                        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute right-0 top-full pt-2.5 w-64 z-[130]"
                      >
                        <div
                          role="menu"
                          aria-label="Portal Login Options"
                          className="rounded-xl bg-white border border-[#223668]/15 shadow-[0_18px_42px_rgba(21,31,56,0.16)] p-1.5 overflow-hidden"
                        >
                          <div className="h-[2px] -mx-1.5 -mt-1.5 mb-1.5 bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#223668]" />
                          {loginItems.map((entry) => {
                            const Icon = entry.icon;
                            const entryActive = location.pathname.startsWith(entry.prefix);
                            return (
                              <NavLink
                                key={entry.path}
                                to={entry.path}
                                role="menuitem"
                                onClick={() => setLoginMenuOpen(false)}
                                className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg transition-colors duration-200 ${
                                  entryActive
                                    ? 'bg-[#223668] text-white'
                                    : 'text-[#223668] hover:bg-[#f5f6fa]'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                      entryActive
                                        ? 'bg-white/15 text-[#dec8a0]'
                                        : 'bg-[#223668]/[0.07] text-[#c88c32]'
                                    }`}
                                  >
                                    <Icon size={16} />
                                  </span>
                                  <div className="min-w-0">
                                    <div className="lc-font-heading text-xs font-bold uppercase tracking-[0.06em] truncate">
                                      {entry.name}
                                    </div>
                                    <div
                                      className={`text-[10.5px] truncate ${
                                        entryActive ? 'text-white/75' : 'text-[#64748b]'
                                      }`}
                                    >
                                      {entry.subtitle}
                                    </div>
                                  </div>
                                </div>
                                <ArrowUpRight
                                  size={14}
                                  className={entryActive ? 'text-[#dec8a0]' : 'text-[#c88c32]'}
                                />
                              </NavLink>
                            );
                          })}
                        </div>
                      </Motion.div>
                    )}
                  </AnimatePresence>
                </li>
              </ul>

              <NavLink
                to="/register"
                className={`lc-gold-btn lc-font-heading shrink-0 group relative inline-flex items-center gap-2 xl:gap-2.5 pl-3 xl:pl-4 pr-1.5 py-1.5 rounded font-bold text-[11px] xl:text-xs uppercase tracking-[0.1em] xl:tracking-[0.12em] whitespace-nowrap transition-all duration-300 ${
                  isRegistrationPage
                    ? 'ring-2 ring-[#c88c32] shadow-[0_8px_22px_rgba(34,54,104,0.3)]'
                    : 'shadow-[0_6px_18px_rgba(34,54,104,0.2)]'
                }`}
              >
                <Sparkles size={13} className="shrink-0 text-[#dec8a0]" />
                <span>Register</span>
                <span className="w-6 h-6 xl:w-7 xl:h-7 rounded bg-white/15 flex items-center justify-center group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105 transition-transform duration-300">
                  <ArrowUpRight size={14} />
                </span>
              </NavLink>
            </div>

            {/* Mobile & Tablet Controls (< 1024px) */}
            <div className="lg:hidden flex items-center gap-2 shrink-0">
              <NavLink
                to="/register"
                className="hidden sm:inline-flex lc-gold-btn lc-font-heading items-center gap-1.5 px-3 py-2 rounded-lg font-bold text-[11px] uppercase tracking-[0.1em] whitespace-nowrap"
              >
                <Sparkles size={12} className="text-[#dec8a0]" />
                <span>Register</span>
              </NavLink>
              <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={open}
                className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[#f5f6fa] hover:bg-[#eef1f8] border border-[#223668]/20 hover:border-[#223668] flex flex-col items-center justify-center gap-1.5 transition-colors duration-300 cursor-pointer"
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
        </div>
      </Motion.header>

      {/* Mobile & Tablet Sunstone Slide Drawer */}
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
              className="pointer-events-auto fixed top-0 right-0 z-[999] h-[100dvh] max-h-[100dvh] w-[86vw] max-w-[360px] bg-white p-5 sm:p-6 flex flex-col justify-between gap-6 border-l border-[#223668]/15 shadow-[-20px_0_60px_rgba(21,31,56,0.2)] overflow-y-auto overscroll-contain"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#0077be]"
              />

              <div className="relative z-10">
                <div className="flex justify-between items-center mb-5 pb-4 border-b border-[#0d0d0d]/10">
                  <div>
                    <h2 className="lc-font-display text-base font-black tracking-tight leading-none">
                      <span className="text-[#223668]">CROSSROADS</span>{' '}
                      <span className="text-[#c88c32]">2K27</span>
                    </h2>
                    <span className="text-[10px] font-mono font-semibold text-[#6e6e6e] tracking-wider block mt-1">
                      HIET GHAZIABAD
                    </span>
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

                <nav className="space-y-1.5">
                  {navItems.map((item, idx) => (
                    <Motion.div
                      key={item.name}
                      initial={prefersReduced ? false : { opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        delay: 0.04 + idx * 0.04,
                        duration: 0.35,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <NavLink
                        to={item.path}
                        onClick={() => setOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center justify-between px-4 py-3 rounded-lg lc-font-heading text-xs uppercase tracking-[0.12em] font-bold transition-all duration-300 ${
                            isActive
                              ? 'bg-[#223668] text-white border border-[#223668] shadow-sm'
                              : 'text-[#223668] hover:text-[#223668] hover:bg-[#f5f6fa] border border-transparent'
                          }`
                        }
                      >
                        <span>{item.name}</span>
                        <ArrowUpRight size={15} className="text-[#c88c32]" />
                      </NavLink>
                    </Motion.div>
                  ))}

                  {/* Mobile / Tablet Login Dropdown Accordion */}
                  <Motion.div
                    initial={prefersReduced ? false : { opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      delay: 0.04 + navItems.length * 0.04,
                      duration: 0.35,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="pt-1"
                  >
                    <button
                      type="button"
                      onClick={() => setMobileLoginExpanded((prev) => !prev)}
                      aria-expanded={mobileLoginExpanded || isLoginActive}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-lg lc-font-heading text-xs uppercase tracking-[0.12em] font-bold transition-all duration-300 cursor-pointer ${
                        isLoginActive
                          ? 'bg-[#223668] text-white border border-[#223668] shadow-sm'
                          : 'bg-[#f5f6fa] text-[#223668] border border-[#223668]/15 hover:border-[#223668]/35'
                      }`}
                    >
                      <span>Login</span>
                      <ChevronDown
                        size={16}
                        className={`transition-transform duration-200 ${
                          mobileLoginExpanded ? 'rotate-180' : ''
                        } ${isLoginActive ? 'text-[#dec8a0]' : 'text-[#c88c32]'}`}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {(mobileLoginExpanded || isLoginActive) && (
                        <Motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="mt-1.5 ml-2 pl-2.5 border-l-2 border-[#c88c32]/40 space-y-1">
                            {loginItems.map((entry) => {
                              const Icon = entry.icon;
                              return (
                                <NavLink
                                  key={entry.path}
                                  to={entry.path}
                                  onClick={() => setOpen(false)}
                                  className={({ isActive }) =>
                                    `flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors duration-200 ${
                                      isActive
                                        ? 'bg-[#223668]/10 text-[#223668] font-bold'
                                        : 'text-[#334155] hover:bg-[#f5f6fa] hover:text-[#223668]'
                                    }`
                                  }
                                >
                                  <span className="flex items-center gap-2.5">
                                    <Icon size={15} className="text-[#c88c32] shrink-0" />
                                    <span className="lc-font-heading text-[11px] font-bold uppercase tracking-[0.08em]">
                                      {entry.name}
                                    </span>
                                  </span>
                                  <ArrowUpRight size={14} className="text-[#c88c32] shrink-0" />
                                </NavLink>
                              );
                            })}
                          </div>
                        </Motion.div>
                      )}
                    </AnimatePresence>
                  </Motion.div>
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
                  <p>Reg: Dec 15, 2026 – Jan 20, 2027</p>
                </div>
              </div>
            </Motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
