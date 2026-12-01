import { Calendar, Download, ExternalLink } from 'lucide-react';

/**
 * Reusable CTA buttons to open or download the official CROSSROADS 2027 schedule image (/schedule.png).
 */
export default function SchedulePosterActions({
  size = 'md',
  showDownload = true,
  variant = 'stone',
  className = '',
}) {
  const paddingClass =
    size === 'compact'
      ? 'px-3.5 py-1.5 text-[11px] tracking-[0.14em]'
      : size === 'lg'
        ? 'px-6 sm:px-7 py-3.5 sm:py-4 text-xs sm:text-sm tracking-[0.16em]'
        : 'px-4 sm:px-5 py-2.5 sm:py-3 text-xs tracking-[0.15em]';

  const isGold = variant === 'gold';
  const primaryClass = isGold ? 'lc-gold-btn' : 'lc-stone-btn';
  const iconAccent = isGold ? 'text-[#080D0B]' : 'text-[#C69B43]';

  return (
    <div className={`inline-flex flex-wrap items-center justify-center gap-2.5 ${className}`}>
      <a
        href="/schedule.png"
        target="_blank"
        rel="noopener noreferrer"
        className={`${primaryClass} lc-font-heading inline-flex items-center justify-center gap-2 rounded-sm font-bold uppercase ${paddingClass} cursor-pointer`}
      >
        <Calendar size={size === 'compact' ? 13 : 15} className={`${iconAccent} shrink-0`} />
        <span>View Detailed Schedule</span>
        <ExternalLink size={size === 'compact' ? 12 : 14} className="opacity-80 shrink-0" />
      </a>

      {showDownload && (
        <a
          href="/schedule.png"
          download="CROSSROADS-2027-Schedule.png"
          title="Download Official Schedule Image (PNG)"
          aria-label="Download Official Schedule Image (PNG)"
          className={`lc-stone-btn lc-font-heading inline-flex items-center justify-center gap-1.5 rounded-sm font-bold uppercase ${
            size === 'compact'
              ? 'px-3 py-1.5 text-[11px] tracking-[0.12em]'
              : size === 'lg'
                ? 'px-4 sm:px-5 py-3.5 sm:py-4 text-xs sm:text-sm tracking-[0.14em]'
                : 'px-3.5 py-2.5 sm:py-3 text-xs tracking-[0.14em]'
          } cursor-pointer`}
        >
          <Download size={size === 'compact' ? 13 : 15} className="text-[#E8C574] shrink-0" />
          <span>Download</span>
        </a>
      )}
    </div>
  );
}
