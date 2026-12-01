import React, { useMemo } from 'react';
import {
  Package,
  CheckCircle2,
  Truck,
  AlertTriangle,
  ArrowRight,
  Clock,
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
import { useLogistics } from '../context/LogisticsContext';
import { StatusBadge } from '../components/ui/StatusBadge';

export function DashboardPage({ onNavigate, onTrackShipment }) {
  const { shipments, drivers, vehicles } = useLogistics();

  const stats = useMemo(() => {
    const total = shipments.length;
    const delivered = shipments.filter((s) => s.status === 'Delivered').length;
    const inTransit = shipments.filter((s) =>
      ['Dispatched', 'In Transit', 'At Hub', 'Out for Delivery'].includes(s.status)
    ).length;
    const delayed = shipments.filter((s) =>
      ['Delayed', 'Delivery Failed'].includes(s.status)
    ).length;

    return { total, delivered, inTransit, delayed };
  }, [shipments]);

  const chartData = useMemo(() => {
    return [
      {
        stage: 'Ready',
        count: shipments.filter((s) =>
          ['Pending', 'Confirmed', 'Processing', 'Ready for Shipment'].includes(s.status)
        ).length,
      },
      {
        stage: 'Dispatched',
        count: shipments.filter((s) => s.status === 'Dispatched').length,
      },
      {
        stage: 'In Transit',
        count: shipments.filter((s) => ['In Transit', 'At Hub'].includes(s.status)).length,
      },
      {
        stage: 'Out for Del.',
        count: shipments.filter((s) => s.status === 'Out for Delivery').length,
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

  const recentShipments = useMemo(() => shipments.slice(0, 5), [shipments]);

  const recentActivity = useMemo(() => {
    const events = [];
    for (const s of shipments) {
      const history = s.trackingHistory || [];
      for (const h of history) {
        events.push({
          shipmentId: s.id,
          status: h.status,
          timestamp: h.timestamp,
          note: h.note,
        });
      }
    }
    return events
      .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
      .slice(0, 5);
  }, [shipments]);

  const kpis = [
    {
      label: 'Total Shipments',
      value: stats.total,
      icon: Package,
      accent: 'text-[#2457E6] bg-[#E9F0FF]',
      sub: `${vehicles.filter((v) => v.availability === 'Available').length} vehicles ready`,
    },
    {
      label: 'Delivered Shipments',
      value: stats.delivered,
      icon: CheckCircle2,
      accent: 'text-[#0D8A7C] bg-[#12B8A6]/15',
      sub: `${stats.total ? Math.round((stats.delivered / stats.total) * 100) : 0}% completion rate`,
    },
    {
      label: 'In Transit',
      value: stats.inTransit,
      icon: Truck,
      accent: 'text-[#2457E6] bg-[#E9F0FF]',
      sub: `${drivers.filter((d) => d.availability === 'On Trip').length} drivers active`,
    },
    {
      label: 'Delayed / Exceptions',
      value: stats.delayed,
      icon: AlertTriangle,
      accent: 'text-[#C2590A] bg-[#FF9B55]/20',
      sub: stats.delayed > 0 ? 'Requires attention' : 'All routes on schedule',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Operations Command Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-[#182B49] border border-[#DCE4F0] shadow-md">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/logistics-hero.jpg')" }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0F1E36]/95 via-[#182B49]/85 to-[#182B49]/55"
          aria-hidden="true"
        />
        <div className="relative z-10 p-7 sm:p-9 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <span className="inline-block text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-[#2457E6]/35 text-[#93C5FD] border border-[#2457E6]/50 mb-3">
              LOGITRACK Control Tower
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Fleet & Logistics Command Center
            </h2>
            <p className="text-[15px] sm:text-base text-[#E9F0FF]/90 mt-2 leading-relaxed">
              Coordinate multi-modal shipments, regional warehouse inventory, and active carrier dispatches across your network.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('dispatch')}
              className="min-h-[48px] px-5 rounded-xl bg-white text-[#182B49] text-[15px] font-bold hover:bg-[#E9F0FF] inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Truck className="w-4 h-4 text-[#2457E6]" /> Dispatch Control
            </button>
            <button
              type="button"
              onClick={() => onNavigate('shipments')}
              className="min-h-[48px] px-5 rounded-xl bg-[#2457E6] text-white text-[15px] font-bold hover:bg-[#1D48C4] inline-flex items-center gap-2 cursor-pointer transition-colors shadow-lg shadow-[#2457E6]/30"
            >
              Manage Shipments <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 4 Essential KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-white border border-[#DCE4F0] rounded-2xl p-6 flex items-start justify-between shadow-xs hover:border-[#2457E6]/35 transition-colors"
            >
              <div>
                <p className="text-sm font-semibold text-[#63738A]">{kpi.label}</p>
                <p className="text-4xl font-extrabold text-[#182B49] mt-2 tabular-nums">
                  {kpi.value}
                </p>
                <p className="text-sm text-[#63738A] mt-2">{kpi.sub}</p>
              </div>
              <div className={`p-3.5 rounded-2xl ${kpi.accent}`}>
                <Icon className="w-6 h-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Content: 1 Performance Chart + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-[22px] font-bold text-[#182B49]">
                Shipment Pipeline Performance
              </h2>
              <p className="text-[15px] text-[#63738A] mt-0.5">
                Live distribution across operational stages
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="min-h-[44px] px-4 rounded-xl bg-[#E9F0FF] text-[#2457E6] text-sm font-bold hover:bg-[#DCE7FF] flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              Full reports <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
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
                    boxShadow: '0 10px 25px -5px rgba(24,43,73,0.1)',
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Shipments"
                  fill="#2457E6"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-[22px] font-bold text-[#182B49]">Recent Activity</h2>
              <p className="text-[15px] text-[#63738A] mt-0.5">Latest tracking checkpoints</p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#E9F0FF] text-[#2457E6]">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="space-y-3 flex-1">
            {recentActivity.length === 0 ? (
              <p className="text-[15px] text-[#63738A]">No recent checkpoints recorded.</p>
            ) : (
              recentActivity.map((item, idx) => (
                <button
                  key={`${item.shipmentId}-${idx}`}
                  type="button"
                  onClick={() => onTrackShipment(item.shipmentId)}
                  className="w-full text-left p-3.5 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] hover:border-[#2457E6]/40 hover:bg-[#E9F0FF]/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#2457E6]">
                      {item.shipmentId}
                    </span>
                    <span className="text-xs text-[#63738A] tabular-nums">
                      {item.timestamp}
                    </span>
                  </div>
                  <p className="text-sm text-[#182B49] mt-1 line-clamp-2">
                    <strong className="font-semibold">{item.status}</strong> — {item.note}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Fleet Overview & Delivery Exceptions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[22px] font-bold text-[#182B49]">Fleet & Driver Readiness</h2>
              <p className="text-[15px] text-[#63738A]">Live resource allocation</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('fleet')}
              className="min-h-[42px] px-4 rounded-xl bg-[#E9F0FF] text-[#2457E6] text-sm font-bold hover:bg-[#DCE7FF] cursor-pointer"
            >
              Manage Fleet
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0]">
              <div className="text-sm font-semibold text-[#63738A]">Vehicles Available</div>
              <div className="text-2xl font-extrabold text-[#0D8A7C] mt-1 tabular-nums">
                {vehicles.filter((v) => v.availability === 'Available').length} / {vehicles.length}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0]">
              <div className="text-sm font-semibold text-[#63738A]">Drivers Available</div>
              <div className="text-2xl font-extrabold text-[#2457E6] mt-1 tabular-nums">
                {drivers.filter((d) => d.availability === 'Available').length} / {drivers.length}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[22px] font-bold text-[#182B49]">Delivery Exceptions</h2>
              <p className="text-[15px] text-[#63738A]">Delayed or failed consignments</p>
            </div>
          </div>
          {shipments.filter((s) => ['Delayed', 'Delivery Failed'].includes(s.status)).length === 0 ? (
            <div className="p-4 rounded-xl bg-[#E6FAF7] border border-[#12B8A6]/30 text-sm font-semibold text-[#0D8A7C]">
              All active shipments are operating within expected SLAs.
            </div>
          ) : (
            <div className="space-y-2.5">
              {shipments
                .filter((s) => ['Delayed', 'Delivery Failed'].includes(s.status))
                .slice(0, 3)
                .map((s) => (
                  <div
                    key={s.id}
                    className="p-3.5 rounded-xl bg-[#FEE2E2]/60 border border-[#FDA4AF] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#BE123C]">
                        {s.id} · {s.status}
                      </div>
                      <div className="text-xs text-[#182B49] truncate">
                        {s.delayReason || `${s.origin} → ${s.destination}`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onTrackShipment(s.id)}
                      className="min-h-[36px] px-3 rounded-lg bg-white text-[#BE123C] text-xs font-bold border border-[#FDA4AF] cursor-pointer shrink-0"
                    >
                      Inspect
                    </button>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Compact Recent Shipments Table */}
      <div className="bg-white border border-[#DCE4F0] rounded-2xl shadow-xs overflow-hidden">
        <div className="px-6 py-5 border-b border-[#DCE4F0] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[22px] font-bold text-[#182B49]">Recent Shipments</h2>
            <p className="text-[15px] text-[#63738A] mt-0.5">
              Latest consignments across active corridors
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('shipments')}
            className="min-h-[44px] px-4 rounded-xl bg-[#E9F0FF] text-[#2457E6] text-sm font-bold hover:bg-[#DCE7FF] flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            Manage shipments <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DCE4F0] bg-[#F5F7FA] text-xs uppercase tracking-wider text-[#63738A]">
                <th className="py-4 px-6 font-bold">Shipment ID</th>
                <th className="py-4 px-6 font-bold">Customer</th>
                <th className="py-4 px-6 font-bold">Route</th>
                <th className="py-4 px-6 font-bold">Expected Delivery</th>
                <th className="py-4 px-6 font-bold">Status</th>
                <th className="py-4 px-6 font-bold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE4F0] text-[15px]">
              {recentShipments.map((s) => (
                <tr key={s.id} className="hover:bg-[#E9F0FF]/35 transition-colors">
                  <td className="py-4 px-6 font-bold text-[#2457E6] whitespace-nowrap">{s.id}</td>
                  <td className="py-4 px-6 font-semibold text-[#182B49]">{s.customerName}</td>
                  <td className="py-4 px-6 text-[#63738A]">
                    {s.origin} → {s.destination}
                  </td>
                  <td className="py-4 px-6 text-[#182B49] tabular-nums whitespace-nowrap">
                    {s.expectedDeliveryDate}
                  </td>
                  <td className="py-4 px-6 whitespace-nowrap">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="py-4 px-6 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onTrackShipment(s.id)}
                      className="min-h-[40px] px-4 rounded-xl bg-[#E9F0FF] text-[#2457E6] text-sm font-bold hover:bg-[#2457E6] hover:text-white transition-colors cursor-pointer"
                    >
                      Track
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
