import React from 'react';
import { Compass, ArrowRight, CheckCircle2 } from 'lucide-react';
import { ROLES } from './roleConfig';

export function RoleSelection({ onSelectRole }) {
  return (
    <div className="relative z-10 w-full max-w-6xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
      {/* Brand Pill */}
      <div className="flex flex-col items-center text-center mb-12">
        <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white mb-6">
          <div className="w-7 h-7 rounded-full bg-[#12B8A6] flex items-center justify-center text-white">
            <Compass className="w-4 h-4" />
          </div>
          <span className="text-sm font-extrabold tracking-[0.2em] uppercase">LOGITRACK</span>
        </div>

        <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
          Moving Business Forward.
        </h1>
        <p className="text-lg sm:text-xl text-[#E9F0FF]/90 mt-4 max-w-2xl leading-relaxed">
          One intelligent platform for sellers, customers and logistics operations.
        </p>
      </div>

      {/* Three Large Role Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {ROLES.map((role) => {
          const Icon = role.icon;
          return (
            <button
              key={role.id}
              type="button"
              onClick={() => onSelectRole(role.id)}
              className={`group text-left bg-white/95 backdrop-blur-md border-2 border-white/80 ${role.hoverRing} rounded-2xl p-8 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1.5 shadow-2xl cursor-pointer focus:outline-none focus:ring-4 focus:ring-[#2457E6]/40`}
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-6">
                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center ${role.iconBg}`}
                  >
                    <Icon className="w-7 h-7" />
                  </div>
                  <span
                    className={`text-xs font-bold tracking-wider uppercase px-3 py-1 rounded-full border ${role.badgeBg}`}
                  >
                    {role.portalLabel}
                  </span>
                </div>

                <h2 className="text-2xl font-bold text-[#182B49]">{role.title}</h2>
                <p className="text-[16px] text-[#63738A] mt-3 leading-relaxed">
                  {role.description}
                </p>
              </div>

              <div
                className={`mt-8 pt-5 border-t border-[#DCE4F0] flex items-center justify-between text-[15px] font-bold ${role.ctaColor}`}
              >
                <span>Enter Portal</span>
                <span className="w-9 h-9 rounded-full bg-[#F5F7FA] group-hover:bg-[#E9F0FF] flex items-center justify-center transition-colors">
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Subtle Trust Strip */}
      <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-sm text-white/80">
        <span className="inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#12B8A6]" />
          Real-time Warehouse Inventory
        </span>
        <span className="inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#12B8A6]" />
          Multi-Modal Fleet Dispatch
        </span>
        <span className="inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#12B8A6]" />
          End-to-End Shipment Tracking
        </span>
      </div>
    </div>
  );
}
