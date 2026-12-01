import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useLogistics } from '../../context/LogisticsContext';

export function ToastContainer() {
  const { toasts, removeToast } = useLogistics();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-md w-full pointer-events-none">
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isInfo = toast.type === 'info';
        const Icon = isError ? AlertCircle : isInfo ? Info : CheckCircle2;
        const accent = isError
          ? 'border-[#FDA4AF] text-[#BE123C] bg-white'
          : isInfo
          ? 'border-[#2457E6]/30 text-[#2457E6] bg-white'
          : 'border-[#12B8A6]/40 text-[#0D8A7C] bg-white';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3.5 rounded-xl border ${accent} shadow-lg`}
          >
            <Icon className="w-5 h-5 shrink-0" />
            <span className="text-[15px] font-medium text-[#182B49] flex-1">
              {toast.message}
            </span>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="text-[#63738A] hover:text-[#182B49] transition-colors cursor-pointer p-1"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
