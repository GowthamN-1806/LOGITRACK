import React, { useState, useMemo } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  LayoutGrid,
  List,
  Boxes,
  PackageCheck,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import { useLogistics } from '../../context/LogisticsContext';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyStateIllustration, WarehouseIllustration } from '../../components/ui/LogisticsVisuals';
import { ProductThumbnail } from '../../components/ui/ProductThumbnail';

const EMPTY_PRODUCT = {
  name: '',
  sku: '',
  category: 'Industrial Hardware',
  warehouseId: 'WH-CHN',
  unitPrice: 1200,
  weightKg: 5,
  stockOnHand: 100,
  description: '',
};

export function SellerProductsPage() {
  const { products, warehouses, addProduct, updateProduct, deleteProduct } = useLogistics();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [warehouseFilter, setWarehouseFilter] = useState('All');
  const [viewMode, setViewMode] = useState('grid');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(products.map((p) => p.category).filter(Boolean)))],
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = categoryFilter === 'All' || p.category === categoryFilter;
      const matchWh = warehouseFilter === 'All' || p.warehouseId === warehouseFilter;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q);
      return matchCat && matchWh && matchQ;
    });
  }, [products, search, categoryFilter, warehouseFilter]);

  const metrics = useMemo(() => {
    const totalOnHand = products.reduce((s, p) => s + p.stockOnHand, 0);
    const totalReserved = products.reduce((s, p) => s + p.reservedQty, 0);
    const totalAvailable = totalOnHand - totalReserved;
    return {
      skus: products.length,
      totalOnHand,
      totalReserved,
      totalAvailable,
    };
  }, [products]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_PRODUCT, warehouseId: warehouses[0]?.id || 'WH-CHN' });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name,
      sku: p.sku,
      category: p.category,
      warehouseId: p.warehouseId,
      unitPrice: p.unitPrice,
      weightKg: p.weightKg,
      stockOnHand: p.stockOnHand,
      description: p.description || '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.warehouseId) {
      setError('Product name and warehouse are required.');
      return;
    }
    const res = editing ? await updateProduct(editing.id, form) : await addProduct(form);
    if (res.ok) setModalOpen(false);
    else setError(res.error || 'Failed to save product');
  };

  const getWhName = (id) => warehouses.find((w) => w.id === id)?.name || id;

  const summaryCards = [
    { label: 'Active SKUs', value: metrics.skus, icon: Boxes, accent: 'text-[#2457E6] bg-[#E9F0FF]' },
    { label: 'Total Stock On Hand', value: metrics.totalOnHand, icon: PackageCheck, accent: 'text-[#182B49] bg-[#E9F0FF]' },
    { label: 'Reserved for Orders', value: metrics.totalReserved, icon: Lock, accent: 'text-[#D96B18] bg-[#FF9B55]/20' },
    { label: 'Available to Sell', value: metrics.totalAvailable, icon: CheckCircle2, accent: 'text-[#0D8A7C] bg-[#12B8A6]/15' },
  ];

  return (
    <div className="space-y-6">
      {/* Inventory Command Header */}
      <div className="bg-white border border-[#DCE4F0] rounded-3xl p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <WarehouseIllustration />
          <div>
            <h2 className="text-2xl font-extrabold text-[#182B49]">Product Catalogue & Inventory</h2>
            <p className="text-[15px] text-[#63738A] mt-1">
              Manage your B2B product listings and real-time warehouse stock reservations
            </p>
            <div className="flex flex-wrap gap-3 mt-3">
              <span className="px-3 py-1 rounded-full bg-[#E9F0FF] text-[#2457E6] text-xs font-bold">
                {metrics.skus} Active SKUs
              </span>
              <span className="px-3 py-1 rounded-full bg-[#E6FAF7] text-[#0D8A7C] text-xs font-bold">
                {metrics.totalAvailable} Available
              </span>
              <span className="px-3 py-1 rounded-full bg-[#FFF4EB] text-[#C2590A] text-xs font-bold">
                {metrics.totalReserved} Reserved
              </span>
              <span className="px-3 py-1 rounded-full bg-[#F5F7FA] text-[#182B49] border border-[#DCE4F0] text-xs font-bold">
                {metrics.totalOnHand} On Hand
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="min-h-[50px] px-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#2457E6] text-white text-[15px] font-bold hover:bg-[#1D48C4] cursor-pointer shadow-sm shadow-[#2457E6]/25 shrink-0"
        >
          <Plus className="w-5 h-5" />
          Add Product
        </button>
      </div>

      {/* Catalogue Filter Toolbar */}
      <div className="bg-white border border-[#DCE4F0] rounded-2xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-5 h-5 text-[#63738A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product name or SKU..."
              className="w-full min-h-[48px] pl-11 pr-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] focus:outline-none focus:bg-white focus:border-[#2457E6]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] font-medium"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <select
            value={warehouseFilter}
            onChange={(e) => setWarehouseFilter(e.target.value)}
            className="min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] font-medium"
          >
            <option value="All">All Warehouses</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] p-1 self-end lg:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`p-2.5 rounded-lg cursor-pointer transition-colors ${
              viewMode === 'grid'
                ? 'bg-white text-[#2457E6] shadow-xs'
                : 'text-[#63738A] hover:text-[#182B49]'
            }`}
            title="Grid view"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`p-2.5 rounded-lg cursor-pointer transition-colors ${
              viewMode === 'table'
                ? 'bg-white text-[#2457E6] shadow-xs'
                : 'text-[#63738A] hover:text-[#182B49]'
            }`}
            title="Table view"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE4F0] rounded-2xl shadow-xs">
          <EmptyStateIllustration
            title="No products match your filters"
            description="Adjust your search or add a new product to your warehouse catalog."
            action={
              <button
                type="button"
                onClick={openCreate}
                className="min-h-[48px] px-6 rounded-xl bg-[#2457E6] text-white text-[15px] font-bold cursor-pointer"
              >
                Add Product
              </button>
            }
          />
        </div>
      ) : viewMode === 'grid' ? (
        /* Product Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((p) => {
            const available = p.stockOnHand - p.reservedQty;
            const availPct =
              p.stockOnHand > 0 ? Math.round((available / p.stockOnHand) * 100) : 0;
            const isLow = available <= 20;

            return (
              <div
                key={p.id}
                className="bg-white border border-[#DCE4F0] rounded-2xl p-6 flex flex-col justify-between shadow-xs hover:border-[#2457E6]/40 transition-colors"
              >
                <div>
                  <div className="relative">
                    <ProductThumbnail name={p.name} category={p.category} size="banner" />
                    <span className="absolute top-3 left-3 text-xs font-bold px-3 py-1 rounded-full bg-white/95 text-[#2457E6] shadow-xs">
                      {p.category}
                    </span>
                    <span className="absolute top-3 right-3 text-xs font-mono font-bold text-[#182B49] bg-white/95 px-2.5 py-1 rounded-lg shadow-xs">
                      {p.sku}
                    </span>
                  </div>

                  <div className="mt-4">
                    <h3 className="text-xl font-bold text-[#182B49] truncate">{p.name}</h3>
                    <p className="text-sm text-[#63738A] truncate mt-0.5">
                      {getWhName(p.warehouseId)}
                    </p>
                  </div>

                  <p className="text-sm text-[#63738A] mt-3 line-clamp-2">
                    {p.description || 'Commercial industrial freight item.'}
                  </p>

                  {/* Stock Progress Bar */}
                  <div className="mt-5 p-4 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] space-y-2.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-[#182B49]">Stock Availability</span>
                      <span
                        className={`font-bold tabular-nums ${
                          isLow ? 'text-[#D96B18]' : 'text-[#0D8A7C]'
                        }`}
                      >
                        {available} / {p.stockOnHand} avail
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#DCE4F0] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isLow ? 'bg-[#FF9B55]' : 'bg-[#12B8A6]'
                        }`}
                        style={{ width: `${availPct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-[#63738A]">
                      <span>Reserved: {p.reservedQty} units</span>
                      <span>Weight: {p.weightKg} kg/unit</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#DCE4F0] flex items-center justify-between">
                  <div>
                    <div className="text-2xl font-extrabold text-[#182B49] tabular-nums">
                      ₹{Number(p.unitPrice).toLocaleString('en-IN')}
                    </div>
                    <div className="text-xs text-[#63738A]">per unit</div>
                  </div>

                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="min-h-[42px] px-4 inline-flex items-center gap-1.5 rounded-xl bg-[#E9F0FF] text-[#2457E6] text-sm font-bold hover:bg-[#2457E6] hover:text-white transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      className="min-h-[42px] px-3 rounded-xl bg-[#FEE2E2] text-[#BE123C] hover:bg-[#FECDD3] cursor-pointer"
                      title="Delete product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="bg-white border border-[#DCE4F0] rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DCE4F0] bg-[#F5F7FA] text-xs uppercase tracking-wider text-[#63738A]">
                  <th className="py-4 px-5 font-bold">Product</th>
                  <th className="py-4 px-5 font-bold">Category</th>
                  <th className="py-4 px-5 font-bold">Warehouse</th>
                  <th className="py-4 px-5 font-bold">Unit Price</th>
                  <th className="py-4 px-5 font-bold">On Hand</th>
                  <th className="py-4 px-5 font-bold">Reserved</th>
                  <th className="py-4 px-5 font-bold">Available</th>
                  <th className="py-4 px-5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4F0] text-[15px]">
                {filtered.map((p) => {
                  const available = p.stockOnHand - p.reservedQty;
                  return (
                    <tr key={p.id} className="hover:bg-[#E9F0FF]/35 transition-colors">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3.5">
                          <ProductThumbnail name={p.name} category={p.category} />
                          <div>
                            <div className="font-bold text-[#182B49]">{p.name}</div>
                            <div className="text-xs text-[#63738A] font-mono">
                              {p.id} · {p.sku}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-5 text-[#63738A]">{p.category}</td>
                      <td className="py-4 px-5 text-[#63738A]">{getWhName(p.warehouseId)}</td>
                      <td className="py-4 px-5 font-semibold text-[#182B49] tabular-nums">
                        ₹{Number(p.unitPrice).toLocaleString('en-IN')}
                      </td>
                      <td className="py-4 px-5 font-semibold text-[#182B49] tabular-nums">
                        {p.stockOnHand}
                      </td>
                      <td className="py-4 px-5 font-semibold text-[#D96B18] tabular-nums">
                        {p.reservedQty}
                      </td>
                      <td className="py-4 px-5 font-bold text-[#0D8A7C] tabular-nums">
                        {available}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="p-2.5 rounded-xl text-[#63738A] hover:text-[#2457E6] hover:bg-[#E9F0FF] cursor-pointer"
                            title="Edit product"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            className="p-2.5 rounded-xl text-[#63738A] hover:text-[#BE123C] hover:bg-[#FEE2E2] cursor-pointer"
                            title="Delete product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Create Product Listing'}
        subtitle="Stock is tracked and reserved at the assigned warehouse"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FDA4AF] text-sm text-[#BE123C]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Product Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Hydraulic Gear Pump"
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">SKU</label>
              <input
                type="text"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="Auto-generated if blank"
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">Category</label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Fulfillment Warehouse *
              </label>
              <select
                value={form.warehouseId}
                onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.city})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Unit Price (₹)
              </label>
              <input
                type="number"
                min="1"
                value={form.unitPrice}
                onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Unit Weight (kg)
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={form.weightKg}
                onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Stock On Hand (Units)
              </label>
              <input
                type="number"
                min="0"
                value={form.stockOnHand}
                onChange={(e) => setForm({ ...form, stockOnHand: e.target.value })}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Description
              </label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Brief specification..."
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-5 border-t border-[#DCE4F0]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[48px] px-5 text-[15px] font-semibold rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[48px] px-6 text-[15px] font-bold rounded-xl bg-[#2457E6] text-white hover:bg-[#1D48C4] cursor-pointer"
            >
              {editing ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteProduct(deleteTarget.id)}
        title="Delete Product"
        message={`Remove ${deleteTarget?.name} (${deleteTarget?.id}) from catalog?`}
      />
    </div>
  );
}
