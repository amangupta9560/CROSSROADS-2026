import React from 'react';
import { motion as Motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

export const TempleProgressBar = React.memo(({ progress }) => (
  <div className="w-full h-1.5 bg-[#f5f6fa] overflow-hidden">
    <Motion.div
      initial={{ width: 0 }}
      animate={{ width: `${progress}%` }}
      transition={{ type: 'spring', stiffness: 120, damping: 28 }}
      className="h-full bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#0077be]"
    />
  </div>
));
TempleProgressBar.displayName = 'TempleProgressBar';

export function StoneInputField({
  label,
  icon,
  error,
  touched,
  labelRight = null,
  className = '',
  ...props
}) {
  const FieldIcon = icon;
  return (
    <div className={`space-y-1 text-left ${className}`}>
      <div className="flex items-center justify-between gap-2 ml-0.5">
        <label className="lc-font-heading text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] text-[#223668] flex items-center gap-1.5 truncate">
          {FieldIcon && <FieldIcon size={13} className="text-[#c88c32] shrink-0" />}
          <span className="truncate">{label}</span>
        </label>
        {labelRight}
      </div>

      <input
        {...props}
        className={`w-full px-3.5 py-2.5 rounded border transition-all duration-200 outline-none font-medium text-xs sm:text-sm bg-white focus:-translate-y-px ${
          touched && error
            ? 'border-red-500 bg-red-50/40 text-red-900 focus:border-red-600 focus:ring-2 focus:ring-red-200'
            : 'border-[#9e9e9e] text-[#0d0d0d] placeholder-[#929cb5] focus:border-[#223668] focus:ring-2 focus:ring-[#223668]/20 focus:shadow-[0_6px_16px_rgba(34,54,104,0.08)] hover:border-[#223668]/65'
        }`}
      />

      {touched && error && (
        <Motion.p
          initial={{ opacity: 0, y: -3 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-[10px] text-red-600 font-bold uppercase tracking-wider ml-0.5 leading-tight"
        >
          {error}
        </Motion.p>
      )}
    </div>
  );
}

export function StoneSelectField({
  label,
  children,
  error,
  touched,
  icon,
  labelRight = null,
  className = '',
  disabled = false,
  ...props
}) {
  const FieldIcon = icon;
  return (
    <div className={`space-y-1 text-left ${className}`}>
      <div className="flex items-center justify-between gap-2 ml-0.5">
        <label className="lc-font-heading text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] text-[#223668] flex items-center gap-1.5 truncate">
          {FieldIcon && <FieldIcon size={13} className="text-[#c88c32] shrink-0" />}
          <span className="truncate">{label}</span>
        </label>
        {labelRight}
      </div>

      <div className="relative group">
        <select
          {...props}
          disabled={disabled}
          className={`w-full px-3.5 py-2.5 pr-9 rounded border transition-all duration-200 outline-none font-medium text-xs sm:text-sm appearance-none [&_option]:bg-white [&_option]:text-[#0d0d0d] ${
            disabled
              ? 'cursor-not-allowed opacity-85 border-[#223668]/25 bg-[#f5f6fa] text-[#223668]'
              : touched && error
              ? 'cursor-pointer border-red-500 bg-red-50/40 text-red-900 focus:border-red-600'
              : 'cursor-pointer border-[#9e9e9e] bg-white text-[#0d0d0d] focus:border-[#223668] focus:ring-2 focus:ring-[#223668]/20 group-hover:border-[#223668]/65'
          }`}
        >
          {children}
        </select>
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#223668]/70 group-focus-within:text-[#c88c32] transition-colors">
          <ChevronDown size={16} />
        </div>
      </div>

      {touched && error && (
        <Motion.p
          initial={{ opacity: 0, y: -3 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-[10px] text-red-600 font-bold uppercase tracking-wider ml-0.5 leading-tight"
        >
          {error}
        </Motion.p>
      )}
    </div>
  );
}
