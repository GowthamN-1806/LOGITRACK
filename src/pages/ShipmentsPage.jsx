import React, { useState, useMemo } from 'react';
import { Plus, Search, Eye, Trash2, MapPin, AlertTriangle, Package, Truck, Clock, LayoutGrid, List } from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyStateIllustration } from '../components/ui/LogisticsVisuals';
import { VehicleVisual } from '../components/ui/VehicleVisual';

const SHIPMENT_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Ready for Shipment',
  'Dispatched',
  'In Transit',
  'At Hub',
  'Out for Delivery',
  'Delivered',
  'Delayed',
  'Delivery Failed',
  'Cancelled',
  'Return Requested',
  'Returned',
];

const EMPTY_FORM = {
  orderId: '',
  customerName: '',
  origin: '',
  destination: '',
  transportMode: 'Road',
  quantity: 1,
  weightKg: 100,
  expectedDeliveryDate: '',
  status: 'Ready for Shipment',
};

export function ShipmentsPage({ onTrackShipment }) {
  const {
    shipments,
    orders,
    vehicles,
    drivers,
    addShipment,
    updateShipmentStatus,
    deleteShipment,
  } = useLogistics();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewMode, setViewMode] = useState('cards');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewingShipment, setViewingShipment] = useState(null);
  const [statusModal, setStatusModal] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filteredShipments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shipments.filter((s) => {
      const matchesStatus = statusFilter === 'All' || s.status === statusFilter;
      const matchesQuery =
        !q ||
        s.id.toLowerCase().includes(q) ||
        (s.trackingId || '').toLowerCase().includes(q) ||
        (s.orderId || '').toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [shipments, search, statusFilter]);

  const getDriverName = (id) => drivers.find((d) => d.id === id)?.name || 'Unassigned';
  const getVehicleLabel = (id) => vehicles.find((v) => v.id === id)?.regNumber || 'Unassigned';

  const openCreate = () => {
    const defaultExp = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
    setForm({ ...EMPTY_FORM, expectedDeliveryDate: defaultExp });
    setError('');
    setModalOpen(true);
  };

  const handleOrderSelect = (orderId) => {
    const ord = orders.find((o) => o.id === orderId);
    if (!ord) {
      setForm((prev) => ({ ...prev, orderId }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      orderId: ord.id,
      customerName: ord.customerName,
      origin: ord.pickupLocation,
      destination: ord.deliveryAddress,
      quantity: ord.quantity,
      weightKg: ord.weightKg || ord.quantity * 5,
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.customerName.trim() || !form.origin.trim() || !form.destination.trim()) {
      setError('Customer, origin, and destination are required.');
      return;
    }
    const res = await addShipment(form);
    if (res.ok) setModalOpen(false);
    else setError(res.error || 'Failed to create shipment');
  };

  const openStatusModal = (s, nextStatus) => {
    setStatusModal({
      shipment: s,
      nextStatus: nextStatus || s.status,
      note: '',
      delayReason: s.delayReason || '',
      revisedEta: s.expectedDeliveryDate || '',
    });
  };

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    if (!statusModal) return;
    const res = await updateShipmentStatus(statusModal.shipment.id, statusModal.nextStatus, {
      note: statusModal.note,
      delayReason: statusModal.delayReason,
      revisedEta: statusModal.revisedEta,
    });
    if (res.ok) setStatusModal(null);
  };

  return (
    <div className="space-y-6">
      {/* Shipment Summary Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Total Shipments', value: shipments.length, icon: Package, accent: 'text-[#2457E6] bg-[#E9F0FF]' },
          { label: 'Awaiting Dispatch', value: shipments.filter((s) => ['Pending', 'Confirmed', 'Processing', 'Ready for Shipment'].includes(s.status)).length, icon: Clock, accent: 'text-[#D96B18] bg-[#FF9B55]/20' },
          { label: 'Active Transit', value: shipments.filter((s) => ['Dispatched', 'In Transit', 'At Hub', 'Out for Delivery'].includes(s.status)).length, icon: Truck, accent: 'text-[#2457E6] bg-[#E9F0FF]' },
          { label: 'Delayed / Failed', value: shipments.filter((s) => ['Delayed', 'Delivery Failed'].includes(s.status)).length, icon: AlertTriangle, accent: 'text-[#BE123C] bg-[#FEE2E2]' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white border border-[#DCE4F0] rounded-2xl p-5 flex items-center justify-between shadow-xs">
              <div>
                <p className="text-xs sm:text-sm font-semibold text-[#63738A]">{c.label}</p>
                <p className="text-3xl font-extrabold text-[#182B49] mt-1.5 tabular-nums">{c.value}</p>
              </div>
              <div className={`p-3 rounded-2xl ${c.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#DCE4F0] rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-5 h-5 text-[#63738A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SHP-..., TRK-..., order..."
              className="w-full min-h-[48px] pl-11 pr-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] placeholder-[#63738A]/70 focus:outline-none focus:bg-white focus:border-[#2457E6]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] font-medium focus:outline-none focus:bg-white focus:border-[#2457E6]"
          >
            <option value="All">All Statuses</option>
            {SHIPMENT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="inline-flex rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] p-1">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`p-2.5 rounded-lg cursor-pointer transition-colors ${
                viewMode === 'cards' ? 'bg-white text-[#2457E6] shadow-xs' : 'text-[#63738A]'
              }`}
              title="Card view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-2.5 rounded-lg cursor-pointer transition-colors ${
                viewMode === 'table' ? 'bg-white text-[#2457E6] shadow-xs' : 'text-[#63738A]'
              }`}
              title="Table view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="min-h-[48px] px-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#2457E6] text-white text-[15px] font-bold hover:bg-[#1D48C4] cursor-pointer shadow-sm shadow-[#2457E6]/25"
          >
            <Plus className="w-5 h-5" /> New / Split Shipment
          </button>
        </div>
      </div>

      {/* Cards or Table */}
      {filteredShipments.length === 0 ? (
        <div className="bg-white border border-[#DCE4F0] rounded-2xl shadow-xs">
          <EmptyStateIllustration
            title="No shipments found"
            description="Create a new shipment or adjust your filter criteria."
          />
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredShipments.map((s) => (
            <div
              key={s.id}
              className="bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs hover:border-[#2457E6]/40 transition-colors flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <VehicleVisual transportMode={s.transportMode || 'Road'} size="lg" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-extrabold text-[#2457E6]">{s.id}</span>
                      <span className="text-xs font-mono font-semibold text-[#63738A] bg-[#F5F7FA] px-2 py-0.5 rounded">
                        {s.trackingId}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#182B49] mt-0.5">{s.customerName}</p>
                    <p className="text-xs text-[#63738A]">Order: {s.orderId || 'Direct'}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openStatusModal(s, s.status)}
                  className="cursor-pointer hover:opacity-85"
                  title="Update status / exception / ETA"
                >
                  <StatusBadge status={s.status} />
                </button>
              </div>

              <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs font-semibold text-[#63738A]">Route Corridor</div>
                  <div className="font-bold text-[#182B49] mt-0.5 truncate">
                    {s.origin} → {s.destination}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#63738A]">Expected Delivery</div>
                  <div className="font-bold text-[#182B49] mt-0.5 tabular-nums">
                    {s.expectedDeliveryDate}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#63738A]">Assigned Vehicle</div>
                  <div className="font-medium text-[#182B49] mt-0.5">
                    {getVehicleLabel(s.vehicleId)}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#63738A]">Assigned Driver</div>
                  <div className="font-medium text-[#182B49] mt-0.5">
                    {getDriverName(s.driverId)}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#DCE4F0] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onTrackShipment(s.id)}
                  className="min-h-[42px] px-4 inline-flex items-center gap-1.5 rounded-xl bg-[#E9F0FF] text-[#2457E6] text-sm font-bold hover:bg-[#2457E6] hover:text-white transition-colors cursor-pointer"
                >
                  <MapPin className="w-4 h-4" /> Track Journey
                </button>

                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openStatusModal(s, 'Delayed')}
                    className="p-2.5 rounded-xl text-[#D96B18] bg-[#FFF4EB] hover:bg-[#FFE2C8] cursor-pointer"
                    title="Report delay / revise ETA"
                  >
                    <AlertTriangle className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewingShipment(s)}
                    className="p-2.5 rounded-xl text-[#63738A] bg-[#F5F7FA] hover:text-[#182B49] cursor-pointer"
                    title="View details"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(s)}
                    className="p-2.5 rounded-xl text-[#BE123C] bg-[#FEE2E2] hover:bg-[#FECDD3] cursor-pointer"
                    title="Delete shipment"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
      <div className="bg-white border border-[#DCE4F0] rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DCE4F0] bg-[#F5F7FA] text-xs uppercase tracking-wider text-[#63738A]">
                  <th className="py-4 px-4 font-bold">Shipment / Tracking</th>
                  <th className="py-4 px-4 font-bold">Order</th>
                  <th className="py-4 px-4 font-bold">Customer & Route</th>
                  <th className="py-4 px-4 font-bold">Mode / Fleet</th>
                  <th className="py-4 px-4 font-bold">ETA</th>
                  <th className="py-4 px-4 font-bold">Status</th>
                  <th className="py-4 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4F0] text-[15px]">
                {filteredShipments.map((s) => (
                  <tr key={s.id} className="hover:bg-[#E9F0FF]/35 transition-colors">
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="font-bold text-[#2457E6]">{s.id}</div>
                      <div className="text-xs font-mono text-[#63738A]">{s.trackingId}</div>
                    </td>
                    <td className="py-4 px-4 text-[#63738A] whitespace-nowrap">
                      {s.orderId || '—'}
                    </td>
                    <td className="py-4 px-4">
                      <div className="text-[#182B49] font-semibold">{s.customerName}</div>
                      <div className="text-sm text-[#63738A] whitespace-nowrap">
                        {s.origin} → {s.destination}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-sm whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <VehicleVisual transportMode={s.transportMode || 'Road'} />
                        <div>
                          <div className="font-semibold text-[#182B49]">
                            {s.transportMode || 'Road'} · {getVehicleLabel(s.vehicleId)}
                          </div>
                          <div className="text-[#63738A]">{getDriverName(s.driverId)}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-[#182B49] tabular-nums whitespace-nowrap">
                      {s.expectedDeliveryDate}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openStatusModal(s, s.status)}
                        className="cursor-pointer hover:opacity-85"
                        title="Update status / exception / ETA"
                      >
                        <StatusBadge status={s.status} />
                      </button>
                    </td>
                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openStatusModal(s, 'Delayed')}
                          className="p-2.5 rounded-xl text-[#D96B18] hover:bg-[#FF9B55]/15 cursor-pointer"
                          title="Report delay / revise ETA"
                        >
                          <AlertTriangle className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onTrackShipment(s.id)}
                          className="p-2.5 rounded-xl text-[#2457E6] hover:bg-[#E9F0FF] cursor-pointer"
                          title="Track shipment"
                        >
                          <MapPin className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewingShipment(s)}
                          className="p-2.5 rounded-xl text-[#63738A] hover:text-[#182B49] hover:bg-[#F5F7FA] cursor-pointer"
                          title="View details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(s)}
                          className="p-2.5 rounded-xl text-[#63738A] hover:text-[#BE123C] hover:bg-[#FEE2E2] cursor-pointer"
                          title="Delete shipment"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
      </div>
      )}

      {/* Create / Split Shipment Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create or Split Shipment"
        subtitle="Generate an additional shipment against an order or a direct consignment"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {error && (
            <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FDA4AF] text-sm font-medium text-[#BE123C]">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Associated Order (supports multi-shipment split)
              </label>
              <select
                value={form.orderId}
                onChange={(e) => handleOrderSelect(e.target.value)}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              >
                <option value="">-- Direct Shipment --</option>
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.id} — {o.customerName} ({o.productName}, Qty {o.quantity})
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Customer Name *
              </label>
              <input
                type="text"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">Origin *</label>
              <input
                type="text"
                value={form.origin}
                onChange={(e) => setForm({ ...form, origin: e.target.value })}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Destination *
              </label>
              <input
                type="text"
                value={form.destination}
                onChange={(e) => setForm({ ...form, destination: e.target.value })}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Transport Mode
              </label>
              <select
                value={form.transportMode}
                onChange={(e) => setForm({ ...form, transportMode: e.target.value })}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              >
                <option value="Road">Road</option>
                <option value="Rail">Rail</option>
                <option value="Air">Air</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Weight (kg)
              </label>
              <input
                type="number"
                min="1"
                value={form.weightKg}
                onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-5 border-t border-[#DCE4F0]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[48px] px-5 text-[15px] font-semibold rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[48px] px-6 text-[15px] font-bold rounded-xl bg-[#2457E6] text-white hover:bg-[#1D48C4] cursor-pointer"
            >
              Create Shipment
            </button>
          </div>
        </form>
      </Modal>

      {/* Update Status / Exception / Revised ETA Modal */}
      <Modal
        isOpen={Boolean(statusModal)}
        onClose={() => setStatusModal(null)}
        title={statusModal ? `Update ${statusModal.shipment.id}` : ''}
        subtitle="Valid transitions, delay reasons, and revised ETA"
      >
        {statusModal && (
          <form onSubmit={handleStatusSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                New Status
              </label>
              <select
                value={statusModal.nextStatus}
                onChange={(e) =>
                  setStatusModal({ ...statusModal, nextStatus: e.target.value })
                }
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              >
                {SHIPMENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {['Delayed', 'Delivery Failed'].includes(statusModal.nextStatus) && (
              <>
                <div>
                  <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                    Delay / Exception Reason *
                  </label>
                  <input
                    type="text"
                    value={statusModal.delayReason}
                    onChange={(e) =>
                      setStatusModal({ ...statusModal, delayReason: e.target.value })
                    }
                    placeholder="e.g. Heavy rain diversion / Consignee unavailable"
                    required
                    className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                    Revised ETA
                  </label>
                  <input
                    type="date"
                    value={statusModal.revisedEta}
                    onChange={(e) =>
                      setStatusModal({ ...statusModal, revisedEta: e.target.value })
                    }
                    className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Checkpoint Note
              </label>
              <input
                type="text"
                value={statusModal.note}
                onChange={(e) => setStatusModal({ ...statusModal, note: e.target.value })}
                placeholder="e.g. Arrived at Bengaluru Hub"
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[#DCE4F0]">
              <button
                type="button"
                onClick={() => setStatusModal(null)}
                className="min-h-[48px] px-5 text-[15px] font-semibold rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[48px] px-6 text-[15px] font-bold rounded-xl bg-[#2457E6] text-white hover:bg-[#1D48C4] cursor-pointer"
              >
                Update Shipment
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* View Modal */}
      <Modal
        isOpen={Boolean(viewingShipment)}
        onClose={() => setViewingShipment(null)}
        title={viewingShipment ? `Shipment ${viewingShipment.id}` : ''}
        subtitle={viewingShipment ? `Tracking ID: ${viewingShipment.trackingId}` : ''}
      >
        {viewingShipment && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0]">
                <div className="text-xs font-semibold text-[#63738A]">Customer</div>
                <div className="text-base font-bold text-[#182B49] mt-1">
                  {viewingShipment.customerName}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0]">
                <div className="text-xs font-semibold text-[#63738A]">Mode & Weight</div>
                <div className="text-base font-bold text-[#182B49] mt-1">
                  {viewingShipment.transportMode} · {viewingShipment.weightKg} kg
                </div>
              </div>
            </div>
            {viewingShipment.delayReason && (
              <div className="p-4 rounded-xl bg-[#FEE2E2] border border-[#FDA4AF] text-[#BE123C] font-medium">
                Delay Reason: {viewingShipment.delayReason}
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteShipment(deleteTarget.id)}
        title="Delete Shipment"
        message={`Delete shipment ${deleteTarget?.id}?`}
      />
    </div>
  );
}
