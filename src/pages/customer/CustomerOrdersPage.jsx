import React, { useState, useMemo } from 'react';
import {
  Eye,
  MapPin,
  XCircle,
  RotateCcw,
  CheckCircle2,
  Search,
  ShoppingBag,
  Truck,
  Clock,
} from 'lucide-react';
import { useLogistics } from '../../context/LogisticsContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';
import { EmptyStateIllustration } from '../../components/ui/LogisticsVisuals';
import { ProductThumbnail } from '../../components/ui/ProductThumbnail';

const PRE_DISPATCH = ['Pending', 'Confirmed', 'Processing', 'Ready for Shipment'];
const POST_DISPATCH = [
  'Dispatched',
  'In Transit',
  'At Hub',
  'Out for Delivery',
  'Delayed',
  'Delivery Failed',
  'Delivered',
];
const JOURNEY_STEPS = ['Confirmed', 'Packed', 'Dispatched', 'In Transit', 'Delivered'];

function getJourneyIndex(order, shipments) {
  if (order.status === 'Delivered') return 4;
  const s = shipments[0];
  const st = s?.status || order.status;
  if (['In Transit', 'At Hub', 'Out for Delivery', 'Delayed'].includes(st)) return 3;
  if (st === 'Dispatched') return 2;
  if (['Processing', 'Ready for Shipment'].includes(st) || order.warehouseStatus === 'Packed') return 1;
  if (st === 'Confirmed' || order.warehouseStatus === 'Reserved') return 0;
  return -1;
}

