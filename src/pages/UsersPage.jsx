import React from 'react';
import { Store, ShoppingBag, ShieldCheck, MapPin, Mail } from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';

export function UsersPage() {
  const { users, products, orders } = useLogistics();

  const sellers = users.filter((u) => u.role === 'seller');
  const customers = users.filter((u) => u.role === 'customer');
  const admins = users.filter((u) => u.role === 'admin');

  return (
    <div className="space-y-8">
      {/* Platform Overview Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#DCE4F0] rounded-2xl p-5 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-sm font-semibold text-[#63738A]">Registered Sellers</p>
            <p className="text-3xl font-extrabold text-[#182B49] mt-1 tabular-nums">{sellers.length}</p>
          </div>
          <div className="p-3 rounded-2xl bg-[#FF9B55]/20 text-[#D96B18]">
            <Store className="w-6 h-6" />
          </div>
        </div>
        <div className="bg-white border border-[#DCE4F0] rounded-2xl p-5 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-sm font-semibold text-[#63738A]">Enterprise Customers</p>
            <p className="text-3xl font-extrabold text-[#182B49] mt-1 tabular-nums">{customers.length}</p>
          </div>
          <div className="p-3 rounded-2xl bg-[#12B8A6]/15 text-[#0D8A7C]">
            <ShoppingBag className="w-6 h-6" />
          </div>
        </div>
        <div className="bg-white border border-[#DCE4F0] rounded-2xl p-5 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-sm font-semibold text-[#63738A]">Hub Administrators</p>
            <p className="text-3xl font-extrabold text-[#182B49] mt-1 tabular-nums">{admins.length}</p>
          </div>
          <div className="p-3 rounded-2xl bg-[#E9F0FF] text-[#2457E6]">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Sellers Grid */}
      <div className="space-y-4">
        <div>
          <h2 className="text-[22px] font-bold text-[#182B49]">Verified Sellers</h2>
          <p className="text-[15px] text-[#63738A]">Product suppliers & fulfillment partners</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {sellers.map((s) => {
            const pCount = products.filter((p) => p.sellerId === s.id).length;
            const oCount = orders.filter((o) => o.sellerId === s.id).length;
            return (
              <div key={s.id} className="bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="w-13 h-13 rounded-2xl bg-[#FF9B55]/20 text-[#D96B18] flex items-center justify-center font-extrabold text-lg shrink-0">
                      <Store className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-xs font-mono font-bold text-[#2457E6]">{s.id}</span>
                      <h3 className="text-xl font-bold text-[#182B49]">{s.name}</h3>
                      <p className="text-sm text-[#63738A]">{s.company}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#FFF4EB] text-[#C2590A]">
                    Seller
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="p-3 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] flex items-center gap-2 truncate">
                    <Mail className="w-4 h-4 text-[#2457E6] shrink-0" />
                    <span className="text-[#182B49] truncate">{s.email}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#12B8A6] shrink-0" />
                    <span className="text-[#182B49]">{s.city}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#DCE4F0] flex items-center justify-between text-sm">
                  <span className="text-[#63738A]">
                    Active Products: <strong className="text-[#182B49]">{pCount}</strong>
                  </span>
                  <span className="text-[#63738A]">
                    Total Orders: <strong className="text-[#182B49]">{oCount}</strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Customers Grid */}
      <div className="space-y-4">
        <div>
          <h2 className="text-[22px] font-bold text-[#182B49]">Enterprise Customers</h2>
          <p className="text-[15px] text-[#63738A]">Registered buyers & consignees</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {customers.map((c) => {
            const oCount = orders.filter((o) => o.customerId === c.id).length;
            return (
              <div key={c.id} className="bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="w-13 h-13 rounded-2xl bg-[#12B8A6]/15 text-[#0D8A7C] flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-xs font-mono font-bold text-[#2457E6]">{c.id}</span>
                      <h3 className="text-xl font-bold text-[#182B49]">{c.name}</h3>
                      <p className="text-sm text-[#63738A]">{c.company}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#E6FAF7] text-[#0D8A7C]">
                    Customer
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="p-3 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] flex items-center gap-2 truncate">
                    <Mail className="w-4 h-4 text-[#2457E6] shrink-0" />
                    <span className="text-[#182B49] truncate">{c.email}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#12B8A6] shrink-0" />
                    <span className="text-[#182B49]">{c.city}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#DCE4F0] flex items-center justify-between text-sm">
                  <span className="text-[#63738A]">
                    Orders Placed: <strong className="text-[#182B49]">{oCount}</strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
