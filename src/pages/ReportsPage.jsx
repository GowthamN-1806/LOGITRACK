import React, { useMemo } from 'react';
import { Package, CheckCircle2, AlertTriangle, TrendingUp } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useLogistics } from '../context/LogisticsContext';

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

const PIE_COLORS = [
  '#FF9B55',
  '#2457E6',
  '#3B82F6',
  '#12B8A6',
  '#6366F1',
  '#0EA5E9',
  '#14B8A6',
  '#2563EB',
  '#12B8A6',
  '#E11D48',
  '#BE123C',
  '#94A3B8',
  '#F59E0B',
  '#64748B',
];

export function ReportsPage() {
  const { shipments, orders, products } = useLogistics();

  const metrics = useMemo(() => {
    const total = shipments.length;
    const delivered = shipments.filter((s) => s.status === 'Delivered').length;
    const delayed = shipments.filter((s) =>
      ['Delayed', 'Delivery Failed'].includes(s.status)
    ).length;
    const successRate = total > 0 ? Math.round((delivered / total) * 100) : 0;

    return { total, delivered, delayed, successRate };
  }, [shipments]);

  const statusDistribution = useMemo(() => {
    return SHIPMENT_STATUSES.map((status, idx) => ({
      name: status,
      value: shipments.filter((s) => s.status === status).length,
      color: PIE_COLORS[idx % PIE_COLORS.length],
    })).filter((d) => d.value > 0);
  }, [shipments]);

  const routePerformance = useMemo(() => {
    const map = {};
    for (const s of shipments) {
      const origin = s.origin.split(',')[0].trim();
      if (!map[origin]) {
        map[origin] = { hub: origin, Delivered: 0, Active: 0, Delayed: 0 };
      }
      if (s.status === 'Delivered') map[origin].Delivered += 1;
      else if (['Delayed', 'Delivery Failed'].includes(s.status)) map[origin].Delayed += 1;
      else map[origin].Active += 1;
    }
    return Object.values(map);
  }, [shipments]);

  const summaryCards = [
    {
      label: 'Total Shipments',
      value: metrics.total,
      icon: Package,
      accent: 'text-[#2457E6] bg-[#E9F0FF]',
    },
    {
      label: 'Delivered Shipments',
      value: metrics.delivered,
      icon: CheckCircle2,
      accent: 'text-[#0D8A7C] bg-[#12B8A6]/15',
    },
    {
      label: 'Delayed / Exceptions',
      value: metrics.delayed,
      icon: AlertTriangle,
      accent: 'text-[#C2590A] bg-[#FF9B55]/20',
    },
    {
      label: 'Delivery Success Rate',
      value: `${metrics.successRate}%`,
      icon: TrendingUp,
      accent: 'text-[#2457E6] bg-[#E9F0FF]',
    },
  ];

  return (
    <div className="space-y-8">
      {/* 4 Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {summaryCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white border border-[#DCE4F0] rounded-2xl p-6 flex items-center justify-between shadow-xs"
            >
              <div>
                <p className="text-sm font-semibold text-[#63738A]">{c.label}</p>
                <p className="text-4xl font-extrabold text-[#182B49] mt-2 tabular-nums">
                  {c.value}
                </p>
              </div>
              <div className={`p-3.5 rounded-2xl ${c.accent}`}>
                <Icon className="w-6 h-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs">
          <div className="mb-5">
            <h2 className="text-[22px] font-bold text-[#182B49]">
              Delivery Performance by Origin Hub
            </h2>
            <p className="text-[15px] text-[#63738A] mt-0.5">
              Completed vs. active vs. delayed shipments per hub
            </p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={routePerformance} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="hub"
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
                <Bar dataKey="Delivered" fill="#12B8A6" radius={[6, 6, 0, 0]} maxBarSize={36} />
                <Bar dataKey="Active" fill="#2457E6" radius={[6, 6, 0, 0]} maxBarSize={36} />
                <Bar dataKey="Delayed" fill="#FF9B55" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs">
          <div className="mb-5">
            <h2 className="text-[22px] font-bold text-[#182B49]">
              Shipment Status Distribution
            </h2>
            <p className="text-[15px] text-[#63738A] mt-0.5">
              Breakdown of all {metrics.total} tracked shipments
            </p>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={90}
                  paddingAngle={3}
                  stroke="none"
                >
                  {statusDistribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #DCE4F0',
                    borderRadius: '12px',
                    color: '#182B49',
                    fontSize: '14px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2.5 justify-center pt-3">
            {statusDistribution.map((item) => (
              <div key={item.name} className="flex items-center gap-2 text-sm text-[#63738A]">
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span>
                  {item.name}: <strong className="text-[#182B49]">{item.value}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Order & Inventory Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs">
          <h2 className="text-[22px] font-bold text-[#182B49] mb-1">Order Fulfilment Summary</h2>
          <p className="text-[15px] text-[#63738A] mb-5">Live breakdown across {orders.length} orders</p>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0]">
              <div className="text-sm font-semibold text-[#63738A]">Total Orders</div>
              <div className="text-2xl font-extrabold text-[#182B49] mt-1 tabular-nums">{orders.length}</div>
            </div>
            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0]">
              <div className="text-sm font-semibold text-[#63738A]">Delivered Orders</div>
              <div className="text-2xl font-extrabold text-[#0D8A7C] mt-1 tabular-nums">
                {orders.filter((o) => o.status === 'Delivered').length}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0]">
              <div className="text-sm font-semibold text-[#63738A]">Pending / Processing</div>
              <div className="text-2xl font-extrabold text-[#2457E6] mt-1 tabular-nums">
                {orders.filter((o) => ['Pending', 'Confirmed', 'Processing', 'Ready for Shipment'].includes(o.status)).length}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0]">
              <div className="text-sm font-semibold text-[#63738A]">Cancelled / Returned</div>
              <div className="text-2xl font-extrabold text-[#D96B18] mt-1 tabular-nums">
                {orders.filter((o) => ['Cancelled', 'Return Requested', 'Returned'].includes(o.status)).length}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs">
          <h2 className="text-[22px] font-bold text-[#182B49] mb-1">Inventory Health</h2>
          <p className="text-[15px] text-[#63738A] mb-5">Stock availability across {products.length} SKUs</p>
          <div className="space-y-3.5">
            {products.slice(0, 4).map((p) => {
              const avail = p.stockOnHand - p.reservedQty;
              const pct = p.stockOnHand > 0 ? Math.round((avail / p.stockOnHand) * 100) : 0;
              return (
                <div key={p.id} className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold text-[#182B49]">{p.name}</span>
                    <span className="font-bold text-[#0D8A7C] tabular-nums">{avail} / {p.stockOnHand} avail</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
                    <div className="h-full rounded-full bg-[#12B8A6]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
