import React, { useState, useMemo } from 'react';
import {
  Check,
  X,
  PackageCheck,
  MapPin,
  RotateCcw,
  Search,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useLogistics } from '../../context/LogisticsContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyStateIllustration } from '../../components/ui/LogisticsVisuals';
import { ProductThumbnail } from '../../components/ui/ProductThumbnail';

const FULFILLMENT_STEPS = ['Confirmed', 'Picked', 'Packed', 'Delivered'];

function getOrderStepIndex(order) {
  if (order.status === 'Delivered') return 3;
  if (['Ready for Shipment', 'Dispatched', 'In Transit', 'At Hub', 'Out for Delivery'].includes(order.status) || order.warehouseStatus === 'Packed') return 2;
  if (order.status === 'Processing' || order.warehouseStatus === 'Picked') return 1;
  if (order.status === 'Confirmed' || order.warehouseStatus === 'Reserved') return 0;
  return -1;
}

export function SellerOrdersPage({ onTrackShipment }) {
  const { orders, shipments, decideOrder, processWarehouseOrder, approveReturn } = useLogistics();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = statusFilter === 'All' || o.status === statusFilter;
      const matchQ =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.productName.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [orders, search, statusFilter]);

  const metrics = useMemo(() => {
    const pending = orders.filter((o) => o.status === 'Pending').length;
    const inFulfillment = orders.filter((o) =>
      ['Confirmed', 'Processing', 'Ready for Shipment', 'Dispatched', 'In Transit'].includes(
        o.status
      )
    ).length;
    const delivered = orders.filter((o) => o.status === 'Delivered').length;
    const returns = orders.filter((o) =>
      ['Return Requested', 'Returned'].includes(o.status)
    ).length;
    return { pending, inFulfillment, delivered, returns };
  }, [orders]);

  const getOrderShipments = (orderId) => shipments.filter((s) => s.orderId === orderId);

  const summaryCards = [
    { label: 'Pending Action', value: metrics.pending, icon: Clock, accent: 'text-[#D96B18] bg-[#FF9B55]/20' },
    { label: 'In Fulfillment', value: metrics.inFulfillment, icon: PackageCheck, accent: 'text-[#2457E6] bg-[#E9F0FF]' },
    { label: 'Delivered', value: metrics.delivered, icon: CheckCircle2, accent: 'text-[#0D8A7C] bg-[#12B8A6]/15' },
    { label: 'Returns', value: metrics.returns, icon: AlertTriangle, accent: 'text-[#BE123C] bg-[#FEE2E2]' },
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#DCE4F0] rounded-2xl p-5 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-5 h-5 text-[#63738A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Order ID, customer, or product..."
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
          <option value="Processing">Processing</option>
          <option value="Ready for Shipment">Ready for Shipment</option>
          <option value="Dispatched">Dispatched</option>
          <option value="In Transit">In Transit</option>
          <option value="Delivered">Delivered</option>
          <option value="Return Requested">Return Requested</option>
          <option value="Returned">Returned</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {/* Visual Order Fulfillment Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE4F0] rounded-2xl shadow-xs">
          <EmptyStateIllustration
            title="No orders match this filter"
            description="Adjust your search or status filter to view seller orders."
          />
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((o) => {
            const orderShipments = getOrderShipments(o.id);
            const stepIdx = getOrderStepIndex(o);
            const isCancelled = o.status === 'Cancelled';

            return (
              <div
                key={o.id}
                className="bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs hover:border-[#2457E6]/35 transition-colors space-y-5"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Product + Order Info */}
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
                        <StatusBadge status={o.warehouseStatus || 'Unreserved'} />
                      </div>
                      <h3 className="text-xl font-bold text-[#182B49] mt-2 truncate">
                        {o.productName}
                      </h3>
                      <p className="text-sm text-[#63738A] mt-0.5">
                        Customer: <strong className="text-[#182B49]">{o.customerName}</strong> ·{' '}
                        {o.deliveryAddress}
                      </p>
                    </div>
                  </div>

                  {/* Amount & Actions */}
                  <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 shrink-0">
                    <div className="lg:text-right">
                      <div className="text-2xl font-extrabold text-[#182B49] tabular-nums">
                        ₹{Number(o.totalAmount || 0).toLocaleString('en-IN')}
                      </div>
                      <div className="text-xs text-[#63738A]">{o.quantity} units</div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {o.status === 'Pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => decideOrder(o.id, 'confirm')}
                            className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded-xl bg-[#12B8A6] text-white text-sm font-bold hover:bg-[#0D9488] cursor-pointer"
                          >
                            <Check className="w-4 h-4" /> Confirm Order
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              decideOrder(o.id, 'reject', 'Out of stock / Seller rejected')
                            }
                            className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded-xl bg-[#FEE2E2] text-[#BE123C] text-sm font-bold hover:bg-[#FECDD3] cursor-pointer"
                          >
                            <X className="w-4 h-4" /> Reject
                          </button>
                        </>
                      )}

                      {o.status === 'Confirmed' && (
                        <button
                          type="button"
                          onClick={() => processWarehouseOrder(o.id, 'pick')}
                          className="min-h-[44px] px-5 inline-flex items-center gap-1.5 rounded-xl bg-[#2457E6] text-white text-sm font-bold hover:bg-[#1D48C4] cursor-pointer"
                        >
                          <PackageCheck className="w-4 h-4" /> Pick Stock
                        </button>
                      )}

                      {o.status === 'Processing' && (
                        <button
                          type="button"
                          onClick={() => processWarehouseOrder(o.id, 'pack')}
                          className="min-h-[44px] px-5 inline-flex items-center gap-1.5 rounded-xl bg-[#12B8A6] text-white text-sm font-bold hover:bg-[#0D9488] cursor-pointer"
                        >
                          <PackageCheck className="w-4 h-4" /> Pack & Generate Shipment
                        </button>
                      )}

                      {o.status === 'Return Requested' && (
                        <button
                          type="button"
                          onClick={() => approveReturn(o.id)}
                          className="min-h-[44px] px-5 inline-flex items-center gap-1.5 rounded-xl bg-[#FF9B55] text-[#182B49] text-sm font-bold hover:bg-[#f58a3e] cursor-pointer"
                        >
                          <RotateCcw className="w-4 h-4" /> Approve Return
                        </button>
                      )}

                      {orderShipments.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => onTrackShipment(s.id)}
                          className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded-xl bg-[#E9F0FF] text-[#2457E6] text-sm font-bold hover:bg-[#2457E6] hover:text-white transition-colors cursor-pointer"
                        >
                          <MapPin className="w-4 h-4" /> Track {s.id}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Order Progress Bar */}
                {!isCancelled && (
                  <div className="pt-4 border-t border-[#DCE4F0] grid grid-cols-4 gap-3">
                    {FULFILLMENT_STEPS.map((st, idx) => {
                      const done = stepIdx >= idx;
                      return (
                        <div key={st} className="space-y-1.5">
                          <div
                            className={`h-2 rounded-full ${
                              done
                                ? idx === 3
                                  ? 'bg-[#12B8A6]'
                                  : 'bg-[#2457E6]'
                                : 'bg-[#E2E8F0]'
                            }`}
                          />
                          <div className="text-xs font-semibold text-[#63738A]">{st}</div>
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
    </div>
  );
}
