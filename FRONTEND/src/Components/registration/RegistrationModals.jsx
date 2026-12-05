import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AnimatePresence,
  motion as Motion,
  useReducedMotion,
} from 'framer-motion';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  KeyRound,
  LogIn,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { CornerFiligree, TempleDivider } from '../home/OrnamentDivider.jsx';
import WhatsAppIcon from '../common/WhatsAppIcon.jsx';

export const WHATSAPP_COMMUNITY_URL =
  'https://chat.whatsapp.com/DaK4uonBMwd4k7s8Pv7RNu';

/**
 * Animated Temple Explorer SVG mascot that leaps out from the registration button
 * cradling the expedition scroll when a team registration succeeds.
 */
function ExplorerMascotSVG({ reducedMotion }) {
  return (
    <div className="relative flex flex-col items-center select-none pointer-events-none">
      {/* Golden aura ring */}
      <Motion.div
        aria-hidden="true"
        animate={
          reducedMotion
            ? undefined
            : { scale: [0.95, 1.12, 0.95], opacity: [0.45, 0.85, 0.45] }
        }
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -inset-3 rounded-full bg-radial from-[#dec8a0]/45 via-[#c88c32]/15 to-transparent blur-md"
      />

      <svg
        viewBox="0 0 140 150"
        className="relative w-24 h-24 sm:w-28 sm:h-28 drop-shadow-[0_14px_24px_rgba(0,0,0,0.75)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="expHatGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#223668" />
            <stop offset="100%" stopColor="#151f38" />
          </linearGradient>
          <linearGradient id="expGoldGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f2e8d9" />
            <stop offset="50%" stopColor="#dec8a0" />
            <stop offset="100%" stopColor="#c88c32" />
          </linearGradient>
          <linearGradient id="expCapeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c88c32" />
            <stop offset="100%" stopColor="#94621a" />
          </linearGradient>
        </defs>

        {/* Billowing Temple Amber Cape */}
        <Motion.path
          d="M42 74 Q22 104 34 134 L106 134 Q118 104 98 74 Z"
          fill="url(#expCapeGrad)"
          animate={
            reducedMotion
              ? undefined
              : {
                  d: [
                    'M42 74 Q22 104 34 134 L106 134 Q118 104 98 74 Z',
                    'M42 74 Q16 106 28 136 L112 136 Q124 106 98 74 Z',
                    'M42 74 Q22 104 34 134 L106 134 Q118 104 98 74 Z',
                  ],
                }
          }
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Astrolabe Base Ring */}
        <ellipse
          cx="70"
          cy="138"
          rx="36"
          ry="7"
          fill="#223668"
          stroke="url(#expGoldGrad)"
          strokeWidth="2.5"
        />

        {/* Tunic & Gold Buckle */}
        <path
          d="M46 72 L94 72 L100 118 L40 118 Z"
          fill="#176b9b"
          stroke="#c88c32"
          strokeWidth="1.5"
        />
        <rect x="42" y="96" width="56" height="8" rx="3" fill="url(#expGoldGrad)" />
        <circle cx="70" cy="85" r="7" fill="url(#expGoldGrad)" />

        {/* Left Raised Hand Holding Glowing Ancient Scroll */}
        <Motion.g
          animate={reducedMotion ? undefined : { rotate: [-6, 6, -6] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          style={{ originX: '44px', originY: '76px' }}
        >
          <line
            x1="44"
            y1="78"
            x2="24"
            y2="54"
            stroke="#7C5633"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <rect
            x="10"
            y="38"
            width="24"
            height="14"
            rx="4"
            fill="#E8DFC8"
            stroke="url(#expGoldGrad)"
            strokeWidth="2.5"
          />
          <circle cx="22" cy="45" r="3" fill="#B86B35" />
        </Motion.g>

        {/* Right Raised Hand Holding Torch */}
        <Motion.g
          animate={reducedMotion ? undefined : { rotate: [5, -7, 5] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          style={{ originX: '96px', originY: '76px' }}
        >
          <line
            x1="96"
            y1="78"
            x2="116"
            y2="52"
            stroke="#7C5633"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <line
            x1="116"
            y1="54"
            x2="122"
            y2="34"
            stroke="#4A2C17"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <polygon points="122,16 116,32 128,32" fill="#FFB833" />
          <polygon points="122,20 119,30 125,30" fill="#FFF7CC" />
        </Motion.g>

        {/* Head + Glowing Visor + Fedora Hat */}
        <circle cx="70" cy="54" r="18" fill="#223668" stroke="#c88c32" strokeWidth="1.5" />
        <rect x="57" y="49" width="26" height="8" rx="4" fill="url(#expGoldGrad)" />
        <path d="M36 42 Q70 49 104 42 Q70 35 36 42 Z" fill="url(#expHatGrad)" stroke="#C69B43" strokeWidth="1.5" />
        <path d="M51 40 L56 22 Q70 18 84 22 L89 40 Z" fill="url(#expHatGrad)" />
        <rect x="52" y="34" width="36" height="5" rx="2" fill="url(#expGoldGrad)" />
      </svg>
    </div>
  );
}

export function RulesModal({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow || 'unset';
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const guidelines = [
    {
      num: '01',
      title: 'Eligibility & Identity',
      items: [
        'Open to all enrolled undergraduate and postgraduate students from recognized colleges and universities.',
        'Every participant must carry their official college photo ID card on event days.',
        'Cross-college teams are permitted for team events.',
      ],
    },
    {
      num: '02',
      title: 'Team Size & Coordination',
      items: [
        'Respect the team size requirements specified for each event (Solo, 1-4, or 5-8 squad).',
        'All team members must report together at the HIET campus verification desk.',
        'The designated Team Leader will receive all official email alerts and schedule updates.',
      ],
    },
    {
      num: '03',
      title: 'Awards & Recognition',
      items: [
        'Total fest prize pool exceeding ₹3 Lakh+ across competitive categories (up to ₹3 Lakh in cash prizes).',
        'Winners receive trophies, certificates of merit, cash prizes, and sponsor hampers.',
        'All attending registered participants receive official Certificates of Participation.',
      ],
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <Motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div
            onClick={onClose}
            className="absolute inset-0 bg-[#151f38]/75 backdrop-blur-md"
          />
          <Motion.div
            role="dialog"
            aria-modal="true"
            aria-label="CROSSROADS 2k27 Guidelines"
            initial={{ opacity: 0, scale: 0.92, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className="relative bg-white border border-[#223668]/15 rounded-2xl shadow-[0_28px_72px_rgba(21,31,56,0.3)] w-full max-w-3xl max-h-[90dvh] flex flex-col overflow-hidden my-auto z-10"
          >
            <CornerFiligree className="top-2.5 left-2.5 opacity-35" />
            <CornerFiligree className="bottom-2.5 right-2.5 rotate-180 opacity-35" />

            <div className="sticky top-0 bg-white/95 backdrop-blur-md border-b border-[#223668]/12 px-5 py-4 sm:px-8 sm:py-5 flex justify-between items-center z-10 shrink-0">
              <div className="flex items-center gap-3.5">
                <div className="p-2.5 bg-[#223668] rounded-lg text-[#dec8a0] shadow-xs">
                  <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <div className="text-left">
                  <h3 className="text-base sm:text-xl font-extrabold text-[#223668] tracking-tight">
                    CROSSROADS 2k27 Guidelines
                  </h3>
                  <span className="text-[11px] font-semibold text-[#176b9b] uppercase tracking-wider block mt-0.5">
                    ANNUAL FEST PROTOCOLS
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close guidelines modal"
                className="p-2 rounded-lg bg-[#f5f6fa] border border-[#223668]/15 text-[#223668]/70 hover:text-[#223668] hover:border-[#223668]/40 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="px-5 py-6 sm:px-8 sm:py-8 flex-1 overflow-y-auto space-y-6 text-left">
              {guidelines.map((section) => (
                <div key={section.num} className="relative pl-5">
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-[#223668] to-[#c88c32] rounded-full" />
                  <h4 className="text-[#223668] font-bold mb-2.5 flex items-center gap-2.5 uppercase text-xs sm:text-sm tracking-wide">
                    <span className="bg-[#a6e3d8]/40 border border-[#006064]/20 px-2 py-0.5 rounded text-[#006064] font-mono text-[11px] font-bold">
                      {section.num}
                    </span>
                    <span>{section.title}</span>
                  </h4>
                  <ul className="space-y-2 text-[#3b465e] text-xs sm:text-sm">
                    {section.items.map((item, i) => (
                      <li key={i} className="flex gap-2.5 items-start">
                        <span className="w-1.5 h-1.5 rotate-45 bg-[#c88c32] mt-1.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Motion.div>
        </Motion.div>
      )}
    </AnimatePresence>
  );
}

const SPARK_OFFSETS = [
  { x: -120, y: -90 },
  { x: -65, y: -135 },
  { x: 0, y: -150 },
  { x: 68, y: -135 },
  { x: 122, y: -90 },
  { x: -135, y: 12 },
  { x: 135, y: 12 },
  { x: -85, y: 80 },
  { x: 85, y: 80 },
];

export function RegistrationSuccessModal({
  registeredDetails,
  launchOrigin,
  copiedField,
  onCopy,
  onNavigateEvents,
  onNavigateDashboard,
}) {
  const prefersReduced = useReducedMotion();

  // Compute safe pixel delta from button center to viewport center
  const originDelta = (() => {
    if (prefersReduced || !launchOrigin || typeof window === 'undefined') {
      return { x: 0, y: 120 };
    }
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const dx = Math.max(-cx + 60, Math.min(cx - 60, launchOrigin.x - cx));
    const dy = Math.max(-cy + 80, Math.min(cy - 60, launchOrigin.y - cy));
    return { x: dx, y: dy };
  })();

  return (
    <AnimatePresence>
      {registeredDetails && (
        <Motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[220] bg-[#151f38]/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
        >
          <div className="relative w-full max-w-lg my-auto flex flex-col items-center">
            {/* Character leaping OUT of Submit Button & landing proudly atop Confirmation Card */}
            <Motion.div
              initial={
                prefersReduced
                  ? { opacity: 1, y: 0, scale: 1 }
                  : {
                      x: originDelta.x,
                      y: originDelta.y + 40,
                      scale: 0.12,
                      rotate: -18,
                      opacity: 0,
                    }
              }
              animate={{
                x: 0,
                y: 12,
                scale: 1,
                rotate: 0,
                opacity: 1,
              }}
              transition={{
                type: 'spring',
                stiffness: 220,
                damping: 18,
                mass: 0.9,
              }}
              className="relative z-20 -mb-6 sm:-mb-7 flex flex-col items-center pointer-events-none"
            >
              {/* Burst particles emerging with character */}
              {!prefersReduced && (
                <div className="relative" aria-hidden="true">
                  {SPARK_OFFSETS.map((sp, i) => (
                    <Motion.span
                      key={i}
                      initial={{ x: 0, y: 35, scale: 0, opacity: 1 }}
                      animate={{
                        x: sp.x,
                        y: sp.y + 25,
                        scale: [0, 1.35, 0],
                        opacity: [1, 1, 0],
                      }}
                      transition={{
                        duration: 0.95,
                        delay: 0.14 + i * 0.03,
                        ease: 'easeOut',
                      }}
                      className="absolute left-1/2 top-1/2 w-2.5 h-2.5 rotate-45 bg-[#c88c32] shadow-[0_0_12px_#dec8a0]"
                    />
                  ))}
                </div>
              )}

              <ExplorerMascotSVG reducedMotion={!!prefersReduced} />

              <Motion.div
                initial={prefersReduced ? false : { scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.28, type: 'spring', stiffness: 280 }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#223668] to-[#176b9b] text-white font-mono text-[10px] font-bold uppercase tracking-[0.14em] shadow-md border border-[#dec8a0]/70"
              >
                <Sparkles size={11} />
                <span>Pass Unlocked!</span>
              </Motion.div>
            </Motion.div>

            {/* Popup Card emerging after Character lands */}
            <Motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Registration Successfully Completed"
              initial={
                prefersReduced
                  ? { opacity: 1, scale: 1 }
                  : {
                      x: originDelta.x * 0.35,
                      y: originDelta.y * 0.35,
                      scale: 0.55,
                      opacity: 0,
                    }
              }
              animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, y: 18, opacity: 0 }}
              transition={{
                type: 'spring',
                stiffness: 260,
                damping: 22,
                delay: prefersReduced ? 0 : 0.16,
              }}
              className="relative z-10 w-full max-h-[82dvh] overflow-y-auto bg-white border border-[#223668]/15 px-5 pb-5 pt-9 sm:px-7 sm:pb-7 sm:pt-10 rounded-2xl shadow-[0_32px_90px_rgba(21,31,56,0.35)] text-center"
            >
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#176b9b]" />
              <CornerFiligree className="top-3 left-3 opacity-35" />
              <CornerFiligree className="top-3 right-3 rotate-90 opacity-35" />

              <div className="mx-auto w-11 h-11 rounded-full bg-[#a6e3d8]/40 border-2 border-[#006064]/35 flex items-center justify-center mb-3 text-[#006064] shadow-xs">
                <CheckCircle2 size={24} />
              </div>

              <h2 className="text-lg sm:text-2xl font-extrabold text-[#223668] mb-1 tracking-tight">
                Registration{' '}
                <span className="text-[#c88c32]">Successfully Completed!</span>
              </h2>
              <TempleDivider className="my-2.5" />
              <p className="text-xs sm:text-sm text-[#4a5568] mb-3 max-w-sm mx-auto leading-relaxed">
                Your registration has been successfully completed for CROSSROADS 2k27. A
                confirmation email has been dispatched to your team leader with all members in CC.
              </p>

              {/* Official Pass Confirmation Greeting Banner */}
              <div className="mb-4 p-3 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 text-left">
                <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[#223668] mb-1">
                  <Sparkles size={13} className="text-[#c88c32]" />
                  <span>Official Pass Confirmation</span>
                </div>
                <p className="text-[11px] sm:text-xs italic text-[#3b465e] leading-relaxed">
                  &ldquo;Aapka registration successfully complete ho gaya hai! CROSSROADS 2k27
                  Annual Fest mein aapka hardik swagat hai.&rdquo;
                </p>
              </div>

              <div className="space-y-3 text-left mb-5">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#223668] block">
                    Official Team Registration ID
                  </label>
                  <div className="flex gap-2 items-center bg-[#f5f6fa] border border-[#223668]/20 px-3.5 py-2.5 rounded-lg font-mono text-xs sm:text-sm text-[#223668]">
                    <span className="flex-1 select-all font-bold tracking-wide truncate">
                      {registeredDetails.teamId}
                    </span>
                    <button
                      type="button"
                      onClick={() => onCopy(registeredDetails.teamId, 'teamId')}
                      className="px-2.5 py-1 rounded bg-[#223668] text-white hover:bg-[#c88c32] transition-all text-xs flex items-center gap-1 font-sans shrink-0 cursor-pointer"
                    >
                      {copiedField === 'teamId' ? (
                        <>
                          <Check size={13} />
                          <span className="text-[10px] font-bold">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy size={13} />
                          <span className="text-[10px] font-bold">Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#f5f6fa] border border-[#223668]/12 space-y-2 text-xs">
                  {!registeredDetails.isSolo && registeredDetails.teamName && (
                    <div className="flex justify-between gap-3">
                      <span className="text-[#64748b]">Team Name:</span>
                      <span className="text-[#223668] font-bold truncate">
                        {registeredDetails.teamName}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between gap-3">
                    <span className="text-[#64748b]">Registered Event:</span>
                    <span className="text-[#176b9b] font-bold truncate">
                      {registeredDetails.eventLabel}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#64748b]">Team Leader:</span>
                    <span className="text-[#223668] font-bold truncate">
                      {registeredDetails.leaderName}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#64748b]">Team Size (Inc. Leader):</span>
                    <span className="text-[#223668] font-bold">
                      {registeredDetails.teamSize} Member(s)
                    </span>
                  </div>
                </div>

                {/* Student Dashboard Credentials Card */}
                <div className="p-3.5 rounded-xl bg-[#eff6ff] border border-[#223668]/25 space-y-2.5 text-left">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#223668]">
                      <KeyRound size={13} className="text-[#c88c32]" />
                      Student Dashboard Access
                    </span>
                    <Link
                      to="/student/login"
                      className="text-[11px] font-mono font-bold text-[#176b9b] underline hover:text-[#223668]"
                    >
                      /student/login
                    </Link>
                  </div>

                  {/* Copy Email Row */}
                  <div className="flex items-center gap-2 bg-white border border-[#223668]/15 px-3 py-2 rounded-lg text-xs">
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] uppercase tracking-wider text-[#64748b] block font-bold">
                        Registered Email
                      </span>
                      <span className="font-mono font-bold text-[#223668] truncate block">
                        {registeredDetails.leaderEmail}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onCopy(registeredDetails.leaderEmail, 'leaderEmail')}
                      className="px-2.5 py-1 rounded bg-[#223668] text-white hover:bg-[#c88c32] transition-all text-xs flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copiedField === 'leaderEmail' ? (
                        <>
                          <Check size={12} />
                          <span className="text-[10px] font-bold">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy size={12} />
                          <span className="text-[10px] font-bold">Copy Email</span>
                        </>
                      )}
                    </button>
                  </div>

                  {registeredDetails.isNewStudentAccount ? (
                    <>
                      <div className="flex items-center gap-2 bg-white border border-[#c88c32]/40 px-3 py-2 rounded-lg text-xs">
                        <div className="flex-1 min-w-0">
                          <span className="text-[10px] uppercase tracking-wider text-[#b45309] block font-bold">
                            Temporary Default Password
                          </span>
                          <span className="font-mono font-black text-[#b45309] text-sm">
                            Crossroads@2027
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onCopy('Crossroads@2027', 'tempPassword')}
                          className="px-2.5 py-1 rounded bg-[#c88c32] text-white hover:bg-[#b57b28] transition-all text-xs flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          {copiedField === 'tempPassword' ? (
                            <>
                              <Check size={12} />
                              <span className="text-[10px] font-bold">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy size={12} />
                              <span className="text-[10px] font-bold">Copy Password</span>
                            </>
                          )}
                        </button>
                      </div>

                      <p className="text-[11px] leading-relaxed text-[#78350f] bg-[#fef3c7] border border-[#f59e0b]/45 rounded-lg p-2.5 font-medium">
                        Your temporary password must be changed upon your first successful login. Email verification is required to protect your account.
                      </p>
                    </>
                  ) : (
                    <p className="text-[11px] leading-relaxed text-[#1e3a8a] bg-white/80 border border-[#223668]/15 rounded-lg p-2.5 font-medium">
                      Your existing Student Dashboard account is linked to this event. Sign in with your current password (or Team ID + Email OTP) without any password reset.
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onNavigateDashboard}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-[#c88c32] hover:bg-[#b57b28] text-white font-bold text-xs sm:text-sm uppercase tracking-wider shadow-md transition-all mb-2.5 cursor-pointer"
              >
                <LogIn size={16} />
                <span>Login to Student Dashboard</span>
              </button>

              <a
                href={WHATSAPP_COMMUNITY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-[#006064] hover:bg-[#004c4f] text-white font-bold text-xs sm:text-sm uppercase tracking-wider shadow-md transition-all mb-2.5 cursor-pointer"
              >
                <WhatsAppIcon className="w-[17px] h-[17px]" />
                <span>Join Official WhatsApp Community</span>
              </a>

              <button
                type="button"
                onClick={onNavigateEvents}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#223668] hover:bg-[#16203a] text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                <span>Back to Events</span>
                <ChevronRight size={15} />
              </button>
            </Motion.div>
          </div>
        </Motion.div>
      )}
    </AnimatePresence>
  );
}
