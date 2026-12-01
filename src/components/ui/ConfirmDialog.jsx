import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed? This action cannot be undone.',
  confirmLabel = 'Delete',
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-md">
      <div className="flex items-start gap-4">
        <div className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FDA4AF] text-[#BE123C] shrink-0">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <p className="text-[15px] text-[#63738A] leading-relaxed">{message}</p>
      </div>
      <div className="flex items-center justify-end gap-3 mt-7 pt-5 border-t border-[#DCE4F0]">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[48px] px-5 text-[15px] font-semibold rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] hover:bg-[#E9F0FF] transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className="min-h-[48px] px-5 text-[15px] font-semibold rounded-xl bg-[#E11D48] text-white hover:bg-[#BE123C] transition-colors cursor-pointer"
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
