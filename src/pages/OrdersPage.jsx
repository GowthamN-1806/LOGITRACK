import React, { useState, useMemo } from 'react';
import { Plus, Search, Pencil, Trash2, ClipboardList, Clock, Truck, CheckCircle2 } from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyStateIllustration } from '../components/ui/LogisticsVisuals';
import { ProductThumbnail } from '../components/ui/ProductThumbnail';

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Ready for Shipment',
  'Dispatched',
  'In Transit',
  'Out for Delivery',
  'Delivered',
  'Delayed',
  'Delivery Failed',
  'Cancelled',
  'Return Requested',
  'Returned',
];

const EMPTY_FORM = {
  customerName: '',
  productName: '',
  quantity: 1,
  pickupLocation: '',
  deliveryAddress: '',
  orderDate: new Date().toISOString().slice(0, 10),
  status: 'Pending',
};

export function OrdersPage() {
  const { orders, addOrder, updateOrder, deleteOrder } = useLogistics();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStatus = statusFilter === 'All' || o.status === statusFilter;
      const matchesQuery =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.productName.toLowerCase().includes(q) ||
        o.pickupLocation.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [orders, search, statusFilter]);

  const openCreate = () => {
    setEditingOrder(null);
    setForm({ ...EMPTY_FORM, orderDate: new Date().toISOString().slice(0, 10) });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (order) => {
    setEditingOrder(order);
    setForm({
      customerName: order.customerName,
      productName: order.productName,
      quantity: order.quantity,
      pickupLocation: order.pickupLocation,
      deliveryAddress: order.deliveryAddress,
      orderDate: order.orderDate,
      status: order.status,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (
      !form.customerName.trim() ||
      !form.productName.trim() ||
      !form.pickupLocation.trim() ||
      !form.deliveryAddress.trim()
    ) {
      setError('Please fill in all required customer, product, and location fields.');
      return;
    }
    if (Number(form.quantity) <= 0) {
      setError('Quantity must be greater than 0.');
      return;
    }

    const res = editingOrder
      ? await updateOrder(editingOrder.id, form)
      : await addOrder(form);
    if (res.ok) setModalOpen(false);
    else setError(res.error || 'Failed to save order');
  };

  return (
    <div className="space-y-6">
      {/* Order Summary Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Total Orders', value: orders.length, icon: ClipboardList, accent: 'text-[#2457E6] bg-[#E9F0FF]' },
          { label: 'Pending / Confirmed', value: orders.filter((o) => ['Pending', 'Confirmed'].includes(o.status)).length, icon: Clock, accent: 'text-[#D96B18] bg-[#FF9B55]/20' },
          { label: 'In Fulfillment', value: orders.filter((o) => ['Processing', 'Ready for Shipment', 'Dispatched', 'In Transit', 'Out for Delivery'].includes(o.status)).length, icon: Truck, accent: 'text-[#2457E6] bg-[#E9F0FF]' },
          { label: 'Delivered', value: orders.filter((o) => o.status === 'Delivered').length, icon: CheckCircle2, accent: 'text-[#0D8A7C] bg-[#12B8A6]/15' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white border border-[#DCE4F0] rounded-2xl p-5 flex items-center justify-between shadow-xs">
              <div>
                <p className="text-xs sm:text-sm font-semibold text-[#63738A]">{c.label}</p>
                <p className="text-3xl font-extrabold text-[#182B49] mt-1.5 tabular-nums">{c.value}</p>
              </div>
              <div className={`p-3 rounded-2xl ${c.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#DCE4F0] rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-5 h-5 text-[#63738A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Order ID, customer, product..."
              className="w-full min-h-[48px] pl-11 pr-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] placeholder-[#63738A]/70 focus:outline-none focus:bg-white focus:border-[#2457E6]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] font-medium focus:outline-none focus:bg-white focus:border-[#2457E6]"
          >
            <option value="All">All Statuses</option>
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="min-h-[48px] px-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#2457E6] text-white text-[15px] font-bold hover:bg-[#1D48C4] transition-colors cursor-pointer shrink-0 shadow-sm shadow-[#2457E6]/25"
        >
          <Plus className="w-5 h-5" />
          New Order
        </button>
      </div>

      {/* Orders Table */}
      <div className="bg-white border border-[#DCE4F0] rounded-2xl shadow-xs overflow-hidden">
        {filteredOrders.length === 0 ? (
          <EmptyStateIllustration
            title="No matching orders found"
            description="Try adjusting your search or create a new customer order."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DCE4F0] bg-[#F5F7FA] text-xs uppercase tracking-wider text-[#63738A]">
                  <th className="py-4 px-4 font-bold">Order ID</th>
                  <th className="py-4 px-4 font-bold">Customer</th>
                  <th className="py-4 px-4 font-bold">Product</th>
                  <th className="py-4 px-4 font-bold">Qty</th>
                  <th className="py-4 px-4 font-bold">Pickup</th>
                  <th className="py-4 px-4 font-bold">Delivery</th>
                  <th className="py-4 px-4 font-bold">Date</th>
                  <th className="py-4 px-4 font-bold">Status</th>
                  <th className="py-4 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4F0] text-[15px]">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#E9F0FF]/35 transition-colors">
                    <td className="py-4 px-4 font-bold text-[#2457E6] whitespace-nowrap">
                      {order.id}
                    </td>
                    <td className="py-4 px-4 text-[#182B49] font-semibold max-w-[170px] truncate">
                      {order.customerName}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2.5">
                        <ProductThumbnail name={order.productName} size="sm" />
                        <span className="text-[#182B49] font-medium max-w-[150px] truncate">
                          {order.productName}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-[#182B49] font-semibold tabular-nums">
                      {order.quantity}
                    </td>
                    <td className="py-4 px-4 text-[#63738A] whitespace-nowrap">
                      {order.pickupLocation}
                    </td>
                    <td className="py-4 px-4 text-[#63738A] max-w-[180px] truncate">
                      {order.deliveryAddress}
                    </td>
                    <td className="py-4 px-4 text-[#63738A] tabular-nums whitespace-nowrap">
                      {order.orderDate}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(order)}
                          className="p-2.5 rounded-xl text-[#63738A] hover:text-[#2457E6] hover:bg-[#E9F0FF] transition-colors cursor-pointer"
                          title="Edit order"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(order)}
                          className="p-2.5 rounded-xl text-[#63738A] hover:text-[#BE123C] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                          title="Delete order"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Order Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingOrder ? `Edit Order ${editingOrder.id}` : 'Create New Order'}
        subtitle="Enter customer and consignment order details"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FDA4AF] text-sm font-medium text-[#BE123C]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Customer Name *
              </label>
              <input
                type="text"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                placeholder="e.g. Apex Precision Components"
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] focus:outline-none focus:bg-white focus:border-[#2457E6]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Product Name *
              </label>
              <input
                type="text"
                value={form.productName}
                onChange={(e) => setForm({ ...form, productName: e.target.value })}
                placeholder="e.g. CNC Machined Valves"
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] focus:outline-none focus:bg-white focus:border-[#2457E6]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Quantity *
              </label>
              <input
                type="number"
                min="1"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] focus:outline-none focus:bg-white focus:border-[#2457E6]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Pickup Location *
              </label>
              <input
                type="text"
                value={form.pickupLocation}
                onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })}
                placeholder="e.g. Chennai, TN"
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] focus:outline-none focus:bg-white focus:border-[#2457E6]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Order Date
              </label>
              <input
                type="date"
                value={form.orderDate}
                onChange={(e) => setForm({ ...form, orderDate: e.target.value })}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] focus:outline-none focus:bg-white focus:border-[#2457E6]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Delivery Address *
              </label>
              <input
                type="text"
                value={form.deliveryAddress}
                onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })}
                placeholder="e.g. Peenya Industrial Area, Bengaluru, KA"
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] focus:outline-none focus:bg-white focus:border-[#2457E6]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Order Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] focus:outline-none focus:bg-white focus:border-[#2457E6]"
              >
                {ORDER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-5 border-t border-[#DCE4F0]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[48px] px-5 text-[15px] font-semibold rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] hover:bg-[#E9F0FF] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[48px] px-6 text-[15px] font-bold rounded-xl bg-[#2457E6] text-white hover:bg-[#1D48C4] cursor-pointer"
            >
              {editingOrder ? 'Save Changes' : 'Create Order'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteOrder(deleteTarget.id)}
        title="Delete Order"
        message={`Are you sure you want to delete order ${deleteTarget?.id} (${deleteTarget?.customerName})?`}
      />
    </div>
  );
}
