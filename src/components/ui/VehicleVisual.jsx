import React from 'react';

export function VehicleVisual({ transportMode = 'Road', size = 'md' }) {
  const isAir = transportMode === 'Air';
  const isRail = transportMode === 'Rail';

  const bg = isAir
    ? 'from-[#FFF4EB] to-[#FFE2C8] border-[#FF9B55]/35'
    : isRail
    ? 'from-[#E6FAF7] to-[#CCF3ED] border-[#12B8A6]/35'
    : 'from-[#E9F0FF] to-[#D4E2FF] border-[#2457E6]/30';

  const dim =
    size === 'banner'
      ? 'w-full h-28 rounded-2xl p-3'
      : size === 'lg'
      ? 'w-16 h-16 rounded-2xl p-2'
      : 'w-11 h-11 rounded-xl p-1.5';

  return (
    <div
      className={`${dim} bg-gradient-to-br ${bg} border flex items-center justify-center shrink-0 shadow-xs`}
    >
      {isAir ? (
        <svg viewBox="0 0 80 48" className="w-full h-full" fill="none">
          <path d="M12 28H64L72 22H52L36 8H28L36 22H20L14 15H8L12 28Z" fill="#FFFFFF" stroke="#D96B18" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M26 36H56" stroke="#D96B18" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="4 4" />
        </svg>
      ) : isRail ? (
        <svg viewBox="0 0 80 48" className="w-full h-full" fill="none">
          <rect x="8" y="12" width="64" height="22" rx="5" fill="#FFFFFF" stroke="#0D8A7C" strokeWidth="2.5" />
          <path d="M16 18H30M36 18H50M56 18H64" stroke="#12B8A6" strokeWidth="3" strokeLinecap="round" />
          <circle cx="20" cy="38" r="4" fill="#182B49" />
          <circle cx="34" cy="38" r="4" fill="#182B49" />
          <circle cx="50" cy="38" r="4" fill="#182B49" />
          <circle cx="62" cy="38" r="4" fill="#182B49" />
        </svg>
      ) : (
        <svg viewBox="0 0 80 48" className="w-full h-full" fill="none">
          <rect x="8" y="12" width="42" height="22" rx="4" fill="#FFFFFF" stroke="#2457E6" strokeWidth="2.5" />
          <path d="M50 18H63L70 25V34H50V18Z" fill="#E9F0FF" stroke="#2457E6" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="20" cy="37" r="4.5" fill="#182B49" />
          <circle cx="40" cy="37" r="4.5" fill="#182B49" />
          <circle cx="60" cy="37" r="4.5" fill="#182B49" />
        </svg>
      )}
    </div>
  );
}
