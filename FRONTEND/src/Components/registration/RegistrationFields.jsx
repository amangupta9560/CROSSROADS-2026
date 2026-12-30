import React, { useRef } from 'react';
import { motion as Motion } from 'framer-motion';
import { Camera, CheckCircle2, ChevronDown, Loader2, RefreshCw, Trash2, Upload } from 'lucide-react';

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

export function StoneTextareaField({
  label,
  icon,
  error,
  touched,
  labelRight = null,
  className = '',
  rows = 4,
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

      <textarea
        rows={rows}
        {...props}
        className={`w-full px-3.5 py-2.5 rounded border transition-all duration-200 outline-none font-medium text-xs sm:text-sm bg-white resize-y ${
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

export function StonePhotoUploadField({
  label,
  name,
  value = '',
  uploading = false,
  error,
  touched,
  onFileSelect,
  onRemove,
  hint = 'JPG, PNG or WEBP • Auto-cropped & compressed',
  className = '',
  icon = Camera
}) {
  const inputRef = useRef(null);
  const FieldIcon = icon;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file && onFileSelect) {
      onFileSelect(file);
    }
  };

  return (
    <div className={`space-y-1 text-left ${className}`}>
      <div className="flex items-center justify-between gap-2 ml-0.5">
        <label className="lc-font-heading text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] text-[#223668] flex items-center gap-1.5 truncate">
          {FieldIcon && <FieldIcon size={13} className="text-[#c88c32] shrink-0" />}
          <span className="truncate">{label}</span>
        </label>
        {value && !uploading && (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-[#006064] bg-[#a6e3d8]/45 border border-[#006064]/25 px-2 py-0.5 rounded shrink-0">
            <CheckCircle2 size={10} />
            <span>Ready</span>
          </span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        name={name}
        accept="image/jpeg,image/jpg,image/png,image/webp"
        onChange={handleFileChange}
        className="sr-only"
      />

      <div
        className={`rounded-lg border px-3.5 py-2.5 transition-all duration-200 bg-white ${
          touched && error
            ? 'border-red-500 bg-red-50/40'
            : value
            ? 'border-[#006064]/45 bg-[#f5fbfa]'
            : 'border-dashed border-[#9e9e9e] hover:border-[#223668]/70'
        }`}
      >
        {uploading ? (
          <div className="flex items-center gap-3 py-1.5 text-xs text-[#223668] font-semibold">
            <Loader2 size={18} className="animate-spin text-[#c88c32] shrink-0" />
            <div>
              <p className="font-bold">Uploading &amp; optimizing photo...</p>
              <p className="text-[10px] text-[#64748b] font-normal">
                Applying face-centered autocrop &amp; compression
              </p>
            </div>
          </div>
        ) : value ? (
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={value}
                alt={label}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover border-2 border-[#c88c32]/65 shadow-xs shrink-0 bg-[#f5f6fa]"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#223668] truncate">
                  Profile Photo Uploaded
                </p>
                <p className="text-[10px] text-[#006064] font-medium truncate">
                  Auto-cropped square &amp; compressed via Cloudinary
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#223668] hover:bg-[#16203a] text-white text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                <RefreshCw size={11} />
                <span>Change</span>
              </button>
              {onRemove && (
                <button
                  type="button"
                  onClick={onRemove}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  <Trash2 size={11} />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-full flex items-center justify-between gap-3 py-1 text-left cursor-pointer group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-[#f5f6fa] border border-[#223668]/15 group-hover:bg-[#223668] group-hover:text-white text-[#223668] flex items-center justify-center transition-colors shrink-0">
                <Upload size={16} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#223668] truncate">
                  Choose Profile Photo
                </p>
                <p className="text-[10px] text-[#64748b] truncate">
                  {hint}
                </p>
              </div>
            </div>
            <span className="px-3 py-1.5 rounded-md bg-[#223668]/8 group-hover:bg-[#223668] text-[#223668] group-hover:text-white text-[10px] font-bold uppercase tracking-wider transition-colors shrink-0">
              Browse
            </span>
          </button>
        )}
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
