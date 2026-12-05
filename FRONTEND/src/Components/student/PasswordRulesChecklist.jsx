import { Check, Circle, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { evaluatePasswordRules } from '../../utils/studentApi.js';

export function PasswordInputWithToggle({
  label,
  value,
  onChange,
  placeholder,
  name,
  autoComplete = 'new-password',
  required = true,
  disabled = false
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-1.5 text-left">
      <label className="lc-font-heading text-[11px] font-bold uppercase tracking-[0.12em] text-[#223668] block">
        {label}
      </label>
      <div className="relative">
        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929cb5]" size={17} />
        <input
          type={visible ? 'text' : 'password'}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          className="w-full bg-white border border-[#9e9e9e] rounded-xl pl-10 pr-11 py-3 text-sm text-[#223668] placeholder-[#929cb5] focus:outline-none focus:border-[#223668] focus:ring-2 focus:ring-[#223668]/20 transition"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#64748b] hover:text-[#223668] rounded-md cursor-pointer"
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
  );
}

export default function PasswordRulesChecklist({ newPassword, confirmPassword }) {
  const { checks, strengthPercent, strengthLabel, strengthColor, strengthTextColor } =
    evaluatePasswordRules(newPassword, confirmPassword);

  const items = [
    { key: 'minLength', label: 'Minimum 8 characters', passed: checks.minLength },
    { key: 'hasUppercase', label: 'At least one uppercase letter (A-Z)', passed: checks.hasUppercase },
    { key: 'hasLowercase', label: 'At least one lowercase letter (a-z)', passed: checks.hasLowercase },
    { key: 'hasDigit', label: 'At least one numeric digit (0-9)', passed: checks.hasDigit },
    {
      key: 'hasSpecial',
      label: 'At least one special character (!@#$%^&*)',
      passed: checks.hasSpecial
    },
    {
      key: 'notDefault',
      label: 'Must not match temporary default password',
      passed: checks.notDefault
    },
    { key: 'matches', label: 'Both password fields match', passed: checks.matches }
  ];

  return (
    <div className="p-4 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 space-y-3 text-left">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="inline-flex items-center gap-1.5 text-[#223668] uppercase tracking-wider text-[11px]">
            <ShieldCheck size={14} className="text-[#c88c32]" />
            Password Strength
          </span>
          <span className={strengthTextColor}>{strengthLabel}</span>
        </div>
        <div className="h-2 w-full rounded-full bg-white border border-[#223668]/10 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${strengthColor}`}
            style={{ width: `${strengthPercent}%` }}
          />
        </div>
      </div>

      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
        {items.map((item) => (
          <li
            key={item.key}
            className={`flex items-center gap-2 font-medium transition-colors ${
              item.passed ? 'text-emerald-700' : 'text-[#64748b]'
            }`}
          >
            {item.passed ? (
              <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Check size={11} strokeWidth={3} />
              </span>
            ) : (
              <Circle size={14} className="text-[#94a3b8] shrink-0" />
            )}
            <span>{item.label}</span>
          </li>
        ))}
      </ul>

      <p className="text-[11px] text-[#64748b] pt-1 border-t border-[#223668]/10">
        Example strong format:{' '}
        <code className="font-mono font-bold text-[#223668] bg-white px-1.5 py-0.5 rounded border border-[#223668]/15">
          Password@1234
        </code>{' '}
        (example only — choose your own unique password).
      </p>
    </div>
  );
}
