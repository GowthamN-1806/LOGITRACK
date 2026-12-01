import React from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  PackageCheck,
  Truck,
  Send,
  MapPin,
  BarChart3,
  Warehouse,
  Users,
  Boxes,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  X,
  Compass,
} from 'lucide-react';

const ROLE_NAV = {
  admin: [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders', icon: ClipboardList },
    { id: 'shipments', label: 'Shipments', icon: PackageCheck },
    { id: 'warehouses', label: 'Warehouses', icon: Warehouse },
    { id: 'fleet', label: 'Fleet & Drivers', icon: Truck },
    { id: 'dispatch', label: 'Dispatch', icon: Send },
    { id: 'tracking', label: 'Tracking', icon: MapPin },
    { id: 'users', label: 'Sellers & Customers', icon: Users },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
  ],
  seller: [
    { id: 'seller-dashboard', label: 'Seller Dashboard', icon: LayoutDashboard },
    { id: 'seller-products', label: 'Products & Stock', icon: Boxes },
    { id: 'seller-orders', label: 'Orders & Returns', icon: ClipboardList },
    { id: 'tracking', label: 'Track Shipments', icon: MapPin },
    { id: 'reports', label: 'Performance', icon: BarChart3 },
  ],
  customer: [
    { id: 'customer-dashboard', label: 'Customer Home', icon: LayoutDashboard },
    { id: 'customer-catalog', label: 'Browse Products', icon: ShoppingBag },
    { id: 'customer-orders', label: 'My Orders', icon: ClipboardList },
    { id: 'tracking', label: 'Track Shipment', icon: MapPin },
  ],
};

export function Sidebar({
  role = 'admin',
  activePage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const navItems = ROLE_NAV[role] || ROLE_NAV.admin;

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#182B49]/45 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed lg:sticky lg:top-0 lg:h-screen inset-y-0 left-0 z-40 flex flex-col bg-white border-r border-[#DCE4F0] transition-all duration-200 shrink-0 ${
          collapsed ? 'lg:w-[84px]' : 'lg:w-72'
        } ${mobileOpen ? 'translate-x-0 w-72' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="h-20 flex items-center justify-between px-5 border-b border-[#DCE4F0] shrink-0">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-[#2457E6] flex items-center justify-center text-white shrink-0 shadow-sm shadow-[#2457E6]/30">
              <Compass className="w-5 h-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-base font-extrabold tracking-wider text-[#182B49]">
                  LOGITRACK
                </div>
                <div className="text-xs font-semibold text-[#12B8A6] capitalize truncate">
                  {role} Portal
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden lg:flex p-2 rounded-xl text-[#63738A] hover:text-[#182B49] hover:bg-[#E9F0FF] transition-colors cursor-pointer"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-2 rounded-xl text-[#63738A] hover:text-[#182B49] hover:bg-[#E9F0FF] cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3.5 py-5 space-y-1.5 overflow-y-auto">
          {!collapsed && (
            <div className="px-3.5 pb-2 text-xs font-bold uppercase tracking-widest text-[#63738A]">
              {role === 'admin'
                ? 'Operations'
                : role === 'seller'
                ? 'Seller Workspace'
                : 'Customer Workspace'}
            </div>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  onCloseMobile();
                }}
                title={collapsed ? item.label : undefined}
                className={`w-full min-h-[48px] flex items-center gap-3.5 px-3.5 rounded-xl text-[15px] font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#E9F0FF] text-[#2457E6]'
                    : 'text-[#63738A] hover:text-[#182B49] hover:bg-[#F5F7FA]'
                } ${collapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${
                    isActive ? 'text-[#2457E6]' : 'text-[#63738A]'
                  }`}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="p-4 border-t border-[#DCE4F0]">
            <div className="px-4 py-3 rounded-xl bg-[#E9F0FF]/70 border border-[#DCE4F0]">
              <p className="text-xs font-bold text-[#182B49]">LOGITRACK Cloud</p>
              <p className="text-xs text-[#63738A] mt-0.5">
                Seamless Multi-Portal Sync
              </p>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
