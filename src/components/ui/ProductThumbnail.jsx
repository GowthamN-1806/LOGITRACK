import React, { useState } from 'react';

function detectType(name = '', category = '') {
  const s = `${name} ${category}`.toLowerCase();
  if (s.includes('valve') || s.includes('cnc') || s.includes('pump') || s.includes('hardware')) {
    return 'hardware';
  }
  if (s.includes('battery') || s.includes('ev') || s.includes('auto')) {
    return 'automotive';
  }
  if (s.includes('medical') || s.includes('pharma') || s.includes('cold')) {
    return 'healthcare';
  }
  if (s.includes('solar') || s.includes('inverter') || s.includes('energy')) {
    return 'energy';
  }
  if (s.includes('steel') || s.includes('conduit') || s.includes('infra')) {
    return 'infrastructure';
  }
  return 'default';
}

const IMAGE_MAP = {
  hardware: '/images/products/hardware.jpg',
  automotive: '/images/products/automotive.jpg',
  healthcare: '/images/products/healthcare.jpg',
  energy: '/images/products/energy.jpg',
  infrastructure: '/images/products/infrastructure.jpg',
  default: '/images/seller-login.jpg',
};

const THEMES = {
  hardware: { bg: 'from-[#E9F0FF] to-[#D4E2FF]', accent: '#2457E6', sub: '#182B49' },
  automotive: { bg: 'from-[#E6FAF7] to-[#CCF3ED]', accent: '#12B8A6', sub: '#0D8A7C' },
  healthcare: { bg: 'from-[#FFF1F2] to-[#FFE4E6]', accent: '#E11D48', sub: '#9F1239' },
  energy: { bg: 'from-[#FFF4EB] to-[#FFE2C8]', accent: '#F97316', sub: '#C2590A' },
  infrastructure: { bg: 'from-[#EEF2FF] to-[#E0E7FF]', accent: '#4F46E5', sub: '#312E81' },
  default: { bg: 'from-[#F1F5F9] to-[#E2E8F0]', accent: '#2457E6', sub: '#182B49' },
};

function FallbackSvg({ type, accent, sub }) {
  return (
    <svg viewBox="0 0 80 80" className="w-12 h-12" fill="none">
      <path
        d="M18 28L40 16L62 28V52L40 64L18 52V28Z"
        fill="#FFFFFF"
        stroke={accent}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M18 28L40 40L62 28M40 40V64" stroke={sub} strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}

export function ProductThumbnail({ name = '', category = '', size = 'md' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const type = detectType(name, category);
  const theme = THEMES[type];
  const src = IMAGE_MAP[type] || IMAGE_MAP.default;

  if (size === 'banner') {
    return (
      <div
        className={`w-full h-44 rounded-2xl bg-gradient-to-br ${theme.bg} border border-[#DCE4F0] overflow-hidden relative flex items-center justify-center`}
      >
        {!imgFailed ? (
          <>
            <img
              src={src}
              alt={name || category || 'Product'}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#182B49]/35 via-transparent to-[#182B49]/15 pointer-events-none"
              aria-hidden="true"
            />
          </>
        ) : (
          <FallbackSvg type={type} accent={theme.accent} sub={theme.sub} />
        )}
      </div>
    );
  }

  const sizeClass =
    size === 'lg'
      ? 'w-16 h-16 rounded-2xl'
      : size === 'sm'
      ? 'w-10 h-10 rounded-xl'
      : 'w-12 h-12 rounded-xl';

  return (
    <div
      className={`${sizeClass} bg-gradient-to-br ${theme.bg} border border-[#DCE4F0] overflow-hidden flex items-center justify-center shrink-0 shadow-xs`}
    >
      {!imgFailed ? (
        <img
          src={src}
          alt={name || category || 'Product'}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <FallbackSvg type={type} accent={theme.accent} sub={theme.sub} />
      )}
    </div>
  );
}
