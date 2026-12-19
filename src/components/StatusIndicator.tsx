import React from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { VerificationStatus } from '../types/portal';

interface StatusIndicatorProps {
  status: VerificationStatus;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ status }) => {
  if (status === 'Disetujui') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
        Disetujui
      </span>
    );
  }
  if (status === 'Ditolak') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-800 whitespace-nowrap shrink-0">
        <XCircle className="w-3.5 h-3.5 text-red-600" aria-hidden="true" />
        Ditolak
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 whitespace-nowrap shrink-0">
      <Clock className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
      Menunggu
    </span>
  );
};
