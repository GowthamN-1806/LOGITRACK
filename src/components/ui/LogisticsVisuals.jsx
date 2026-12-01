import React from 'react';
import { Truck, Train, Plane, MapPin, Package } from 'lucide-react';

export function EmptyStateIllustration({ title, description, action }) {
  return (
    <div className="py-16 px-6 text-center flex flex-col items-center justify-center">
      <svg
        width="120"
        height="96"
        viewBox="0 0 120 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mb-5"
        aria-hidden="true"
      >
        <rect x="14" y="24" width="92" height="58" rx="14" fill="#E9F0FF" />
        <path
          d="M36 44L60 32L84 44V64L60 76L36 64V44Z"
          fill="#FFFFFF"
          stroke="#2457E6"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path d="M36 44L60 56L84 44" stroke="#2457E6" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M60 56V76" stroke="#2457E6" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="92" cy="26" r="10" fill="#12B8A6" fillOpacity="0.18" />
        <circle cx="92" cy="26" r="5" fill="#12B8A6" />
      </svg>
      <h3 className="text-lg font-bold text-[#182B49]">{title}</h3>
      {description && (
        <p className="text-[15px] text-[#63738A] mt-1.5 max-w-md">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function RouteCorridorVisual({ origin, destination, transportMode = 'Road', status }) {
  const ModeIcon =
    transportMode === 'Air' ? Plane : transportMode === 'Rail' ? Train : Truck;
  const isDelayed = status === 'Delayed' || status === 'Delivery Failed';
  const isDelivered = status === 'Delivered';

  return (
    <div className="bg-white border border-[#DCE4F0] rounded-3xl p-6 sm:p-7 shadow-xs relative overflow-hidden">
      {/* Subtle Route Map Grid & Arc */}
      <div
        className="absolute inset-0 opacity-[0.4] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#CBD5E1 1.2px, transparent 1.2px)',
          backgroundSize: '20px 20px',
        }}
        aria-hidden="true"
      />
      <div className="relative z-10 flex items-center justify-between mb-4">
        <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#E9F0FF] text-[#2457E6]">
          Milestone Route Corridor · {transportMode}
        </span>
        <span className="text-xs font-semibold text-[#63738A]">
          Checkpoint-Based Tracking
        </span>
      </div>
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-[#E9F0FF] border border-[#2457E6]/25 flex items-center justify-center text-[#2457E6] shrink-0">
            <MapPin className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wider text-[#63738A]">
              Origin Hub
            </div>
            <div className="text-lg font-extrabold text-[#182B49] truncate">{origin}</div>
          </div>
        </div>

        <div className="flex-1 flex items-center gap-3 px-2">
          <div className="h-1.5 flex-1 rounded-full bg-[#E2E8F0] relative overflow-hidden">
            <div
              className={`h-full rounded-full ${
                isDelayed
                  ? 'bg-[#FF9B55] w-2/3'
                  : isDelivered
                  ? 'bg-[#12B8A6] w-full'
                  : 'bg-[#2457E6] w-2/3'
              }`}
            />
          </div>
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center border-2 shadow-sm shrink-0 ${
              isDelayed
                ? 'bg-[#FFF4EB] border-[#FF9B55] text-[#C2590A]'
                : isDelivered
                ? 'bg-[#E6FAF7] border-[#12B8A6] text-[#0D8A7C]'
                : 'bg-[#E9F0FF] border-[#2457E6] text-[#2457E6]'
            }`}
            title={`${transportMode} Freight`}
          >
            <ModeIcon className="w-6 h-6" />
          </div>
          <div className="h-1.5 flex-1 rounded-full bg-[#E2E8F0] relative overflow-hidden">
            <div
              className={`h-full rounded-full ${isDelivered ? 'bg-[#12B8A6] w-full' : 'w-0'}`}
            />
          </div>
        </div>

        <div className="flex items-center gap-3.5 min-w-0 sm:text-right sm:flex-row-reverse">
          <div className="w-12 h-12 rounded-2xl bg-[#E6FAF7] border border-[#12B8A6]/30 flex items-center justify-center text-[#0D8A7C] shrink-0">
            <Package className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wider text-[#63738A]">
              Destination
            </div>
            <div className="text-lg font-extrabold text-[#182B49] truncate">{destination}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ParcelDeliveryIllustration() {
  return (
    <svg
      width="160"
      height="120"
      viewBox="0 0 160 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <rect x="10" y="14" width="140" height="92" rx="20" fill="#E9F0FF" />
      <path d="M26 84H134" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" strokeDasharray="6 6" />
      <rect x="42" y="34" width="52" height="44" rx="8" fill="#FFFFFF" stroke="#2457E6" strokeWidth="2.5" />
      <path d="M42 48H94" stroke="#2457E6" strokeWidth="2.5" />
      <path d="M68 34V78" stroke="#12B8A6" strokeWidth="2.5" />
      <circle cx="114" cy="48" r="18" fill="#12B8A6" />
      <path d="M106 48L111.5 53.5L122 43" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="30" cy="34" r="6" fill="#FF9B55" />
    </svg>
  );
}

export function WarehouseIllustration() {
  return (
    <svg
      width="140"
      height="100"
      viewBox="0 0 140 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <rect x="8" y="12" width="124" height="76" rx="18" fill="#E9F0FF" />
      <path d="M28 42L70 22L112 42V76H28V42Z" fill="#FFFFFF" stroke="#2457E6" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="44" y="48" width="20" height="28" rx="3" fill="#E9F0FF" stroke="#2457E6" strokeWidth="2" />
      <rect x="74" y="54" width="22" height="22" rx="3" fill="#12B8A6" fillOpacity="0.2" stroke="#12B8A6" strokeWidth="2" />
      <circle cx="106" cy="28" r="7" fill="#FF9B55" />
    </svg>
  );
}
