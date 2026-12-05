import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { CalendarClock, Info, Sparkles, X } from 'lucide-react';
import { CornerFiligree, TempleDivider } from '../home/OrnamentDivider.jsx';

const HIDDEN_PATH_PREFIXES = ['/admin', '/coordinator', '/student', '/attendance', '/attendence'];

/**
 * Responsive site-entry announcement popup informing visitors of the tentative
 * registration start date and pending approval status upon opening the site.
 */
export default function TentativeRegistrationModal() {
  const { pathname } = useLocation();
  const [isOpen, setIsOpen] = useState(true);

  const isSuppressedRoute = HIDDEN_PATH_PREFIXES.some((prefix) =>
    pathname.toLowerCase().startsWith(prefix)
  );
  const visible = isOpen && !isSuppressedRoute;

  const handleClose = () => setIsOpen(false);

  useEffect(() => {
    if (!visible) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [visible]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {visible && (
        <Motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tentative-reg-title"
          aria-describedby="tentative-reg-note"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={handleClose}
          className="fixed inset-0 z-[9995] flex items-center justify-center p-3.5 sm:p-6 overflow-y-auto"
        >
          {/* Dimmed Navy Backdrop */}
          <div
            aria-hidden="true"
            className="fixed inset-0 bg-[#151f38]/70 backdrop-blur-md"
          />

          {/* Responsive Popup Card */}
          <Motion.div
            initial={{ scale: 0.92, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 12 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className="lc-root relative z-10 w-full max-w-[440px] sm:max-w-[500px] my-auto rounded-2xl bg-white border border-[#dec8a0]/60 shadow-[0_28px_70px_rgba(15,23,42,0.45)] overflow-hidden"
          >
            <div className="max-h-[92dvh] overflow-y-auto relative">
              {/* Header Strip */}
            <div className="relative ss-navy-hero px-5 sm:px-11 pt-12 sm:pt-7 pb-5 text-center overflow-hidden">
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(200,140,50,0.22),transparent_65%)] pointer-events-none"
              />
              <CornerFiligree className="top-2 left-2 opacity-80" />

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close registration date popup"
                className="absolute top-3 right-3 sm:top-3.5 sm:right-3.5 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white/90 hover:text-white border border-white/25 transition-colors z-20 cursor-pointer"
              >
                <X className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              </button>

              <div className="relative z-10 flex flex-col items-center">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-[#dec8a0]/45 text-[#dec8a0] text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.15em] sm:tracking-[0.18em] mb-3 max-w-full">
                  <Sparkles className="w-3 h-3 text-[#c88c32] shrink-0" />
                  <span>CROSSROADS 2k27 • HIET GHAZIABAD</span>
                </span>

                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/10 border border-[#dec8a0]/40 flex items-center justify-center shadow-inner mb-3">
                  <CalendarClock className="w-6 h-6 sm:w-7 sm:h-7 text-[#dec8a0]" />
                </div>

                <h2 className="lc-font-display text-lg sm:text-xl font-extrabold tracking-tight text-white">
                  Registration Schedule <span className="text-[#dec8a0]">Notice</span>
                </h2>
              </div>
            </div>

            {/* Body Content */}
            <div className="relative p-5 sm:p-7 space-y-4 sm:space-y-5">
              {/* Primary Tentative Date Callout */}
              <div className="rounded-xl bg-gradient-to-br from-[#f2e8d9]/65 via-[#faf6ef] to-[#f5f6fa] border border-[#c88c32]/35 px-4 py-4 sm:px-5 sm:py-5 text-center shadow-xs">
                <p className="lc-font-heading text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] text-[#c88c32] mb-1.5">
                  Tentative Opening Date
                </p>
                <p
                  id="tentative-reg-title"
                  className="lc-font-display text-base sm:text-xl font-extrabold text-[#223668] leading-snug"
                >
                  Tentative registrations start date is{' '}
                  <span className="inline-block whitespace-nowrap mt-0.5 sm:mt-0">
                    <span className="text-[#9c6415] underline decoration-[#c88c32]/50 decoration-2 underline-offset-4">
                      15 December 2026
                    </span>
                    <span>.</span>
                  </span>
                </p>
              </div>

              <TempleDivider className="my-1" />

              {/* Small Approval Note */}
              <div
                id="tentative-reg-note"
                className="flex items-start gap-2.5 sm:gap-3 rounded-xl bg-[#f5f6fa] border border-[#223668]/12 px-3.5 py-3 sm:px-4 sm:py-3.5 text-left"
              >
                <Info className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-[#223668] shrink-0 mt-0.5" />
                <p className="text-xs sm:text-[13px] text-[#222222]/85 leading-relaxed">
                  <strong className="text-[#223668] font-bold">Note:</strong> This date has not
                  been officially approved yet. Once it is approved, users will be able to complete
                  their registration online.
                </p>
              </div>

              {/* Action Button */}
              <button
                type="button"
                autoFocus
                onClick={handleClose}
                className="w-full py-3 sm:py-3.5 px-5 rounded-lg bg-[#223668] hover:bg-[#16254b] active:scale-[0.99] text-white lc-font-heading font-bold text-xs sm:text-sm uppercase tracking-[0.14em] shadow-md transition-all cursor-pointer"
              >
                Okay, Got It
              </button>
            </div>
            </div>
          </Motion.div>
        </Motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
