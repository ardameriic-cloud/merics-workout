import React from 'react';
import { Cloud, CloudOff, HardDrive, RefreshCw } from 'lucide-react';
import type { SyncStatus } from '../types/workout';

interface SyncBadgeProps {
  status: SyncStatus;
  compact?: boolean;
}

export const SyncBadge: React.FC<SyncBadgeProps> = ({ status, compact = false }) => {
  const config = {
    synced: {
      icon: Cloud,
      label: 'Senkronize',
      color: 'text-[#30D158]',
      bg: 'bg-[#30D158]/10 border-[#30D158]/20',
      spin: false,
    },
    syncing: {
      icon: RefreshCw,
      label: 'Eşitleniyor',
      color: 'text-[#0A84FF]',
      bg: 'bg-[#0A84FF]/10 border-[#0A84FF]/25',
      spin: true,
    },
    offline: {
      icon: CloudOff,
      label: 'Çevrimdışı',
      color: 'text-[#8E8E93]',
      bg: 'bg-white/[0.06] border-white/10',
      spin: false,
    },
    local: {
      icon: HardDrive,
      label: 'Yerel',
      color: 'text-[#8E8E93]',
      bg: 'bg-white/[0.06] border-white/10',
      spin: false,
    },
  }[status];

  const Icon = config.icon;

  return (
    <div
      title={config.label}
      className={`inline-flex items-center gap-1.5 rounded-full border ${config.bg} ${
        compact ? 'px-2.5 py-1.5' : 'px-3 py-1'
      }`}
    >
      <Icon
        className={`w-3.5 h-3.5 ${config.color} ${config.spin ? 'animate-spin' : ''}`}
      />
      {!compact && (
        <span className={`text-[11px] font-medium ${config.color}`}>
          {config.label}
        </span>
      )}
    </div>
  );
};
