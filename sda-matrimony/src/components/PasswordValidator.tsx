import React from 'react';
import { Check, X, Shield, ShieldCheck, ShieldAlert } from 'lucide-react';
import { getPasswordValidationDetails, getPasswordStrength } from '../utils/passwordValidator';

interface PasswordValidatorProps {
  password: string;
}

export const PasswordValidator: React.FC<PasswordValidatorProps> = ({ password }) => {
  if (!password) return null;

  const details = getPasswordValidationDetails(password);
  const strength = getPasswordStrength(password);

  const getStrengthConfig = () => {
    switch (strength) {
      case 'Strong':
        return {
          color: 'text-emerald-500',
          bgColor: 'bg-emerald-500',
          label: 'Strong',
          icon: <ShieldCheck className="w-4 h-4" />
        };
      case 'Medium':
        return {
          color: 'text-amber-500',
          bgColor: 'bg-amber-500',
          label: 'Medium',
          icon: <Shield className="w-4 h-4" />
        };
      default:
        return {
          color: 'text-rose-500',
          bgColor: 'bg-rose-500',
          label: 'Weak',
          icon: <ShieldAlert className="w-4 h-4" />
        };
    }
  };

  const config = getStrengthConfig();

  return (
    <div className="mt-3 p-4 bg-slate-50/50 rounded-2xl border border-slate-100 space-y-3 animate-in fade-in slide-in-from-top-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Password Strength</span>
        <div className={`flex items-center gap-1.5 ${config.color}`}>
          {config.icon}
          <span className="text-xs font-bold">{config.label}</span>
        </div>
      </div>

      <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden flex gap-1">
        <div className={`h-full flex-1 rounded-full transition-all duration-500 ${password.length > 0 ? config.bgColor : 'bg-transparent'}`} />
        <div className={`h-full flex-1 rounded-full transition-all duration-500 ${['Medium', 'Strong'].includes(strength) ? config.bgColor : 'bg-slate-200'}`} />
        <div className={`h-full flex-1 rounded-full transition-all duration-500 ${strength === 'Strong' ? config.bgColor : 'bg-slate-200'}`} />
      </div>

      <div className="grid grid-cols-1 gap-2 mt-2">
        {details.map((rule) => (
          <div key={rule.id} className="flex items-center gap-2">
            <div className={`shrink-0 w-4 h-4 rounded-full flex items-center justify-center ${rule.isValid ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
              {rule.isValid ? <Check className="w-2.5 h-2.5 font-bold" /> : <X className="w-2.5 h-2.5" />}
            </div>
            <span className={`text-[11px] font-medium transition-colors ${rule.isValid ? 'text-emerald-700' : 'text-slate-500'}`}>
              {rule.message}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
