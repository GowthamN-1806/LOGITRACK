import React, { useState } from 'react';
import { Menu, Search, Bell, User, LogOut, CheckCheck } from 'lucide-react';
import { useLogistics } from '../../context/LogisticsContext';

const PAGE_TITLES = {
  dashboard: { title: 'Operations Dashboard', subtitle: 'Real-time fleet & shipment overview' },
  orders: { title: 'Order Management', subtitle: 'Customer orders & fulfillment queue' },
  shipments: { title: 'Shipment Management', subtitle: 'End-to-end consignment lifecycle' },
  warehouses: { title: 'Warehouses & Inventory', subtitle: 'Stock levels, reservations & pick/pack' },
  fleet: { title: 'Fleet & Drivers', subtitle: 'Vehicle capacity & driver roster' },
  dispatch: { title: 'Dispatch Control', subtitle: 'Assign transport mode, vehicle & driver' },
  tracking: { title: 'Shipment Tracking', subtitle: 'Live checkpoint timeline & ETA lookup' },
  users: { title: 'Sellers & Customers', subtitle: 'Platform participants & account directory' },
  reports: { title: 'Performance Reports', subtitle: 'Delivery metrics & status distribution' },
  'seller-dashboard': { title: 'Seller Dashboard', subtitle: 'Orders, inventory & delivery performance' },
  'seller-products': { title: 'Products & Inventory', subtitle: 'Manage catalog & warehouse stock' },
  'seller-orders': { title: 'Incoming Orders & Returns', subtitle: 'Confirm orders, pack & track shipments' },
  'customer-dashboard': { title: 'Customer Dashboard', subtitle: 'Order summary & active deliveries' },
  'customer-catalog': { title: 'Product Catalog', subtitle: 'Browse warehouse stock & place orders' },
  'customer-orders': { title: 'My Orders', subtitle: 'Order history, cancellations & delivery confirmation' },
};

export function Topbar({ activePage, onOpenMobile, onQuickTrack }) {
  const { user, notifications, markNotificationRead, markAllNotificationsRead, logout } =
    useLogistics();
  const [quickId, setQuickId] = useState('');
  const [showAlerts, setShowAlerts] = useState(false);

  const meta = PAGE_TITLES[activePage] || { title: 'LOGITRACK', subtitle: '' };
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleSearch = (e) => {
    e.preventDefault();
    if (!quickId.trim()) return;
    onQuickTrack(quickId.trim());
    setQuickId('');
  };

  return (
    <header className="sticky top-0 z-20 h-20 bg-white/95 backdrop-blur-md border-b border-[#DCE4F0] px-5 lg:px-8 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden p-2.5 rounded-xl text-[#63738A] hover:text-[#182B49] hover:bg-[#E9F0FF] cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-xl sm:text-[22px] font-bold text-[#182B49] truncate">
            {meta.title}
          </h1>
          <p className="text-sm text-[#63738A] hidden sm:block truncate">{meta.subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <form onSubmit={handleSearch} className="hidden md:flex items-center relative">
          <Search className="w-4 h-4 text-[#63738A] absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={quickId}
            onChange={(e) => setQuickId(e.target.value)}
            placeholder="Track SHP-2002 or TRK-884202"
            className="w-64 lg:w-72 h-11 pl-10 pr-4 text-sm rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] placeholder-[#63738A]/70 focus:outline-none focus:bg-white focus:border-[#2457E6] transition-colors"
          />
        </form>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowAlerts((prev) => !prev)}
            className="relative w-11 h-11 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] hover:bg-[#E9F0FF] flex items-center justify-center transition-colors cursor-pointer"
            title="Notifications"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#FF9B55] text-[#182B49] text-xs font-bold flex items-center justify-center shadow-xs">
                {unreadCount}
              </span>
            )}
          </button>

          {showAlerts && (
            <div className="absolute right-0 mt-2.5 w-88 bg-white border border-[#DCE4F0] rounded-2xl shadow-2xl z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-[#DCE4F0] bg-[#F5F7FA] flex items-center justify-between">
                <span className="text-sm font-bold text-[#182B49]">
                  Notifications ({unreadCount} unread)
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs font-semibold text-[#2457E6] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                  </button>
                )}
              </div>
              <div className="p-2 max-h-80 overflow-y-auto space-y-1.5">
                {notifications.length === 0 ? (
                  <p className="text-sm text-[#63738A] p-5 text-center">No notifications yet.</p>
                ) : (
                  notifications.slice(0, 12).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        if (!n.read) markNotificationRead(n.id);
                        setShowAlerts(false);
                        if (n.shipmentId) onQuickTrack(n.shipmentId);
                      }}
                      className={`w-full text-left px-3.5 py-3 rounded-xl transition-colors cursor-pointer ${
                        n.read
                          ? 'hover:bg-[#F5F7FA] opacity-75'
                          : 'bg-[#E9F0FF]/70 border border-[#2457E6]/20 hover:bg-[#E9F0FF]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-bold ${
                            n.type === 'delay'
                              ? 'text-[#BE123C]'
                              : n.type === 'success'
                              ? 'text-[#0D8A7C]'
                              : 'text-[#2457E6]'
                          }`}
                        >
                          {n.title}
                        </span>
                        <span className="text-[11px] text-[#63738A] tabular-nums">{n.timestamp}</span>
                      </div>
                      <p className="text-sm text-[#182B49] mt-1 line-clamp-2">{n.message}</p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User + Sign Out */}
        <div className="flex items-center gap-3 pl-3 border-l border-[#DCE4F0]">
          <div className="w-10 h-10 rounded-xl bg-[#E9F0FF] flex items-center justify-center text-[#2457E6] shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div className="hidden sm:block leading-snug">
            <div className="text-sm font-bold text-[#182B49] whitespace-nowrap">{user?.name}</div>
            <div className="text-xs text-[#63738A] capitalize whitespace-nowrap">
              {user?.role} · {user?.city}
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-11 h-11 rounded-xl text-[#63738A] hover:text-[#BE123C] hover:bg-[#FEE2E2] flex items-center justify-center transition-colors cursor-pointer"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
