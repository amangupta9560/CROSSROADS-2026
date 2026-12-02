import { AnimatePresence, motion as Motion } from 'framer-motion';
import { Clock, ShieldCheck } from 'lucide-react';
import { CornerFiligree } from './OrnamentDivider.jsx';

export default function CountdownPanel({ timeLeft }) {
  const units = [
    { value: timeLeft.days, label: 'DAYS', glyph: 'I' },
    { value: timeLeft.hours, label: 'HOURS', glyph: 'II' },
    { value: timeLeft.minutes, label: 'MINUTES', glyph: 'III' },
    { value: timeLeft.seconds, label: 'SECONDS', glyph: 'IV' },
  ];

  return (
    <div className="relative w-full max-w-3xl mx-auto">
      <div
        aria-hidden="true"
        className="absolute -inset-3 rounded-2xl bg-[radial-gradient(ellipse_at_center,rgba(200,140,50,0.18),transparent_70%)] blur-xl pointer-events-none"
      />

      <div className="relative bg-white/97 border border-white/60 shadow-[0_24px_60px_rgba(10,18,38,0.34)] rounded-xl p-4 sm:p-7 overflow-hidden">
        {/* Subtle Slowly Rotating Ring Watermark */}
        <svg
          aria-hidden="true"
          viewBox="0 0 200 200"
          fill="none"
          className="lc-animate-spin-slow pointer-events-none absolute -right-14 -bottom-14 w-48 h-48 text-[#223668]/[0.06]"
        >
          <circle cx="100" cy="100" r="88" stroke="currentColor" strokeWidth="1.2" strokeDasharray="6 6" />
          <circle cx="100" cy="100" r="66" stroke="currentColor" strokeWidth="1" />
          <polygon points="100,12 108,30 92,30" fill="currentColor" />
        </svg>

        <CornerFiligree className="absolute top-2 left-2 opacity-75" />
        <CornerFiligree className="absolute top-2 right-2 rotate-90 opacity-75" />
        <CornerFiligree className="absolute bottom-2 left-2 -rotate-90 opacity-75" />
        <CornerFiligree className="absolute bottom-2 right-2 rotate-180 opacity-75" />

        <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#0077be]" />

        <div className="relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3.5 mb-4 sm:mb-5 border-b border-[#0d0d0d]/10">
            <div className="flex items-center justify-center sm:justify-start gap-2.5">
              <Clock className="w-4 h-4 text-[#c88c32] shrink-0" />
              <span className="lc-font-heading text-[11px] sm:text-xs uppercase tracking-[0.18em] text-[#223668] font-bold">
                {timeLeft.expired ? 'CROSSROADS 2k27 HAS BEGUN!' : 'ANNUAL FEST COUNTDOWN'}
              </span>
            </div>
            <span className="text-[10px] sm:text-[11px] tracking-[0.14em] uppercase text-[#6e6e6e] font-semibold text-center sm:text-right">
              HIET CAMPUS • FEB 05–06, 2027
            </span>
          </div>

          {!timeLeft.expired ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 mb-4 sm:mb-5">
              {units.map((unit) => {
                const formatted = String(unit.value).padStart(2, '0');
                return (
                  <div
                    key={unit.label}
                    className="relative group rounded-lg bg-[#f5f6fa] border border-[#223668]/12 hover:border-[#c88c32] px-3 py-3 sm:py-4 text-center transition-colors duration-300 shadow-[4px_4px_12px_rgba(13,13,13,0.04)]"
                  >
                    <span className="block text-[9px] tracking-[0.24em] text-[#c88c32] font-bold uppercase mb-1">
                      {unit.glyph}
                    </span>
                    <div className="h-9 sm:h-12 flex items-center justify-center overflow-hidden">
                      <AnimatePresence mode="popLayout" initial={false}>
                        <Motion.span
                          key={formatted}
                          initial={{ y: 12, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{ y: -12, opacity: 0 }}
                          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                          className="lc-font-heading text-[#223668] text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold tracking-tight tabular-nums leading-none"
                        >
                          {formatted}
                        </Motion.span>
                      </AnimatePresence>
                    </div>
                    <span className="block mt-1.5 text-[10px] sm:text-[11px] tracking-[0.18em] uppercase text-[#6e6e6e] font-bold">
                      {unit.label}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-5 text-center">
              <p className="lc-font-display text-[#223668] text-2xl sm:text-3xl font-extrabold tracking-wide">
                CROSSROADS 2k27 IS LIVE!
              </p>
            </div>
          )}

          <div className="pt-3 border-t border-[#0d0d0d]/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6e6e6e]">
            <span className="flex items-center gap-2 font-medium text-[#223668]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#c88c32] shrink-0" />
              <span>
                Reg Starts: <strong className="text-[#0d0d0d]">Jan 10, 2027</strong> • Last Date:{' '}
                <strong className="text-[#0d0d0d]">Jan 31, 2027</strong>
              </span>
            </span>
            <span className="text-[11px] uppercase tracking-[0.12em] text-[#006064] font-bold bg-[#a6e3d8]/45 px-2.5 py-0.5 rounded-full">
              100% Free Entry • Limited Slots
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
