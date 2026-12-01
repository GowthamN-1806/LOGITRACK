import React, { useState, useMemo } from 'react';
import { Send, CheckCircle2, RotateCcw, AlertCircle, RefreshCw } from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { RouteCorridorVisual } from '../components/ui/LogisticsVisuals';
import { VehicleVisual } from '../components/ui/VehicleVisual';

const TRANSPORT_MODES = ['Road', 'Rail', 'Air'];
const MODE_DAYS = { Air: 1, Rail: 2, Road: 3 };

export function DispatchPage() {
  const {
    shipments,
    drivers,
    vehicles,
    dispatches,
    assignDispatch,
    reassignDispatch,
    releaseDispatch,
  } = useLogistics();

  const [shipmentId, setShipmentId] = useState('');
  const [transportMode, setTransportMode] = useState('Road');
  const [estimatedTransitDays, setEstimatedTransitDays] = useState(3);
  const [driverId, setDriverId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const [reassignTarget, setReassignTarget] = useState(null);
  const [newDriverId, setNewDriverId] = useState('');
  const [newVehicleId, setNewVehicleId] = useState('');
  const [reassignReason, setReassignReason] = useState('');

  const eligibleShipments = useMemo(() => {
    const activeShipmentIds = new Set(
      dispatches.filter((d) => d.status === 'Active').map((d) => d.shipmentId)
    );
    return shipments.filter(
      (s) =>
        !['Delivered', 'Cancelled', 'Returned'].includes(s.status) &&
        !activeShipmentIds.has(s.id)
    );
  }, [shipments, dispatches]);

  const availableDrivers = useMemo(
    () => drivers.filter((d) => d.availability === 'Available'),
    [drivers]
  );

  const availableVehicles = useMemo(
    () => vehicles.filter((v) => v.availability === 'Available'),
    [vehicles]
  );

  const handleModeChange = (mode) => {
    setTransportMode(mode);
    setEstimatedTransitDays(MODE_DAYS[mode] || 3);
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!shipmentId || !driverId || !vehicleId) {
      setError('Please select a shipment, an available driver, and an available vehicle.');
      return;
    }
    setError('');
    const res = await assignDispatch({
      shipmentId,
      driverId,
      vehicleId,
      transportMode,
      estimatedTransitDays,
      notes,
    });
    if (res.ok) {
      setShipmentId('');
      setDriverId('');
      setVehicleId('');
      setNotes('');
    } else {
      setError(res.error || 'Dispatch failed');
    }
  };

  const handleReassignSubmit = async (e) => {
    e.preventDefault();
    if (!reassignTarget || !newDriverId || !newVehicleId) return;
    const res = await reassignDispatch(reassignTarget.id, {
      driverId: newDriverId,
      vehicleId: newVehicleId,
      reason: reassignReason.trim() || 'Delay / breakdown reassignment',
    });
    if (res.ok) {
      setReassignTarget(null);
      setNewDriverId('');
      setNewVehicleId('');
      setReassignReason('');
    }
  };

  const getDriver = (id) => drivers.find((d) => d.id === id);
  const getVehicle = (id) => vehicles.find((v) => v.id === id);
  const getShipment = (id) => shipments.find((s) => s.id === id);

  const selectedShipment = useMemo(
    () => shipments.find((s) => s.id === shipmentId) || null,
    [shipments, shipmentId]
  );

  return (
    <div className="space-y-6">
      {selectedShipment && (
        <RouteCorridorVisual
          origin={selectedShipment.origin}
          destination={selectedShipment.destination}
          transportMode={transportMode}
          status={selectedShipment.status}
        />
      )}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Left: Assignment Form */}
      <div className="xl:col-span-1 bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs h-fit">
        <div className="flex items-center gap-3 mb-5 pb-4 border-b border-[#DCE4F0]">
          <div className="p-2.5 rounded-xl bg-[#E9F0FF] text-[#2457E6]">
            <Send className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#182B49]">New Dispatch Assignment</h2>
            <p className="text-sm text-[#63738A]">Transport mode, capacity & fleet pairing</p>
          </div>
        </div>

        <form onSubmit={handleAssign} className="space-y-4">
          {error && (
            <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FDA4AF] text-sm font-medium text-[#BE123C] flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
              1. Select Shipment *
            </label>
            <select
              value={shipmentId}
              onChange={(e) => setShipmentId(e.target.value)}
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            >
              <option value="">-- Choose awaiting shipment --</option>
              {eligibleShipments.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} ({s.weightKg || 100} kg) — {s.origin} → {s.destination}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                2. Transport Mode
              </label>
              <select
                value={transportMode}
                onChange={(e) => handleModeChange(e.target.value)}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              >
                {TRANSPORT_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Transit Days (ETA)
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={estimatedTransitDays}
                onChange={(e) => setEstimatedTransitDays(e.target.value)}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
              3. Select Available Driver *
            </label>
            <select
              value={driverId}
              onChange={(e) => setDriverId(e.target.value)}
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            >
              <option value="">-- Choose available driver --</option>
              {availableDrivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
              4. Select Available Vehicle *
            </label>
            <select
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            >
              <option value="">-- Choose available vehicle --</option>
              {availableVehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.regNumber} · {v.transportMode} ({v.capacity})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
              Dispatch Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Priority express corridor"
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            />
          </div>

          <button
            type="submit"
            disabled={
              eligibleShipments.length === 0 ||
              availableDrivers.length === 0 ||
              availableVehicles.length === 0
            }
            className="w-full min-h-[50px] px-6 rounded-xl bg-[#2457E6] text-white text-[15px] font-bold hover:bg-[#1D48C4] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shadow-sm shadow-[#2457E6]/25"
          >
            Confirm & Dispatch
          </button>
        </form>
      </div>

      {/* Right: Dispatch Assignments Table */}
      <div className="xl:col-span-2 bg-white border border-[#DCE4F0] rounded-2xl shadow-xs overflow-hidden flex flex-col">
        <div className="px-6 py-5 border-b border-[#DCE4F0] flex items-center justify-between">
          <div>
            <h2 className="text-[22px] font-bold text-[#182B49]">Dispatch Assignments</h2>
            <p className="text-[15px] text-[#63738A] mt-0.5">
              {dispatches.filter((d) => d.status === 'Active').length} active assignments
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DCE4F0] bg-[#F5F7FA] text-xs uppercase tracking-wider text-[#63738A]">
                <th className="py-4 px-4 font-bold">Dispatch</th>
                <th className="py-4 px-4 font-bold">Shipment</th>
                <th className="py-4 px-4 font-bold">Mode</th>
                <th className="py-4 px-4 font-bold">Driver & Vehicle</th>
                <th className="py-4 px-4 font-bold">Status</th>
                <th className="py-4 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE4F0] text-[15px]">
              {dispatches.map((d) => {
                const drv = getDriver(d.driverId);
                const veh = getVehicle(d.vehicleId);
                const shp = getShipment(d.shipmentId);
                const isActive = d.status === 'Active';

                return (
                  <tr key={d.id} className="hover:bg-[#E9F0FF]/35 transition-colors">
                    <td className="py-4 px-4 font-bold text-[#2457E6] whitespace-nowrap">
                      <div>{d.id}</div>
                      <div className="text-xs text-[#63738A] font-normal tabular-nums">
                        {d.assignedAt}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-semibold text-[#182B49]">{d.shipmentId}</div>
                      {shp && (
                        <div className="text-sm text-[#63738A] whitespace-nowrap">
                          {shp.origin} → {shp.destination}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <VehicleVisual transportMode={d.transportMode || 'Road'} />
                        <StatusBadge status={d.transportMode || 'Road'} />
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-medium text-[#182B49] whitespace-nowrap">
                        {drv?.name || d.driverId}
                      </div>
                      <div className="text-sm text-[#63738A] whitespace-nowrap">
                        {veh?.regNumber || d.vehicleId}
                      </div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      {isActive ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => releaseDispatch(d.id, true)}
                            className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-xl bg-[#12B8A6] text-white text-xs font-bold hover:bg-[#0D9488] cursor-pointer"
                            title="Complete Delivery"
                          >
                            <CheckCircle2 className="w-4 h-4" /> Complete
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReassignTarget(d);
                              setNewDriverId('');
                              setNewVehicleId('');
                              setReassignReason('');
                            }}
                            className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-xl bg-[#FF9B55]/20 text-[#B95006] text-xs font-bold hover:bg-[#FF9B55]/30 cursor-pointer"
                            title="Reassign on delay/breakdown"
                          >
                            <RefreshCw className="w-4 h-4" /> Reassign
                          </button>
                          <button
                            type="button"
                            onClick={() => releaseDispatch(d.id, false)}
                            className="min-h-[40px] px-2.5 inline-flex items-center rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#63738A] hover:text-[#182B49] cursor-pointer"
                            title="Release Assignment"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-sm text-[#63738A]">{d.status}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reassign Fleet Modal */}
      <Modal
        isOpen={Boolean(reassignTarget)}
        onClose={() => setReassignTarget(null)}
        title={`Reassign Fleet for ${reassignTarget?.shipmentId || ''}`}
        subtitle="Releases current vehicle/driver and assigns replacement resources"
      >
        <form onSubmit={handleReassignSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
              Replacement Driver *
            </label>
            <select
              value={newDriverId}
              onChange={(e) => setNewDriverId(e.target.value)}
              required
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            >
              <option value="">-- Select available driver --</option>
              {availableDrivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.id})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
              Replacement Vehicle *
            </label>
            <select
              value={newVehicleId}
              onChange={(e) => setNewVehicleId(e.target.value)}
              required
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            >
              <option value="">-- Select available vehicle --</option>
              {availableVehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.regNumber} · {v.transportMode} ({v.capacity})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
              Reason for Reassignment
            </label>
            <input
              type="text"
              value={reassignReason}
              onChange={(e) => setReassignReason(e.target.value)}
              placeholder="e.g. Vehicle breakdown / route delay recovery"
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-[#DCE4F0]">
            <button
              type="button"
              onClick={() => setReassignTarget(null)}
              className="min-h-[48px] px-5 text-[15px] font-semibold rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[48px] px-6 text-[15px] font-bold rounded-xl bg-[#2457E6] text-white cursor-pointer"
            >
              Confirm Reassignment
            </button>
          </div>
        </form>
      </Modal>
    </div>
    </div>
  );
}
