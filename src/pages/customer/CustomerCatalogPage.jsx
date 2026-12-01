import React, { useState, useMemo } from 'react';
import { Search, ShoppingBag, Package } from 'lucide-react';
import { useLogistics } from '../../context/LogisticsContext';
import { Modal } from '../../components/ui/Modal';
import { EmptyStateIllustration } from '../../components/ui/LogisticsVisuals';
import { ProductThumbnail } from '../../components/ui/ProductThumbnail';

export function CustomerCatalogPage({ onNavigate }) {
  const { user, products, warehouses, addOrder } = useLogistics();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [deliveryAddress, setDeliveryAddress] = useState(user?.city || 'Bengaluru, KA');
  const [error, setError] = useState('');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(products.map((p) => p.category).filter(Boolean)))],
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = categoryFilter === 'All' || p.category === categoryFilter;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sellerName.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [products, search, categoryFilter]);

  const getWh = (id) => warehouses.find((w) => w.id === id);

  const openOrderModal = (product) => {
    setSelectedProduct(product);
    setQuantity(1);
    setDeliveryAddress(user?.city || 'Bengaluru, KA');
    setError('');
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;
    const avail = selectedProduct.stockOnHand - selectedProduct.reservedQty;
    if (Number(quantity) <= 0 || Number(quantity) > avail) {
      setError(`Enter a valid quantity between 1 and ${avail}.`);
      return;
    }
    if (!deliveryAddress.trim()) {
      setError('Delivery address is required.');
      return;
    }

    const res = await addOrder({
      productId: selectedProduct.id,
      quantity: Number(quantity),
      deliveryAddress: deliveryAddress.trim(),
    });
    if (res.ok) {
      setSelectedProduct(null);
      onNavigate('customer-orders');
    } else {
      setError(res.error || 'Could not place order');
    }
  };

  return (
    <div className="space-y-6">
      {/* Search + Category Chips */}
      <div className="bg-white border border-[#DCE4F0] rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-[22px] font-bold text-[#182B49]">Available Products</h2>
            <p className="text-[15px] text-[#63738A] mt-0.5">
              Live warehouse stock across verified LOGITRACK sellers
            </p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="w-5 h-5 text-[#63738A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products, sellers..."
              className="w-full min-h-[48px] pl-11 pr-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] focus:outline-none focus:bg-white focus:border-[#2457E6]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#2457E6] text-white'
                  : 'bg-[#F5F7FA] text-[#63738A] border border-[#DCE4F0] hover:text-[#182B49] hover:bg-[#E9F0FF]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE4F0] rounded-2xl shadow-xs">
          <EmptyStateIllustration
            title="No products match your search"
            description="Try a different keyword or select another category."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((p) => {
            const avail = p.stockOnHand - p.reservedQty;
            const wh = getWh(p.warehouseId);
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

                  <h3 className="text-xl font-bold text-[#182B49] leading-snug mt-4">{p.name}</h3>

                  <p className="text-[15px] text-[#63738A] mt-3 line-clamp-2">
                    {p.description || 'Standard commercial freight item.'}
                  </p>

                  <div className="mt-5 pt-4 border-t border-[#DCE4F0] space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#63738A]">Seller</span>
                      <span className="text-[#182B49] font-semibold">{p.sellerName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#63738A]">Dispatch Hub</span>
                      <span className="text-[#182B49] font-medium">
                        {wh ? wh.city : p.warehouseId}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#63738A]">Available Stock</span>
                      <span
                        className={`font-bold tabular-nums ${
                          avail > 0 ? 'text-[#0D8A7C]' : 'text-[#BE123C]'
                        }`}
                      >
                        {avail} units
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-[#DCE4F0] flex items-center justify-between">
                  <div>
                    <div className="text-2xl font-extrabold text-[#182B49] tabular-nums">
                      ₹{Number(p.unitPrice).toLocaleString('en-IN')}
                    </div>
                    <div className="text-xs text-[#63738A]">per unit ({p.weightKg} kg)</div>
                  </div>
                  <button
                    type="button"
                    disabled={avail <= 0}
                    onClick={() => openOrderModal(p)}
                    className="min-h-[48px] px-5 inline-flex items-center gap-2 rounded-xl bg-[#2457E6] text-white text-[15px] font-bold hover:bg-[#1D48C4] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-sm shadow-[#2457E6]/25"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    {avail > 0 ? 'Place Order' : 'Out of Stock'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title={selectedProduct ? `Order ${selectedProduct.name}` : ''}
        subtitle={selectedProduct ? `Sold by ${selectedProduct.sellerName}` : ''}
      >
        {selectedProduct && (
          <form onSubmit={handlePlaceOrder} className="space-y-4">
            {error && (
              <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FDA4AF] text-sm text-[#BE123C]">
                {error}
              </div>
            )}

            <div className="p-4 rounded-xl bg-[#E9F0FF]/70 border border-[#DCE4F0] flex items-center justify-between text-sm">
              <span className="text-[#182B49] font-semibold flex items-center gap-2">
                <Package className="w-5 h-5 text-[#2457E6]" /> Available to order
              </span>
              <span className="font-bold text-[#0D8A7C] tabular-nums">
                {selectedProduct.stockOnHand - selectedProduct.reservedQty} units
              </span>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Quantity *
              </label>
              <input
                type="number"
                min="1"
                max={selectedProduct.stockOnHand - selectedProduct.reservedQty}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#182B49] mb-1.5">
                Delivery Address *
              </label>
              <input
                type="text"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Street, Industrial Area, City"
                className="w-full min-h-[48px] px-4 text-[15px] rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49]"
              />
            </div>

            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] flex items-center justify-between text-base">
              <span className="text-[#63738A] font-medium">Estimated Total</span>
              <span className="font-extrabold text-[#182B49] tabular-nums">
                ₹{(Number(quantity || 0) * selectedProduct.unitPrice).toLocaleString('en-IN')}
              </span>
            </div>

            <div className="flex justify-end gap-3 pt-5 border-t border-[#DCE4F0]">
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="min-h-[48px] px-5 text-[15px] font-semibold rounded-xl bg-[#F5F7FA] border border-[#DCE4F0] text-[#182B49] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[48px] px-6 text-[15px] font-bold rounded-xl bg-[#2457E6] text-white hover:bg-[#1D48C4] cursor-pointer"
              >
                Confirm Order
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
