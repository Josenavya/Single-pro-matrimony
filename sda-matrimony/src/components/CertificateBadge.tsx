import React from 'react';
import { CheckCircle, AlertTriangle, XCircle, Clock } from 'lucide-react';
import { VerificationStatus } from '../types';

interface CertificateBadgeProps {
  status: VerificationStatus;
  size?: 'sm' | 'md';
}

export const CertificateBadge: React.FC<CertificateBadgeProps> = ({ status, size = 'md' }) => {
  const isSmall = size === 'sm';

  const badgeStyles = {
    verified: {
      bg: 'bg-emerald-50 border-emerald-150 text-emerald-700',
      iconBg: 'bg-emerald-100 text-emerald-600',
      icon: CheckCircle,
      label: 'Verified',
    },
    flagged: {
      bg: 'bg-amber-50 border-amber-150 text-amber-700',
      iconBg: 'bg-amber-100 text-amber-600',
      icon: AlertTriangle,
      label: 'Flagged',
    },
    rejected: {
      bg: 'bg-rose-50 border-rose-150 text-rose-700',
      iconBg: 'bg-rose-100 text-rose-600',
      icon: XCircle,
      label: 'Rejected',
    },
    pending: {
      bg: 'bg-indigo-50/50 border-indigo-100 text-indigo-700 animate-pulse',
      iconBg: 'bg-indigo-100 text-indigo-600',
      icon: Clock,
      label: 'Under Review',
    },
  };

  const style = badgeStyles[status] || badgeStyles.pending;
  const Icon = style.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-sans font-extrabold uppercase tracking-wide transition-all ${
        isSmall ? 'text-[9px] px-2 py-0.5' : 'text-[10px] px-3 py-1'
      } ${style.bg}`}
    >
      <Icon className={isSmall ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      <span>{style.label}</span>
    </span>
  );
};

export default CertificateBadge;
