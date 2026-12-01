import React, { useState } from 'react';
import { Warehouse, Plus, PackageCheck } from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import {
  EmptyStateIllustration,
  WarehouseIllustration,
} from '../components/ui/LogisticsVisuals';
import { ProductThumbnail } from '../components/ui/ProductThumbnail';

export function WarehousesPage() {
  const { warehouses, products, orders, addWarehouse, processWarehouseOrder } = useLogistics();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', city: '', capacityUnits: 5000, manager: '' });

  const fulfillmentQueue = orders.filter((o) => ['Confirmed', 'Processing'].includes(o.status));

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.city.trim()) return;
    const res = await addWarehouse(form);
    if (res.ok) {
      setModalOpen(false);
      setForm({ name: '', city: '', capacityUnits: 5000, manager: '' });
    }
  };

  return (
    <div className="space-y-8">
      {/* Warehouses Summary Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs">
        <div className="flex items-center gap-5">
          <WarehouseIllustration />
          <div>
            <h2 className="text-[22px] font-bold text-[#182B49]">Regional Warehouses</h2>
            <p className="text-[15px] text-[#63738A] mt-0.5">
              {warehouses.length} active fulfillment hubs & live stock ledger
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="min-h-[48px] px-6 inline-flex items-center gap-2 rounded-xl bg-[#2457E6] text-white text-[15px] font-bold hover:bg-[#1D48C4] cursor-pointer shadow-sm shadow-[#2457E6]/25"
        >
          <Plus className="w-5 h-5" /> Add Warehouse
        </button>
      </div>

      {/* Warehouse Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {warehouses.map((wh) => {
          const whProducts = products.filter((p) => p.warehouseId === wh.id);
          const totalUnits = whProducts.reduce((sum, p) => sum + p.stockOnHand, 0);
          const reservedUnits = whProducts.reduce((sum, p) => sum + p.reservedQty, 0);
          return (
            <div
              key={wh.id}
              className="bg-white border border-[#DCE4F0] rounded-2xl p-6 space-y-4 shadow-xs"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-mono font-bold text-[#2457E6] bg-[#E9F0FF] px-2.5 py-1 rounded-full">
                    {wh.id}
                  </span>
                  <h3 className="text-xl font-bold text-[#182B49] mt-2.5">{wh.name}</h3>
                  <p className="text-[15px] text-[#63738A]">{wh.city}</p>
                </div>
                <div className="p-3 rounded-xl bg-[#E9F0FF] text-[#2457E6]">
                  <Warehouse className="w-6 h-6" />
                </div>
              </div>
              <div className="pt-4 border-t border-[#DCE4F0] grid grid-cols-3 gap-3 text-sm">
                <div>
                  <div className="text-[#63738A] font-medium">SKUs</div>
                  <div className="text-lg font-bold text-[#182B49] mt-0.5 tabular-nums">
                    {whProducts.length}
                  </div>
                </div>
                <div>
                  <div className="text-[#63738A] font-medium">On Hand</div>
                  <div className="text-lg font-bold text-[#182B49] mt-0.5 tabular-nums">
                    {totalUnits}
                  </div>
                </div>
                <div>
                  <div className="text-[#63738A] font-medium">Reserved</div>
                  <div className="text-lg font-bold text-[#D96B18] mt-0.5 tabular-nums">
                    {reservedUnits}
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-[#63738A]">
                  <span>Capacity Utilization</span>
                  <span className="font-bold text-[#182B49] tabular-nums">
                    {Math.min(100, Math.round((totalUnits / (wh.capacityUnits || 5000)) * 100))}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2457E6]"
                    style={{
                      width: `${Math.min(100, Math.round((totalUnits / (wh.capacityUnits || 5000)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
              <div className="text-sm text-[#63738A]">
                Hub Manager: <strong className="text-[#182B49]">{wh.manager}</strong>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pick & Pack Queue */}
      <div className="bg-white border border-[#DCE4F0] rounded-2xl shadow-xs overflow-hidden">
        <div className="px-6 py-5 border-b border-[#DCE4F0]">
          <h2 className="text-[22px] font-bold text-[#182B49]">
            Warehouse Pick & Pack Queue ({fulfillmentQueue.length})
          </h2>
          <p className="text-[15px] text-[#63738A] mt-0.5">
            Confirmed orders with reserved stock awaiting picking, packing & shipment generation
          </p>
        </div>
        {fulfillmentQueue.length === 0 ? (
          <EmptyStateIllustration
            title="Pick & Pack Queue Clear"
            description="No confirmed orders are currently awaiting warehouse picking or packing."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DCE4F0] bg-[#F5F7FA] text-xs uppercase tracking-wider text-[#63738A]">
                  <th className="py-4 px-5 font-bold">Order ID</th>
                  <th className="py-4 px-5 font-bold">Product</th>
                  <th className="py-4 px-5 font-bold">Qty</th>
                  <th className="py-4 px-5 font-bold">Warehouse</th>
                  <th className="py-4 px-5 font-bold">Stage</th>
                  <th className="py-4 px-5 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4F0] text-[15px]">
                {fulfillmentQueue.map((o) => (
                  <tr key={o.id} className="hover:bg-[#E9F0FF]/35">
                    <td className="py-4 px-5 font-bold text-[#2457E6]">{o.id}</td>
                    <td className="py-4 px-5 font-semibold text-[#182B49]">{o.productName}</td>
                    <td className="py-4 px-5 text-[#182B49] tabular-nums">{o.quantity}</td>
                    <td className="py-4 px-5 text-[#63738A]">{o.warehouseId}</td>
                    <td className="py-4 px-5">
                      <StatusBadge status={o.warehouseStatus || o.status} />
                    </td>
                    <td className="py-4 px-5 text-right">
                      {o.status === 'Confirmed' ? (
                        <button
                          type="button"
                          onClick={() => processWarehouseOrder(o.id, 'pick')}
                          className="min-h-[44px] px-4 inline-flex items-center gap-2 rounded-xl bg-[#E9F0FF] text-[#2457E6] text-sm font-bold hover:bg-[#2457E6] hover:text-white transition-colors cursor-pointer"
                        >
                          <PackageCheck className="w-4 h-4" /> Pick Items
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => processWarehouseOrder(o.id, 'pack')}
                          className="min-h-[44px] px-4 inline-flex items-center gap-2 rounded-xl bg-[#12B8A6] text-white text-sm font-bold hover:bg-[#0D9488] transition-colors cursor-pointer"
                        >
                          <PackageCheck className="w-4 h-4" /> Pack & Generate Shipment
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Global Inventory Table */}
      <div className="bg-white border border-[#DCE4F0] rounded-2xl shadow-xs overflow-hidden">
        <div className="px-6 py-5 border-b border-[#DCE4F0]">
          <h2 className="text-[22px] font-bold text-[#182B49]">Global Inventory Ledger</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DCE4F0] bg-[#F5F7FA] text-xs uppercase tracking-wider text-[#63738A]">
                <th className="py-4 px-5 font-bold">SKU / Product</th>
                <th className="py-4 px-5 font-bold">Seller</th>
                <th className="py-4 px-5 font-bold">Warehouse</th>
                <th className="py-4 px-5 font-bold">On Hand</th>
                <th className="py-4 px-5 font-bold">Reserved</th>
                <th className="py-4 px-5 font-bold">Available</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE4F0] text-[15px]">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-[#E9F0FF]/35">
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-3">
                      <ProductThumbnail name={p.name} category={p.category} size="sm" />
                      <div>
                        <div className="font-semibold text-[#182B49]">{p.name}</div>
                        <div className="text-xs text-[#63738A] font-mono">{p.sku}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-5 text-[#63738A]">{p.sellerName}</td>
                  <td className="py-4 px-5 text-[#63738A]">{p.warehouseId}</td>
                  <td className="py-4 px-5 text-[#182B49] font-semibold tabular-nums">
                    {p.stockOnHand}
                  </td>
                  <td className="py-4 px-5 text-[#D96B18] font-semibold tabular-nums">
                    {p.reservedQty}
                  </td>
                  <td className="py-4 px-5 font-bold text-[#0D8A7C] tabular-nums">
                    {p.stockOnHand - p.reservedQty}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Regional Warehouse">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Mumbai West Hub"
              required
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">City *</label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="e.g. Mumbai, MH"
              required
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#182B49] mb-1.5">Manager</label>
            <input
              type="text"
              value={form.manager}
              onChange={(e) => setForm({ ...form, manager: e.target.value })}
              placeholder="e.g. P. Kulkarni"
              className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-[#DCE4F0]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[48px] px-5 text-[15px] font-semibold rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[48px] px-6 text-[15px] font-bold rounded-xl bg-[#2457E6] text-white cursor-pointer"
            >
              Create Warehouse
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
