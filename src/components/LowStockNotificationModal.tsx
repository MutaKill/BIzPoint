import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  X,
  AlertTriangle,
  Package,
  Plus,
  ArrowRight,
  CheckCircle,
  Filter,
} from 'lucide-react';
import { ProductCategory } from '../types';

interface LowStockNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToStock?: () => void;
}

export const LowStockNotificationModal: React.FC<LowStockNotificationModalProps> = ({
  isOpen,
  onClose,
  onNavigateToStock,
}) => {
  const { products, adjustStock } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>('all');
  const [successRestockedId, setSuccessRestockedId] = useState<string | null>(null);

  if (!isOpen) return null;

  // Filter products where stock <= minStock
  const lowStockProducts = products.filter((p) => p.stock <= p.minStock);

  const filteredItems = lowStockProducts.filter((p) => {
    if (selectedCategory === 'all') return true;
    return p.category === selectedCategory;
  });

  const categoryCounts: Record<string, number> = {
    all: lowStockProducts.length,
    makanan: lowStockProducts.filter((p) => p.category === 'makanan').length,
    minuman: lowStockProducts.filter((p) => p.category === 'minuman').length,
    atk: lowStockProducts.filter((p) => p.category === 'atk').length,
    seragam: lowStockProducts.filter((p) => p.category === 'seragam').length,
    merchandise: lowStockProducts.filter((p) => p.category === 'merchandise').length,
    jasa: lowStockProducts.filter((p) => p.category === 'jasa').length,
  };

  const handleQuickRestock = (productId: string, amount: number = 10) => {
    adjustStock(productId, amount);
    setSuccessRestockedId(productId);
    setTimeout(() => {
      setSuccessRestockedId(null);
    }, 1500);
  };

  const formatRp = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[88vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 bg-amber-50 border-b border-amber-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-amber-950">
                Peringatan Stok Menipis per Kategori
              </h2>
              <p className="text-xs text-amber-800">
                {lowStockProducts.length} barang di bawah ambang batas minimal stok
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Tabs Filter */}
        <div className="p-3 bg-slate-50 border-b border-slate-200 overflow-x-auto no-scrollbar flex items-center gap-1.5">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
              selectedCategory === 'all'
                ? 'bg-blue-700 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <span>Semua Kategori</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/20">
              {categoryCounts.all}
            </span>
          </button>

          {(['makanan', 'minuman', 'atk', 'seragam', 'merchandise', 'jasa'] as ProductCategory[]).map(
            (cat) => {
              const count = categoryCounts[cat] || 0;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                    selectedCategory === cat
                      ? 'bg-blue-700 text-white shadow-sm'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  <span className="capitalize">{cat}</span>
                  {count > 0 && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        selectedCategory === cat
                          ? 'bg-black/20'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            }
          )}
        </div>

        {/* List of Low Stock Products */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3">
          {filteredItems.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
              <h3 className="text-sm font-bold text-slate-900">
                Stok Kategori Ini Aman!
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Semua item pada kategori ini berada di atas batas minimal stok.
              </p>
            </div>
          ) : (
            filteredItems.map((prod) => {
              const isOut = prod.stock <= 0;
              const isJustRestocked = successRestockedId === prod.id;

              return (
                <div
                  key={prod.id}
                  className={`p-3.5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isOut
                      ? 'border-rose-200 bg-rose-50/40'
                      : 'border-amber-200 bg-amber-50/30'
                  }`}
                >
                  {/* Left Info */}
                  <div className="flex items-center gap-3">
                    <img
                      src={prod.imageUrl}
                      alt={prod.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover bg-slate-200 shrink-0 border border-slate-200"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold text-slate-500">
                          {prod.code}
                        </span>
                        <span className="text-[10px] uppercase font-bold text-blue-700 bg-blue-50 px-2 py-0.2 rounded">
                          {prod.category}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 mt-0.5">
                        {prod.name}
                      </h4>
                      <div className="flex items-center gap-2 mt-1 text-xs">
                        <span className="text-slate-500">
                          Harga Jual: {formatRp(prod.sellingPrice)}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="text-slate-500">
                          Min. Stok: <strong className="text-slate-800">{prod.minStock}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right Status & Restock Action */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/60">
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block uppercase font-bold">
                        Stok Saat Ini
                      </span>
                      <span
                        className={`text-base font-extrabold tabular-nums ${
                          isOut ? 'text-rose-600' : 'text-amber-600'
                        }`}
                      >
                        {prod.stock} {prod.unit}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleQuickRestock(prod.id, 10)}
                        className="py-1.5 px-3 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1 transition-all active:scale-95"
                        title="Tambah 10 Unit"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+10</span>
                      </button>

                      <button
                        onClick={() => handleQuickRestock(prod.id, 25)}
                        className="py-1.5 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1 transition-all active:scale-95"
                        title="Tambah 25 Unit"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+25</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Koperasi Sekolah BizPoint · Ambang batas otomatis
          </span>
          <div className="flex items-center gap-2">
            {onNavigateToStock && (
              <button
                onClick={() => {
                  onClose();
                  onNavigateToStock();
                }}
                className="py-2 px-3 text-xs font-bold text-blue-700 hover:bg-blue-50 rounded-xl transition-colors flex items-center gap-1"
              >
                <span>Kelola di Tabel Stok</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={onClose}
              className="py-2 px-4 text-xs font-bold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-100"
            >
              Tutup
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