export function CustomerOrdersPage({ onTrackShipment }) {
  const { orders, shipments, cancelOrReturnOrder, confirmDelivery } = useLogistics();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewingOrder, setViewingOrder] = useState(null);
  const [actionOrder, setActionOrder] = useState(null);
  const [reason, setReason] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = statusFilter === 'All' || o.status === statusFilter;
      const matchQ =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.productName.toLowerCase().includes(q) ||
        o.sellerName.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [orders, search, statusFilter]);

  const metrics = useMemo(() => {
    const active = orders.filter((o) =>
      [...PRE_DISPATCH, 'Dispatched', 'In Transit', 'At Hub', 'Out for Delivery'].includes(
        o.status
      )
    ).length;
    const delivered = orders.filter((o) => o.status === 'Delivered').length;
    const returnsCancelled = orders.filter((o) =>
      ['Cancelled', 'Return Requested', 'Returned'].includes(o.status)
    ).length;
    return { total: orders.length, active, delivered, returnsCancelled };
  }, [orders]);

  const getOrderShipments = (orderId) => shipments.filter((s) => s.orderId === orderId);

  const handleCancelOrReturn = async (e) => {
    e.preventDefault();
    if (!actionOrder) return;
    await cancelOrReturnOrder(
      actionOrder.order.id,
      reason.trim() ||
        (actionOrder.mode === 'cancel'
          ? 'Cancelled by customer'
          : 'Return requested by customer'),
      actionOrder.mode
    );
    setActionOrder(null);
    setReason('');
  };

  const summaryCards = [
    { label: 'Total Orders', value: metrics.total, icon: ShoppingBag, accent: 'text-[#2457E6] bg-[#E9F0FF]' },
    { label: 'Active & In Transit', value: metrics.active, icon: Truck, accent: 'text-[#2457E6] bg-[#E9F0FF]' },
    { label: 'Delivered', value: metrics.delivered, icon: CheckCircle2, accent: 'text-[#0D8A7C] bg-[#12B8A6]/15' },
    { label: 'Cancelled / Returns', value: metrics.returnsCancelled, icon: Clock, accent: 'text-[#D96B18] bg-[#FF9B55]/20' },
  ];

  return (
    <div className="space-y-6">
      {/* Order Summary Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {summaryCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white border border-[#DCE4F0] rounded-2xl p-5 flex items-center justify-between shadow-xs"
            >
              <div>
                <p className="text-xs sm:text-sm font-semibold text-[#63738A]">{c.label}</p>
                <p className="text-3xl font-extrabold text-[#182B49] mt-1.5 tabular-nums">
                  {c.value}
                </p>
              </div>
              <div className={`p-3 rounded-2xl ${c.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-[#DCE4F0] rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-5 h-5 text-[#63738A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Order ID, product, or seller..."
            className="w-full min-h-[48px] pl-11 pr-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] focus:outline-none focus:bg-white focus:border-[#2457E6]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] font-medium"
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Confirmed">Confirmed</option>
          <option value="In Transit">In Transit</option>
          <option value="Delivered">Delivered</option>
          <option value="Delayed">Delayed</option>
          <option value="Cancelled">Cancelled</option>
          <option value="Return Requested">Return Requested</option>
        </select>
      </div>

      {/* Visual Customer Order Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE4F0] rounded-2xl shadow-xs">
          <EmptyStateIllustration
            title="No orders found"
            description="Adjust your search or visit Browse Products to place an order."
          />
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((o) => {
            const orderShipments = getOrderShipments(o.id);
            const canCancel = PRE_DISPATCH.includes(o.status);
            const canReturn = POST_DISPATCH.includes(o.status);
            const canConfirmReceipt =
              !o.deliveryConfirmedByCustomer &&
              orderShipments.some((s) =>
                ['In Transit', 'Out for Delivery', 'Delivered'].includes(s.status)
              );
            const jIdx = getJourneyIndex(o, orderShipments);

            return (
              <div
                key={o.id}
                className="bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs hover:border-[#2457E6]/35 transition-colors space-y-5"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    <ProductThumbnail name={o.productName} size="lg" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-sm font-extrabold text-[#2457E6] bg-[#E9F0FF] px-3 py-0.5 rounded-full">
                          {o.id}
                        </span>
                        <span className="text-xs font-medium text-[#63738A] tabular-nums">
                          {o.orderDate}
                        </span>
                        <StatusBadge status={o.status} />
                        {o.deliveryConfirmedByCustomer && (
                          <span className="text-xs font-bold text-[#0D8A7C] bg-[#E6FAF7] px-2.5 py-0.5 rounded-full">
                            Receipt Confirmed
                          </span>
                        )}
                      </div>
                      <h3 className="text-xl font-bold text-[#182B49] mt-2 truncate">
                        {o.productName}
                      </h3>
                      <p className="text-sm text-[#63738A] mt-0.5">
                        Seller: <strong className="text-[#182B49]">{o.sellerName}</strong> ·{' '}
                        {o.deliveryAddress}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 shrink-0">
                    <div className="lg:text-right">
                      <div className="text-2xl font-extrabold text-[#182B49] tabular-nums">
                        ₹{Number(o.totalAmount || 0).toLocaleString('en-IN')}
                      </div>
                      <div className="text-xs text-[#63738A]">
                        Qty {o.quantity}
                        {orderShipments[0]?.expectedDeliveryDate &&
                          ` · ETA ${orderShipments[0].expectedDeliveryDate}`}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setViewingOrder(o)}
                        className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] text-sm font-bold hover:bg-[#E9F0FF] cursor-pointer"
                      >
                        <Eye className="w-4 h-4" /> Details
                      </button>

                      {orderShipments.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => onTrackShipment(s.id)}
                          className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded-xl bg-[#E9F0FF] text-[#2457E6] text-sm font-bold hover:bg-[#2457E6] hover:text-white transition-colors cursor-pointer"
                        >
                          <MapPin className="w-4 h-4" /> Track {s.trackingId}
                        </button>
                      ))}

                      {canConfirmReceipt && (
                        <button
                          type="button"
                          onClick={() => confirmDelivery(o.id)}
                          className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded-xl bg-[#12B8A6] text-white text-sm font-bold hover:bg-[#0D9488] cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" /> Confirm Receipt
                        </button>
                      )}

                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => {
                            setActionOrder({ order: o, mode: 'cancel' });
                            setReason('');
                          }}
                          className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded-xl bg-[#FEE2E2] text-[#BE123C] text-sm font-bold hover:bg-[#FECDD3] cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" /> Cancel
                        </button>
                      )}

                      {canReturn && (
                        <button
                          type="button"
                          onClick={() => {
                            setActionOrder({ order: o, mode: 'return' });
                            setReason('');
                          }}
                          className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded-xl bg-[#FF9B55]/20 text-[#B95006] text-sm font-bold hover:bg-[#FF9B55]/30 cursor-pointer"
                        >
                          <RotateCcw className="w-4 h-4" /> Return
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Delivery Progress Strip */}
                {o.status !== 'Cancelled' && (
                  <div className="pt-4 border-t border-[#DCE4F0] grid grid-cols-5 gap-2.5">
                    {JOURNEY_STEPS.map((st, idx) => {
                      const done = jIdx >= idx;
                      return (
                        <div key={st} className="space-y-1.5">
                          <div
                            className={`h-2 rounded-full ${
                              done
                                ? idx === 4
                                  ? 'bg-[#12B8A6]'
                                  : 'bg-[#2457E6]'
                                : 'bg-[#E2E8F0]'
                            }`}
                          />
                          <div className="text-xs font-semibold text-[#63738A] truncate">{st}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Order Details Modal */}
      <Modal
        isOpen={Boolean(viewingOrder)}
        onClose={() => setViewingOrder(null)}
        title={viewingOrder ? `Order ${viewingOrder.id}` : ''}
        subtitle={viewingOrder ? `Seller: ${viewingOrder.sellerName}` : ''}
      >
        {viewingOrder && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0]">
                <div className="text-xs font-semibold text-[#63738A]">Product</div>
                <div className="text-base font-bold text-[#182B49] mt-1">
                  {viewingOrder.productName} (×{viewingOrder.quantity})
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0]">
                <div className="text-xs font-semibold text-[#63738A]">Order Status</div>
                <div className="mt-1.5">
                  <StatusBadge status={viewingOrder.status} />
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0]">
                <div className="text-xs font-semibold text-[#63738A]">Pickup Hub</div>
                <div className="text-base font-medium text-[#182B49] mt-1">
                  {viewingOrder.pickupLocation}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0]">
                <div className="text-xs font-semibold text-[#63738A]">Delivery Address</div>
                <div className="text-base font-medium text-[#182B49] mt-1">
                  {viewingOrder.deliveryAddress}
                </div>
              </div>
            </div>

            {getOrderShipments(viewingOrder.id).map((s) => (
              <div
                key={s.id}
                className="p-4 rounded-xl bg-[#E9F0FF]/60 border border-[#DCE4F0] flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-[#2457E6]">
                    {s.id} · {s.trackingId}
                  </div>
                  <div className="text-[#63738A] mt-0.5">
                    {s.transportMode} · ETA {s.expectedDeliveryDate}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setViewingOrder(null);
                    onTrackShipment(s.id);
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-[#2457E6] text-white font-bold cursor-pointer"
                >
                  Track
                </button>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Cancel / Return Modal */}
      <Modal
        isOpen={Boolean(actionOrder)}
        onClose={() => setActionOrder(null)}
        title={
          actionOrder?.mode === 'cancel'
            ? `Cancel Order ${actionOrder?.order.id}`
            : `Request Return for ${actionOrder?.order.id}`
        }
        subtitle={
          actionOrder?.mode === 'cancel'
            ? 'Pre-dispatch cancellation will release reserved warehouse stock.'
            : 'Delivered/dispatched orders require a return approval workflow.'
        }
      >
        <form onSubmit={handleCancelOrReturn} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">Reason *</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                actionOrder?.mode === 'cancel'
                  ? 'e.g. Schedule changed'
                  : 'e.g. Damaged packaging / wrong spec'
              }
              required
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-[#DCE4F0]">
            <button
              type="button"
              onClick={() => setActionOrder(null)}
              className="min-h-[48px] px-5 text-[15px] font-semibold rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] cursor-pointer"
            >
              Keep Order
            </button>
            <button
              type="submit"
              className="min-h-[48px] px-6 text-[15px] font-bold rounded-xl bg-[#E11D48] text-white cursor-pointer"
            >
              {actionOrder?.mode === 'cancel' ? 'Confirm Cancellation' : 'Submit Return Request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
