import React, { useMemo } from 'react';
import {
  Boxes,
  ClipboardList,
  Truck,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useLogistics } from '../../context/LogisticsContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ProductThumbnail } from '../../components/ui/ProductThumbnail';

export function SellerDashboardPage({ onNavigate, onTrackShipment }) {
  const { user, products, orders, shipments, warehouses } = useLogistics();

  const stats = useMemo(() => {
    const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
    const activeShipments = shipments.filter((s) =>
      ['Ready for Shipment', 'Dispatched', 'In Transit', 'At Hub', 'Out for Delivery'].includes(
        s.status
      )
    ).length;
    const delivered = shipments.filter((s) => s.status === 'Delivered').length;
    const rate = shipments.length ? Math.round((delivered / shipments.length) * 100) : 0;

    return {
      productCount: products.length,
      pendingOrders,
      activeShipments,
      rate,
    };
  }, [products, orders, shipments]);

  const deliveryChartData = useMemo(() => {
    return [
      {
        stage: 'Ready',
        count: shipments.filter((s) =>
          ['Pending', 'Confirmed', 'Processing', 'Ready for Shipment'].includes(s.status)
        ).length,
      },
      {
        stage: 'In Transit',
        count: shipments.filter((s) =>
          ['Dispatched', 'In Transit', 'At Hub', 'Out for Delivery'].includes(s.status)
        ).length,
      },
      {
        stage: 'Delivered',
        count: shipments.filter((s) => s.status === 'Delivered').length,
      },
      {
        stage: 'Exceptions',
        count: shipments.filter((s) => ['Delayed', 'Delivery Failed'].includes(s.status)).length,
      },
    ];
  }, [shipments]);

  const kpis = [
    {
      label: 'My Products',
      value: stats.productCount,
      icon: Boxes,
      accent: 'text-[#2457E6] bg-[#E9F0FF]',
      sub: `${products.reduce((acc, p) => acc + (p.stockOnHand - p.reservedQty), 0)} units available`,
    },
    {
      label: 'Pending Confirmation',
      value: stats.pendingOrders,
      icon: ClipboardList,
      accent: 'text-[#D96B18] bg-[#FF9B55]/20',
      sub: `${orders.length} total seller orders`,
    },
    {
      label: 'Active Shipments',
      value: stats.activeShipments,
      icon: Truck,
      accent: 'text-[#2457E6] bg-[#E9F0FF]',
      sub: 'In fulfillment or transit',
    },
    {
      label: 'Delivery Performance',
      value: `${stats.rate}%`,
      icon: TrendingUp,
      accent: 'text-[#0D8A7C] bg-[#12B8A6]/15',
      sub: `${shipments.filter((s) => s.status === 'Delivered').length} delivered`,
    },
  ];

  const getWhName = (id) => warehouses.find((w) => w.id === id)?.name || id;

  return (
    <div className="space-y-8">
      {/* Welcome Banner with Warehouse Photograph */}
      <div className="relative rounded-3xl overflow-hidden bg-[#182B49] border border-[#DCE4F0] shadow-md">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/seller-login.jpg')" }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0F1E36]/95 via-[#182B49]/85 to-[#182B49]/60"
          aria-hidden="true"
        />
        <div className="relative z-10 p-7 sm:p-9 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <span className="inline-block text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-[#FF9B55]/20 text-[#FF9B55] border border-[#FF9B55]/35 mb-3">
              Seller Operations Hub
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Welcome back, {user?.name}
            </h2>
            <p className="text-[15px] sm:text-base text-[#E9F0FF]/90 mt-2 leading-relaxed">
              Monitor your warehouse inventory, confirm incoming customer orders, and track outbound deliveries in real time.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('seller-products')}
              className="min-h-[48px] px-5 rounded-xl bg-white text-[#182B49] text-[15px] font-bold hover:bg-[#E9F0FF] inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4 text-[#2457E6]" /> Manage Products
            </button>
            <button
              type="button"
              onClick={() => onNavigate('seller-orders')}
              className="min-h-[48px] px-5 rounded-xl bg-[#2457E6] text-white text-[15px] font-bold hover:bg-[#1D48C4] inline-flex items-center gap-2 cursor-pointer transition-colors shadow-lg shadow-[#2457E6]/30"
            >
              Fulfill Orders <ArrowRight className="w-4 h-4" />
            </button>
          </div>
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

      {/* Pending Action Banner */}
      {stats.pendingOrders > 0 && (
        <div className="bg-[#FF9B55]/12 border border-[#FF9B55]/40 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-[#FF9B55]/25 text-[#B95006] shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-base font-bold text-[#182B49]">
                You have {stats.pendingOrders} incoming customer order(s) awaiting confirmation.
              </p>
              <p className="text-sm text-[#63738A]">
                Confirming an order reserves warehouse stock and initiates picking.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('seller-orders')}
            className="min-h-[48px] px-6 rounded-xl bg-[#2457E6] text-white text-[15px] font-bold hover:bg-[#1D48C4] cursor-pointer shrink-0 shadow-sm shadow-[#2457E6]/25"
          >
            Review Incoming Orders
          </button>
        </div>
      )}

      {/* Delivery Performance Chart + Warehouse Inventory Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-[22px] font-bold text-[#182B49]">Delivery Performance</h2>
              <p className="text-[15px] text-[#63738A] mt-0.5">
                Fulfillment breakdown across {shipments.length} shipments
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deliveryChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="stage"
                  interval={0}
                  tick={{ fill: '#63738A', fontSize: 13, fontWeight: 600 }}
                  axisLine={{ stroke: '#DCE4F0' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#63738A', fontSize: 13 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#E9F0FF', opacity: 0.6 }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #DCE4F0',
                    borderRadius: '12px',
                    color: '#182B49',
                    fontSize: '14px',
                  }}
                />
                <Bar dataKey="count" name="Shipments" fill="#12B8A6" radius={[8, 8, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Warehouse Inventory with Stock Bars */}
        <div className="bg-white border border-[#DCE4F0] rounded-2xl shadow-xs overflow-hidden">
          <div className="px-6 py-5 border-b border-[#DCE4F0] flex items-center justify-between">
            <div>
              <h2 className="text-[22px] font-bold text-[#182B49]">Warehouse Inventory</h2>
              <p className="text-[15px] text-[#63738A] mt-0.5">Available vs. reserved stock</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('seller-products')}
              className="min-h-[42px] px-4 rounded-xl bg-[#E9F0FF] text-[#2457E6] text-sm font-bold hover:bg-[#DCE7FF] flex items-center gap-1.5 cursor-pointer"
            >
              View all <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="divide-y divide-[#DCE4F0]">
            {products.slice(0, 4).map((p) => {
              const avail = p.stockOnHand - p.reservedQty;
              const pct = p.stockOnHand > 0 ? Math.round((avail / p.stockOnHand) * 100) : 0;
              return (
                <div key={p.id} className="px-6 py-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <ProductThumbnail name={p.name} category={p.category} size="sm" />
                      <div className="min-w-0">
                        <div className="text-base font-bold text-[#182B49] truncate">{p.name}</div>
                        <div className="text-xs text-[#63738A] truncate">
                          {p.sku} · {getWhName(p.warehouseId)}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold text-[#0D8A7C] tabular-nums">
                        {avail} avail
                      </div>
                      <div className="text-xs text-[#63738A] tabular-nums">
                        {p.reservedQty} res / {p.stockOnHand} tot
                      </div>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#12B8A6]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Orders with Product Thumbnails + Shipments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DCE4F0] rounded-2xl shadow-xs overflow-hidden">
          <div className="px-6 py-5 border-b border-[#DCE4F0] flex items-center justify-between">
            <div>
              <h2 className="text-[22px] font-bold text-[#182B49]">Recent Orders</h2>
              <p className="text-[15px] text-[#63738A] mt-0.5">Latest customer purchases</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('seller-orders')}
              className="min-h-[42px] px-4 rounded-xl bg-[#E9F0FF] text-[#2457E6] text-sm font-bold hover:bg-[#DCE7FF] flex items-center gap-1.5 cursor-pointer"
            >
              All orders <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="divide-y divide-[#DCE4F0]">
            {orders.slice(0, 4).map((o) => (
              <div key={o.id} className="px-6 py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <ProductThumbnail name={o.productName} />
                  <div className="min-w-0">
                    <div className="text-base font-bold text-[#182B49] truncate">
                      {o.productName}
                    </div>
                    <div className="text-sm text-[#63738A] truncate">
                      {o.id} · {o.customerName} (Qty {o.quantity})
                    </div>
                  </div>
                </div>
                <StatusBadge status={o.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#DCE4F0] rounded-2xl shadow-xs overflow-hidden">
          <div className="px-6 py-5 border-b border-[#DCE4F0] flex items-center justify-between">
            <div>
              <h2 className="text-[22px] font-bold text-[#182B49]">Shipment Status Overview</h2>
              <p className="text-[15px] text-[#63738A] mt-0.5">Live dispatch & delivery progress</p>
            </div>
          </div>
          <div className="divide-y divide-[#DCE4F0]">
            {shipments.length === 0 ? (
              <div className="p-10 text-center text-[15px] text-[#63738A]">
                No shipments generated yet. Confirm and pack an order to create a shipment.
              </div>
            ) : (
              shipments.slice(0, 4).map((s) => (
                <div key={s.id} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="text-base font-bold text-[#2457E6]">{s.id}</span>
                      <span className="text-xs text-[#63738A] font-mono bg-[#F5F7FA] px-2 py-0.5 rounded">
                        {s.trackingId}
                      </span>
                    </div>
                    <div className="text-sm text-[#63738A] truncate mt-0.5">
                      {s.customerName} · ETA {s.expectedDeliveryDate}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusBadge status={s.status} />
                    <button
                      type="button"
                      onClick={() => onTrackShipment(s.id)}
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#E9F0FF] text-[#2457E6] text-sm font-bold hover:bg-[#2457E6] hover:text-white transition-colors cursor-pointer"
                    >
                      Track
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
