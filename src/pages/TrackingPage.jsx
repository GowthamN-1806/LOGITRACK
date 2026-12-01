import React, { useState, useEffect } from 'react';
import {
  Search,
  MapPin,
  Truck,
  User,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import { StatusBadge } from '../components/ui/StatusBadge';
import { RouteCorridorVisual } from '../components/ui/LogisticsVisuals';

const TIMELINE_STAGES = [
  'Ready for Shipment',
  'Dispatched',
  'In Transit',
  'Out for Delivery',
  'Delivered',
];

const CHECKPOINT_STATUSES = [
  'In Transit',
  'At Hub',
  'Out for Delivery',
  'Delivered',
  'Delayed',
  'Delivery Failed',
];

export function TrackingPage({ initialShipmentId }) {
  const { user, shipments, drivers, vehicles, updateShipmentStatus } = useLogistics();
  const [query, setQuery] = useState(initialShipmentId || shipments[0]?.id || '');
  const [searchedId, setSearchedId] = useState(initialShipmentId || shipments[0]?.id || '');
  const [checkpointNote, setCheckpointNote] = useState('');
  const [nextStatus, setNextStatus] = useState('');
  const [delayReason, setDelayReason] = useState('');
  const [revisedEta, setRevisedEta] = useState('');

  useEffect(() => {
    if (initialShipmentId) {
      setQuery(initialShipmentId);
      setSearchedId(initialShipmentId);
    }
  }, [initialShipmentId]);

  useEffect(() => {
    if (!initialShipmentId && !searchedId && shipments[0]?.id) {
      setQuery(shipments[0].id);
      setSearchedId(shipments[0].id);
    }
  }, [initialShipmentId, shipments, searchedId]);

  const shipment = shipments.find((s) => {
    const q = searchedId.trim().toLowerCase();
    return (
      s.id.toLowerCase() === q ||
      (s.trackingId || '').toLowerCase() === q
    );
  });

  useEffect(() => {
    if (shipment) {
      setNextStatus(shipment.status);
      setRevisedEta(shipment.expectedDeliveryDate || '');
      setDelayReason(shipment.delayReason || '');
    }
  }, [shipment]);

  const selectShipmentId = (id) => {
    const clean = id.trim();
    setQuery(clean);
    setSearchedId(clean);
    if (window.location.hash.startsWith('#/tracking')) {
      window.history.replaceState(null, '', clean ? `#/tracking/${encodeURIComponent(clean)}` : '#/tracking');
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    selectShipmentId(query);
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!shipment || !nextStatus) return;
    await updateShipmentStatus(shipment.id, nextStatus, {
      note: checkpointNote.trim(),
      delayReason: delayReason.trim(),
      revisedEta: revisedEta || undefined,
    });
    setCheckpointNote('');
  };

  const driver = shipment ? drivers.find((d) => d.id === shipment.driverId) : null;
  const vehicle = shipment ? vehicles.find((v) => v.id === shipment.vehicleId) : null;
  const currentStageIndex = shipment ? TIMELINE_STAGES.indexOf(shipment.status) : -1;

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-[#63738A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Shipment ID (SHP-2002) or Tracking ID (TRK-884202)..."
              className="w-full min-h-[50px] pl-12 pr-4 text-[16px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] placeholder-[#63738A]/70 focus:outline-none focus:bg-white focus:border-[#2457E6]"
            />
          </div>
          <button
            type="submit"
            className="min-h-[50px] px-7 rounded-xl bg-[#2457E6] text-white text-[15px] font-bold hover:bg-[#1D48C4] cursor-pointer shrink-0 shadow-sm shadow-[#2457E6]/25"
          >
            Track Shipment
          </button>
        </form>

        {shipments.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mt-4">
            <span className="text-sm font-semibold text-[#63738A]">Quick lookup:</span>
            {shipments.slice(0, 6).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => selectShipmentId(s.id)}
                className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                  shipment?.id === s.id
                    ? 'bg-[#2457E6] text-white border-[#2457E6]'
                    : 'bg-[#F5F7FA] text-[#182B49] border-[#DCE4F0] hover:bg-[#E9F0FF]'
                }`}
              >
                {s.id} ({s.trackingId})
              </button>
            ))}
          </div>
        )}
      </div>

      {!shipment ? (
        <div className="bg-white border border-[#DCE4F0] rounded-2xl p-14 text-center shadow-xs">
          <AlertCircle className="w-12 h-12 text-[#BE123C] mx-auto mb-3" />
          <h3 className="text-xl font-bold text-[#182B49]">
            Tracking Record &ldquo;{searchedId}&rdquo; Not Found
          </h3>
          <p className="text-[15px] text-[#63738A] mt-2 max-w-md mx-auto">
            Verify the Shipment ID or Tracking ID, or ensure your account is authorized to view this shipment.
          </p>
        </div>
      ) : (
        <>
          {/* Route Corridor Visual */}
          <RouteCorridorVisual
            origin={shipment.origin}
            destination={shipment.destination}
            transportMode={shipment.transportMode}
            status={shipment.status}
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Details + Admin Checkpoint Form */}
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-white border border-[#DCE4F0] rounded-2xl p-6 space-y-5 shadow-xs">
                <div className="flex items-start justify-between gap-2 pb-4 border-b border-[#DCE4F0]">
                  <div>
                    <span className="text-xs font-mono font-bold text-[#2457E6] bg-[#E9F0FF] px-2.5 py-1 rounded-full">
                      {shipment.trackingId}
                    </span>
                    <h2 className="text-2xl font-extrabold text-[#182B49] mt-2">{shipment.id}</h2>
                    <p className="text-sm text-[#63738A] mt-0.5">{shipment.customerName}</p>
                  </div>
                  <StatusBadge status={shipment.status} />
                </div>

                {shipment.delayReason && (
                  <div className="p-4 rounded-xl bg-[#FEE2E2] border border-[#FDA4AF] text-sm text-[#BE123C] flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold">Exception / Delay Notice</div>
                      <div className="mt-0.5">{shipment.delayReason}</div>
                    </div>
                  </div>
                )}

                <div className="space-y-4 text-[15px]">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-[#2457E6] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-[#63738A]">
                        Route ({shipment.transportMode})
                      </div>
                      <div className="text-[#182B49] font-semibold">
                        {shipment.origin} → {shipment.destination}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Calendar className="w-5 h-5 text-[#12B8A6] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-[#63738A]">
                        Estimated Delivery (ETA)
                      </div>
                      <div className="text-[#182B49] font-bold tabular-nums">
                        {shipment.expectedDeliveryDate} ({shipment.estimatedTransitDays || 3}d transit)
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Truck className="w-5 h-5 text-[#2457E6] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-[#63738A]">Assigned Vehicle</div>
                      <div className="text-[#182B49] font-semibold">
                        {vehicle ? `${vehicle.regNumber} (${vehicle.type})` : 'Awaiting dispatch'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <User className="w-5 h-5 text-[#2457E6] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-[#63738A]">Assigned Driver</div>
                      <div className="text-[#182B49] font-semibold">
                        {driver ? `${driver.name} (${driver.contact})` : 'Awaiting dispatch'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {user?.role === 'admin' && (
                <div className="bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs">
                  <h3 className="text-lg font-bold text-[#182B49] mb-4">
                    Admin Checkpoint Update
                  </h3>
                  <form onSubmit={handleStatusUpdate} className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                        Next Status
                      </label>
                      <select
                        value={nextStatus}
                        onChange={(e) => setNextStatus(e.target.value)}
                        className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
                      >
                        {CHECKPOINT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    {['Delayed', 'Delivery Failed'].includes(nextStatus) && (
                      <>
                        <div>
                          <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                            Delay / Exception Reason
                          </label>
                          <input
                            type="text"
                            value={delayReason}
                            onChange={(e) => setDelayReason(e.target.value)}
                            placeholder="e.g. Highway congestion / Consignee closed"
                            className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                            Revised ETA
                          </label>
                          <input
                            type="date"
                            value={revisedEta}
                            onChange={(e) => setRevisedEta(e.target.value)}
                            className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
                          />
                        </div>
                      </>
                    )}

                    <div>
                      <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                        Checkpoint Location / Note
                      </label>
                      <input
                        type="text"
                        value={checkpointNote}
                        onChange={(e) => setCheckpointNote(e.target.value)}
                        placeholder="e.g. Crossed Hosur Toll Plaza"
                        className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full min-h-[48px] rounded-xl bg-[#2457E6] hover:bg-[#1D48C4] text-white text-[15px] font-bold cursor-pointer"
                    >
                      Record Checkpoint
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Right: Progress + Vertical Timeline */}
            <div className="lg:col-span-2 bg-white border border-[#DCE4F0] rounded-2xl p-6 sm:p-8 space-y-8 shadow-xs">
              <div>
                <h3 className="text-[22px] font-bold text-[#182B49]">Delivery Progress</h3>
                <div className="mt-5 grid grid-cols-5 gap-3">
                  {TIMELINE_STAGES.map((stage, idx) => {
                    const completed =
                      currentStageIndex >= idx || shipment.status === 'Delivered';
                    return (
                      <div key={stage} className="space-y-2">
                        <div
                          className={`h-2 rounded-full ${
                            shipment.status === 'Delayed' && idx === currentStageIndex
                              ? 'bg-[#FF9B55]'
                              : completed
                              ? stage === 'Delivered'
                                ? 'bg-[#12B8A6]'
                                : 'bg-[#2457E6]'
                              : 'bg-[#E2E8F0]'
                          }`}
                        />
                        <div className="text-xs font-semibold text-[#63738A] truncate">
                          {stage}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-6 border-t border-[#DCE4F0]">
                <h3 className="text-[22px] font-bold text-[#182B49] mb-6">
                  Checkpoint Timeline
                </h3>
                <div className="relative pl-8 space-y-5">
                  <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-[#DCE4F0]" />
                  {[...(shipment.trackingHistory || [])].reverse().map((entry, idx) => {
                    const isDelivered = entry.status === 'Delivered';
                    const isDelayed =
                      entry.status === 'Delayed' || entry.status === 'Delivery Failed';
                    return (
                      <div key={`${entry.timestamp}-${idx}`} className="relative flex items-start gap-4">
                        <div
                          className={`absolute -left-8 mt-1 w-6 h-6 rounded-full border-2 flex items-center justify-center bg-white ${
                            isDelayed
                              ? 'border-[#E11D48] text-[#E11D48]'
                              : isDelivered
                              ? 'border-[#12B8A6] text-[#12B8A6]'
                              : 'border-[#2457E6] text-[#2457E6]'
                          }`}
                        >
                          {isDelivered ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <div className="flex-1 bg-[#F5F7FA] border border-[#DCE4F0] rounded-xl p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-base font-bold text-[#182B49]">
                              {entry.status}
                            </span>
                            <span className="text-sm text-[#63738A] tabular-nums">
                              {entry.timestamp}
                            </span>
                          </div>
                          {entry.note && (
                            <p className="text-[15px] text-[#63738A] mt-1">{entry.note}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
