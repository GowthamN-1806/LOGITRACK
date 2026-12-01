import React from 'react';

const STATUS_STYLES = {
  // Positive / Completed -> Vibrant Teal (#12B8A6)
  Delivered: 'bg-[#12B8A6]/12 text-[#0D8A7C] border-[#12B8A6]/30',
  Available: 'bg-[#12B8A6]/12 text-[#0D8A7C] border-[#12B8A6]/30',
  Completed: 'bg-[#12B8A6]/12 text-[#0D8A7C] border-[#12B8A6]/30',
  Packed: 'bg-[#12B8A6]/12 text-[#0D8A7C] border-[#12B8A6]/30',

  // Active / In Progress -> Royal Blue (#2457E6)
  'In Transit': 'bg-[#E9F0FF] text-[#2457E6] border-[#2457E6]/25',
  Dispatched: 'bg-[#E9F0FF] text-[#2457E6] border-[#2457E6]/25',
  'Out for Delivery': 'bg-[#2457E6]/15 text-[#1B45BD] border-[#2457E6]/35',
  'Ready for Shipment': 'bg-[#E9F0FF] text-[#2457E6] border-[#2457E6]/25',
  'At Hub': 'bg-[#E9F0FF] text-[#2457E6] border-[#2457E6]/25',
  Active: 'bg-[#E9F0FF] text-[#2457E6] border-[#2457E6]/25',
  Confirmed: 'bg-[#E9F0FF] text-[#2457E6] border-[#2457E6]/25',
  Processing: 'bg-[#E9F0FF] text-[#2457E6] border-[#2457E6]/25',
  Reserved: 'bg-[#E9F0FF] text-[#2457E6] border-[#2457E6]/25',
  Picked: 'bg-[#E9F0FF] text-[#2457E6] border-[#2457E6]/25',

  // Transport Modes
  Road: 'bg-[#E9F0FF] text-[#2457E6] border-[#2457E6]/20',
  Rail: 'bg-[#12B8A6]/10 text-[#0D8A7C] border-[#12B8A6]/25',
  Air: 'bg-[#FF9B55]/15 text-[#C2590A] border-[#FF9B55]/35',

  // Warning / Pending / Attention -> Warm Orange (#FF9B55)
  Pending: 'bg-[#FF9B55]/15 text-[#B95006] border-[#FF9B55]/35',
  'On Trip': 'bg-[#FF9B55]/15 text-[#B95006] border-[#FF9B55]/35',
  Maintenance: 'bg-[#FF9B55]/15 text-[#B95006] border-[#FF9B55]/35',
  'Return Requested': 'bg-[#FF9B55]/15 text-[#B95006] border-[#FF9B55]/35',
  'Off Duty': 'bg-[#63738A]/12 text-[#475569] border-[#63738A]/25',
  Released: 'bg-[#63738A]/12 text-[#475569] border-[#63738A]/25',
  Reassigned: 'bg-[#63738A]/12 text-[#475569] border-[#63738A]/25',
  Unreserved: 'bg-[#63738A]/12 text-[#475569] border-[#63738A]/25',
  Returned: 'bg-[#182B49]/10 text-[#182B49] border-[#182B49]/20',

  // Danger / Delayed / Failed -> Crisp Crimson
  Delayed: 'bg-[#FEE2E2] text-[#BE123C] border-[#FDA4AF]',
  'Delivery Failed': 'bg-[#FEE2E2] text-[#BE123C] border-[#FDA4AF]',
  Cancelled: 'bg-[#FEE2E2] text-[#BE123C] border-[#FDA4AF]',
  Unavailable: 'bg-[#FEE2E2] text-[#BE123C] border-[#FDA4AF]',
};

export function StatusBadge({ status }) {
  const style =
    STATUS_STYLES[status] || 'bg-[#F1F5F9] text-[#63738A] border-[#DCE4F0]';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold border ${style}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}
