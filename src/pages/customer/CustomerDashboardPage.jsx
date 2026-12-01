import React, { useState, useMemo } from 'react';
import {
  ShoppingBag,
  Truck,
  CheckCircle2,
  Bell,
  Search,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { useLogistics } from '../../context/LogisticsContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import {
  EmptyStateIllustration,
  ParcelDeliveryIllustration,
} from '../../components/ui/LogisticsVisuals';
import { ProductThumbnail } from '../../components/ui/ProductThumbnail';

export function CustomerDashboardPage({ onNavigate, onTrackShipment }) {
  const { user, orders, shipments, notifications } = useLogistics();
  const [trackInput, setTrackInput] = useState('');

  const stats = useMemo(() => {
    const activeShipments = shipments.filter((s) =>
      [
        'Ready for Shipment',
        'Dispatched',
        'In Transit',
        'At Hub',
        'Out for Delivery',
        'Delayed',
      ].includes(s.status)
    ).length;
    const delivered = orders.filter((o) => o.status === 'Delivered').length;
    const unreadAlerts = notifications.filter((n) => !n.read).length;
    return {
      totalOrders: orders.length,
      activeShipments,
      delivered,
      unreadAlerts,
    };
  }, [orders, shipments, notifications]);

  const handleQuickTrack = (e) => {
    e.preventDefault();
    if (!trackInput.trim()) return;
    onTrackShipment(trackInput.trim());
  };

  const kpis = [
    {
      label: 'My Orders',
      value: stats.totalOrders,
      icon: ShoppingBag,
      accent: 'text-[#2457E6] bg-[#E9F0FF]',
      sub: 'Total placed',
    },
    {
      label: 'Active Shipments',
      value: stats.activeShipments,
      icon: Truck,
      accent: 'text-[#2457E6] bg-[#E9F0FF]',
      sub: 'In fulfillment',
    },
    {
      label: 'Delivered',
      value: stats.delivered,
      icon: CheckCircle2,
      accent: 'text-[#0D8A7C] bg-[#12B8A6]/15',
      sub: 'Completed orders',
    },
    {
      label: 'Alerts',
      value: stats.unreadAlerts,
      icon: Bell,
      accent: 'text-[#D96B18] bg-[#FF9B55]/20',
      sub: 'Unread updates',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Delivery Banner with Courier Photograph */}
      <div className="relative rounded-3xl overflow-hidden bg-[#182B49] border border-[#DCE4F0] shadow-md">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/customer-login.jpg')" }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0F1E36]/95 via-[#182B49]/85 to-[#182B49]/55"
          aria-hidden="true"
        />
        <div className="relative z-10 p-7 sm:p-9 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <ParcelDeliveryIllustration />
            <div className="max-w-xl">
              <span className="inline-block text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-[#12B8A6]/25 text-[#5EEAD4] border border-[#12B8A6]/40 mb-3">
                Customer Delivery Hub
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Welcome, {user?.name}
              </h2>
              <p className="text-[15px] sm:text-base text-[#E9F0FF]/90 mt-2 leading-relaxed">
                Explore industrial products, track your active shipments with live ETAs, and confirm deliveries in one click.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('customer-catalog')}
            className="min-h-[48px] px-6 rounded-xl bg-[#2457E6] text-white text-[15px] font-bold hover:bg-[#1D48C4] inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 shadow-lg shadow-[#2457E6]/30"
          >
            <ShoppingBag className="w-4 h-4" /> Browse Products
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="bg-white border border-[#DCE4F0] rounded-2xl p-6 flex items-start justify-between shadow-xs"
            >
              <div>
                <p className="text-sm font-semibold text-[#63738A]">{k.label}</p>
                <p className="text-4xl font-extrabold text-[#182B49] mt-2 tabular-nums">
                  {k.value}
                </p>
                <p className="text-sm text-[#63738A] mt-2">{k.sub}</p>
              </div>
              <div className={`p-3.5 rounded-2xl ${k.accent}`}>
                <Icon className="w-6 h-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Track */}
      <div className="bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-bold text-[#182B49]">Track Your Package</h2>
          <p className="text-[15px] text-[#63738A] mt-0.5">
            Enter a Shipment ID (SHP-...) or Tracking ID (TRK-...) for live checkpoints & ETA
          </p>
        </div>
        <form onSubmit={handleQuickTrack} className="flex gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-80">
            <Search className="w-5 h-5 text-[#63738A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={trackInput}
              onChange={(e) => setTrackInput(e.target.value)}
              placeholder="e.g. TRK-884202 or SHP-2002"
              className="w-full min-h-[48px] pl-11 pr-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] focus:outline-none focus:bg-white focus:border-[#2457E6]"
            />
          </div>
          <button
            type="submit"
            className="min-h-[48px] px-6 rounded-xl bg-[#2457E6] text-white text-[15px] font-bold hover:bg-[#1D48C4] cursor-pointer shadow-sm shadow-[#2457E6]/25"
          >
            Track
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Purchases with Product Thumbnails */}
        <div className="bg-white border border-[#DCE4F0] rounded-2xl shadow-xs overflow-hidden">
          <div className="px-6 py-5 border-b border-[#DCE4F0] flex items-center justify-between">
            <div>
              <h2 className="text-[22px] font-bold text-[#182B49]">Recent Purchases</h2>
              <p className="text-[15px] text-[#63738A] mt-0.5">Your latest orders & status</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('customer-orders')}
              className="min-h-[42px] px-4 rounded-xl bg-[#E9F0FF] text-[#2457E6] text-sm font-bold hover:bg-[#DCE7FF] flex items-center gap-1.5 cursor-pointer"
            >
              All orders <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="divide-y divide-[#DCE4F0]">
            {orders.length === 0 ? (
              <EmptyStateIllustration
                title="No purchases yet"
                description="Browse our catalog to place your first order."
              />
            ) : (
              orders.slice(0, 5).map((o) => (
                <div key={o.id} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <ProductThumbnail name={o.productName} />
                    <div className="min-w-0">
                      <div className="text-base font-bold text-[#182B49] truncate">
                        {o.productName}
                      </div>
                      <div className="text-sm text-[#63738A] truncate">
                        {o.id} · Qty {o.quantity} · ₹
                        {Number(o.totalAmount || 0).toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={o.status} />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Active Shipments & ETAs */}
        <div className="bg-white border border-[#DCE4F0] rounded-2xl shadow-xs overflow-hidden">
          <div className="px-6 py-5 border-b border-[#DCE4F0] flex items-center justify-between">
            <div>
              <h2 className="text-[22px] font-bold text-[#182B49]">My Shipments & ETAs</h2>
              <p className="text-[15px] text-[#63738A] mt-0.5">Live transit & delivery updates</p>
            </div>
          </div>
          <div className="divide-y divide-[#DCE4F0]">
            {shipments.length === 0 ? (
              <div className="p-10 text-center text-[15px] text-[#63738A]">
                No active shipments yet.
              </div>
            ) : (
              shipments.slice(0, 4).map((s) => (
                <div key={s.id} className="px-6 py-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-base font-bold text-[#2457E6]">{s.id}</span>
                      <span className="text-xs font-mono text-[#63738A] bg-[#F5F7FA] px-2 py-0.5 rounded">
                        {s.trackingId}
                      </span>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                  <div className="flex items-center justify-between text-sm text-[#63738A]">
                    <span>
                      {s.origin} → {s.destination} ({s.transportMode})
                    </span>
                    <span className="tabular-nums font-bold text-[#182B49]">
                      ETA: {s.expectedDeliveryDate}
                    </span>
                  </div>
                  {s.delayReason && (
                    <div className="flex items-center gap-2 text-sm font-medium text-[#BE123C] bg-[#FEE2E2] px-3 py-2 rounded-xl">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{s.delayReason}</span>
                    </div>
                  )}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => onTrackShipment(s.id)}
                      className="text-sm font-bold text-[#2457E6] hover:underline cursor-pointer"
                    >
                      View tracking timeline →
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Delivery & Delay Notifications */}
      <div className="bg-white border border-[#DCE4F0] rounded-2xl shadow-xs overflow-hidden">
        <div className="px-6 py-5 border-b border-[#DCE4F0]">
          <h2 className="text-[22px] font-bold text-[#182B49]">
            Delivery & Delay Notifications
          </h2>
          <p className="text-[15px] text-[#63738A] mt-0.5">Real-time status alerts for your orders</p>
        </div>
        <div className="divide-y divide-[#DCE4F0]">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-[15px] text-[#63738A]">
              No notifications yet.
            </div>
          ) : (
            notifications.slice(0, 5).map((n) => (
              <div key={n.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span
                    className={`text-sm font-bold ${
                      n.type === 'delay'
                        ? 'text-[#BE123C]'
                        : n.type === 'success'
                        ? 'text-[#0D8A7C]'
                        : 'text-[#2457E6]'
                    }`}
                  >
                    {n.title}
                  </span>
                  <p className="text-[15px] text-[#182B49] mt-0.5">{n.message}</p>
                </div>
                <span className="text-xs text-[#63738A] tabular-nums shrink-0">{n.timestamp}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
