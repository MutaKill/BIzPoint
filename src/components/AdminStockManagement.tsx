import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Plus,
  Minus,
  Search,
  AlertTriangle,
  AlertCircle,
  Edit2,
  Trash2,
  Check,
  X,
  Layers,
  Utensils,
  Coffee,
  PenTool,
  Shirt,
  Sparkles,
  Printer,
  Boxes,
  RotateCcw,
  RefreshCw,
  Loader2,
  Image as ImageIcon,
} from 'lucide-react';
import { Product, ProductCategory } from '../types';

export const AdminStockManagement: React.FC = () => {
  const {
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    adjustStock,
    refreshProducts,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>('all');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modal State for Add / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form State
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<ProductCategory>('makanan');
  const [formCostPrice, setFormCostPrice] = useState(3000);
  const [formSellingPrice, setFormSellingPrice] = useState(5000);
  const [formStock, setFormStock] = useState(20);
  const [formMinStock, setFormMinStock] = useState(5);
  const [formUnit, setFormUnit] = useState('pcs');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formDescription, setFormDescription] = useState('');

  const formatRp = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  const categories: {
    key: ProductCategory;
    label: string;
    description: string;
    icon: React.ReactNode;
    colorBg: string;
  }[] = [
    {
      key: 'makanan',
      label: 'Makanan & Snack',
      description: 'Roti, biskuit, camilan kemasan',
      icon: <Utensils className="w-4 h-4 text-amber-600" />,
      colorBg: 'bg-amber-50',
    },
    {
      key: 'minuman',
      label: 'Minuman Segar',
      description: 'Air mineral, jus, teh, susu',
      icon: <Coffee className="w-4 h-4 text-cyan-600" />,
      colorBg: 'bg-cyan-50',
    },
    {
      key: 'atk',
      label: 'Alat Tulis & Buku (ATK)',
      description: 'Buku, pulpen, penggaris, map',
      icon: <PenTool className="w-4 h-4 text-indigo-600" />,
      colorBg: 'bg-indigo-50',
    },
    {
      key: 'seragam',
      label: 'Seragam & Atribut',
      description: 'Dasi, topi, badge nama, ikat pinggang',
      icon: <Shirt className="w-4 h-4 text-emerald-600" />,
      colorBg: 'bg-emerald-50',
    },
    {
      key: 'merchandise',
      label: 'Merchandise Sekolah',
      description: 'Gantungan kunci, botol minum, stiker',
      icon: <Sparkles className="w-4 h-4 text-purple-600" />,
      colorBg: 'bg-purple-50',
    },
    {
      key: 'jasa',
      label: 'Cetak & Fotokopi',
      description: 'Cetak tugas, fotokopi kilat, jilid',
      icon: <Printer className="w-4 h-4 text-rose-600" />,
      colorBg: 'bg-rose-50',
    },
  ];

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === 'all' || p.category === selectedCategory;
    const matchesLowStock = onlyLowStock ? p.stock <= p.minStock : true;

    return matchesSearch && matchesCategory && matchesLowStock;
  });

  const getDefaultImageForCategory = (cat: ProductCategory) => {
    if (cat === 'atk' || cat === 'jasa') return '/assets/images/bizpoint_cat_stationery_1790729556476.jpg';
    if (cat === 'seragam') return '/assets/images/bizpoint_cat_uniform_1790729566760.jpg';
    if (cat === 'minuman') return '/assets/images/canteen_ice_tea_1791098548877.jpg';
    return '/assets/images/bizpoint_promo_snack_1790729544287.jpg';
  };

  const handleOpenAddModal = () => {
    setFeedback(null);
    setEditingProduct(null);
    setFormCode(`SKU-${Math.floor(100 + Math.random() * 900)}`);
    setFormName('');
    setFormCategory('makanan');
    setFormCostPrice(3000);
    setFormSellingPrice(5000);
    setFormStock(20);
    setFormMinStock(5);
    setFormUnit('pcs');
    setFormImageUrl('');
    setFormDescription('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (prod: Product) => {
    setFeedback(null);
    setEditingProduct(prod);
    setFormCode(prod.code);
    setFormName(prod.name);
    setFormCategory(prod.category);
    setFormCostPrice(prod.costPrice);
    setFormSellingPrice(prod.sellingPrice);
    setFormStock(prod.stock);
    setFormMinStock(prod.minStock);
    setFormUnit(prod.unit);
    setFormImageUrl(prod.imageUrl);
    setFormDescription(prod.description);
    setIsModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formCode.trim()) return;

    setIsSaving(true);
    setFeedback(null);

    const resolvedImage = formImageUrl.trim() || getDefaultImageForCategory(formCategory);

    if (editingProduct) {
      const res = await updateProduct(editingProduct.id, {
        code: formCode,
        name: formName,
        category: formCategory,
        costPrice: Number(formCostPrice),
        sellingPrice: Number(formSellingPrice),
        stock: Number(formStock),
        minStock: Number(formMinStock),
        unit: formUnit,
        imageUrl: resolvedImage,
        description: formDescription,
      });
      setIsSaving(false);
      if (!res.ok) {
        setFeedback({ type: 'error', message: res.error || 'Gagal menyimpan perubahan barang.' });
        return;
      }
      setFeedback({ type: 'success', message: `Barang "${formName.trim()}" berhasil diperbarui.` });
    } else {
      const res = await addProduct({
        code: formCode,
        name: formName,
        category: formCategory,
        costPrice: Number(formCostPrice),
        sellingPrice: Number(formSellingPrice),
        stock: Number(formStock),
        minStock: Number(formMinStock),
        unit: formUnit,
        imageUrl: resolvedImage,
        description: formDescription,
      });
      setIsSaving(false);
      if (!res.ok) {
        setFeedback({ type: 'error', message: res.error || 'Gagal menambahkan barang baru.' });
        return;
      }
      setFeedback({ type: 'success', message: `Barang "${formName.trim()}" berhasil ditambahkan ke Business Center.` });
    }

    setIsModalOpen(false);
  };

  const handleAdjustStock = async (prod: Product, delta: number) => {
    const res = await adjustStock(prod.id, delta);
    if (!res.ok) {
      setFeedback({ type: 'error', message: res.error || 'Gagal mengubah stok.' });
    }
  };

  const handleDeleteProduct = async (prod: Product) => {
    const res = await deleteProduct(prod.id);
    setConfirmDeleteId(null);
    if (!res.ok) {
      setFeedback({ type: 'error', message: res.error || 'Gagal menghapus barang.' });
      return;
    }
    setFeedback({ type: 'success', message: `Barang "${prod.name}" telah dihapus.` });
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshProducts();
    setIsRefreshing(false);
  };

  const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);
  const totalLowStock = products.filter((p) => p.stock <= p.minStock).length;

  return (
    <div className="space-y-6">
      
      {/* 2-COLUMN LAYOUT: FILTER KATEGORI + TABEL MANAJEMEN STOK */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        
        {/* KOLOM KIRI: FILTER KATEGORI */}
        <div className="xl:col-span-3 space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-blue-700 text-white flex items-center justify-center shadow-xs">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Daftar Jenis Barang
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Kategori & Filter Stok Fisik
                  </p>
                </div>
              </div>

              {totalLowStock > 0 && (
                <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 text-amber-600" />
                  <span>{totalLowStock} Menipis</span>
                </span>
              )}
            </div>

            {/* Tombol 'Semua Jenis Barang' */}
            <button
              onClick={() => {
                setSelectedCategory('all');
                setOnlyLowStock(false);
              }}
              className={`w-full mt-3.5 p-3 rounded-2xl border text-left transition-all flex items-center justify-between ${
                selectedCategory === 'all' && !onlyLowStock
                  ? 'bg-blue-700 text-white border-blue-700 shadow-sm'
                  : 'bg-slate-50 border-slate-200/80 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                    selectedCategory === 'all' && !onlyLowStock
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-blue-700 border border-slate-200'
                  }`}
                >
                  <Boxes className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold block">
                    Semua Jenis Barang
                  </span>
                  <span
                    className={`text-[10px] block ${
                      selectedCategory === 'all' && !onlyLowStock
                        ? 'text-blue-100'
                        : 'text-slate-500'
                    }`}
                  >
                    {products.length} SKU · {totalUnits} Unit Fisik
                  </span>
                </div>
              </div>
              <span
                className={`text-[11px] font-extrabold font-mono px-2 py-0.5 rounded-lg ${
                  selectedCategory === 'all' && !onlyLowStock
                    ? 'bg-white/20 text-white'
                    : 'bg-white text-slate-700 border border-slate-200'
                }`}
              >
                {products.length}
              </span>
            </button>

            {/* List Kategori Barang */}
            <div className="space-y-2 mt-3">
              {categories.map((cat) => {
                const catItems = products.filter((p) => p.category === cat.key);
                const catStock = catItems.reduce((acc, p) => acc + p.stock, 0);
                const catLowCount = catItems.filter((p) => p.stock <= p.minStock).length;
                const isSelected = selectedCategory === cat.key && !onlyLowStock;

                return (
                  <div
                    key={cat.key}
                    onClick={() => {
                      setSelectedCategory(cat.key);
                      setOnlyLowStock(false);
                    }}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20 shadow-xs'
                        : 'border-slate-200/70 bg-white hover:border-slate-300 hover:bg-slate-50/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-xl ${cat.colorBg} flex items-center justify-center shrink-0`}>
                          {cat.icon}
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 leading-tight">
                            {cat.label}
                          </h4>
                          <span className="text-[10px] text-slate-500 block mt-0.5">
                            {catItems.length} Produk · {catStock} Unit
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {catLowCount > 0 ? (
                          <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                            ⚠️ {catLowCount}
                          </span>
                        ) : (
                          <span className="text-emerald-700 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50">
                            Aman
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Filter Khusus Stok Menipis */}
            <div className="pt-3.5 mt-3 border-t border-slate-100 space-y-2">
              <button
                onClick={() => setOnlyLowStock(!onlyLowStock)}
                className={`w-full py-2.5 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-between ${
                  onlyLowStock
                    ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                    : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Hanya Tampilkan Stok Menipis</span>
                </div>
                <span className="font-mono text-[10px] bg-white/20 px-2 py-0.5 rounded">
                  {totalLowStock}
                </span>
              </button>

              <button
                onClick={handleOpenAddModal}
                className="w-full py-2.5 px-3 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Produk Baru</span>
              </button>
            </div>
          </div>
        </div>

        {/* KOLOM KANAN: TABEL DAFTAR BARANG */}
        <div className="xl:col-span-9 space-y-4">
          
          {/* Feedback Banner */}
          {feedback && !isModalOpen && (
            <div
              className={`rounded-2xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-2 border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              <div className="flex items-center gap-2">
                {feedback.type === 'success' ? (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{feedback.message}</span>
              </div>
              <button
                onClick={() => setFeedback(null)}
                className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
                aria-label="Tutup notifikasi"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Header & Search */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode SKU atau nama barang..."
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-blue-600 focus:bg-white"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-2 text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="flex items-center flex-wrap gap-2">
              <span className="text-xs text-slate-500">
                Total: <strong className="text-slate-800">{filteredProducts.length}</strong> produk
              </span>
              {(selectedCategory !== 'all' || onlyLowStock || searchQuery) && (
                <button
                  onClick={() => {
                    setSelectedCategory('all');
                    setOnlyLowStock(false);
                    setSearchQuery('');
                  }}
                  className="text-xs text-blue-700 font-bold hover:underline flex items-center gap-1 ml-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
              <button
                onClick={() => void handleRefresh()}
                disabled={isRefreshing}
                className="p-2 text-slate-500 hover:text-blue-700 hover:bg-blue-50 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                title="Sinkronkan Stok dari Database"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={handleOpenAddModal}
                className="px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Barang</span>
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200/80 text-slate-400 uppercase tracking-wider font-bold text-[10px]">
                    <th className="py-3 px-4">Barang & Kategori</th>
                    <th className="py-3 px-3 text-right">Harga Modal</th>
                    <th className="py-3 px-3 text-right">Harga Jual</th>
                    <th className="py-3 px-3 text-center">Stok Fisik</th>
                    <th className="py-3 px-3 text-center">Ambang Batas</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredProducts.map((prod) => {
                    const isLow = prod.stock <= prod.minStock;
                    const isOut = prod.stock <= 0;
                    const marginRp = prod.sellingPrice - prod.costPrice;

                    return (
                      <tr key={prod.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={prod.imageUrl}
                              alt={prod.name}
                              className="w-10 h-10 rounded-xl object-cover bg-slate-100 border border-slate-200 shrink-0"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                            <div>
                              <span className="font-bold text-slate-900 block">
                                {prod.name}
                              </span>
                              <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-400">
                                <span className="font-mono text-blue-700 bg-blue-50 px-1 rounded">
                                  {prod.code}
                                </span>
                                <span>·</span>
                                <span className="capitalize">{prod.category}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-3 text-right text-slate-500 tabular-nums">
                          {formatRp(prod.costPrice)}
                        </td>

                        <td className="py-3 px-3 text-right">
                          <span className="font-bold text-blue-900 tabular-nums block">
                            {formatRp(prod.sellingPrice)}
                          </span>
                          <span className="text-[10px] text-emerald-700 font-medium">
                            +{formatRp(marginRp)}
                          </span>
                        </td>

                        <td className="py-3 px-3 text-center">
                          <div className="inline-flex items-center gap-1.5 bg-slate-100 rounded-xl p-1">
                            <button
                              onClick={() => void handleAdjustStock(prod, -1)}
                              disabled={prod.stock <= 0}
                              className="w-6 h-6 rounded-lg bg-white text-slate-700 flex items-center justify-center font-bold hover:bg-slate-200 active:scale-95 shadow-2xs disabled:opacity-40 cursor-pointer"
                              title="Kurangi 1"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-12 text-center font-mono font-bold text-slate-900 tabular-nums">
                              {prod.stock}
                            </span>
                            <button
                              onClick={() => void handleAdjustStock(prod, 1)}
                              className="w-6 h-6 rounded-lg bg-blue-700 text-white flex items-center justify-center font-bold hover:bg-blue-800 active:scale-95 shadow-2xs cursor-pointer"
                              title="Tambah 1"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>

                        <td className="py-3 px-3 text-center font-mono text-slate-500">
                          {prod.minStock} {prod.unit}
                        </td>

                        <td className="py-3 px-3 text-center">
                          {isOut ? (
                            <span className="bg-rose-100 text-rose-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                              Habis
                            </span>
                          ) : isLow ? (
                            <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center justify-center gap-1">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              <span>Menipis</span>
                            </span>
                          ) : (
                            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                              Aman
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-center">
                          {confirmDeleteId === prod.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={() => void handleDeleteProduct(prod)}
                                className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                              >
                                Hapus
                              </button>
                              <button
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => handleOpenEditModal(prod)}
                                className="p-1.5 text-slate-400 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                title="Edit Barang & Stok"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setConfirmDeleteId(prod.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="Hapus Produk"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

        </div>

      </div>

      {/* MODAL ADD / EDIT PRODUCT */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {editingProduct ? 'Ubah Data Barang' : 'Tambah Barang Baru'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveProduct(e)} className="space-y-4">
              {feedback?.type === 'error' && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{feedback.message}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Kode SKU
                  </label>
                  <input
                    type="text"
                    required
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Kategori Barang
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="makanan">Makanan & Snack</option>
                    <option value="minuman">Minuman Segar</option>
                    <option value="atk">Alat Tulis & Buku (ATK)</option>
                    <option value="seragam">Seragam & Atribut</option>
                    <option value="merchandise">Merchandise Sekolah</option>
                    <option value="jasa">Cetak & Fotokopi</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Nama Barang
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Roti Sari Roti Coklat"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Harga Modal (HPP)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formCostPrice}
                    onChange={(e) => setFormCostPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Harga Jual
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formSellingPrice}
                    onChange={(e) => setFormSellingPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Stok Saat Ini
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formStock}
                    onChange={(e) => setFormStock(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Batas Kritis Min.
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formMinStock}
                    onChange={(e) => setFormMinStock(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Satuan
                  </label>
                  <input
                    type="text"
                    required
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    placeholder="pcs / porsi / cup"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  URL Gambar Produk (Opsional)
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <ImageIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={formImageUrl}
                      onChange={(e) => setFormImageUrl(e.target.value)}
                      placeholder="Kosongkan untuk gambar default kategori"
                      className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <img
                    src={formImageUrl.trim() || getDefaultImageForCategory(formCategory)}
                    alt="Preview"
                    className="w-9 h-9 rounded-xl object-cover border border-slate-200 bg-slate-100 shrink-0"
                    onError={(e) => {
                      e.currentTarget.src = getDefaultImageForCategory(formCategory);
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Deskripsi Singkat
                </label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Keterangan singkat produk..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                ></textarea>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingProduct ? 'Simpan Perubahan' : 'Tambahkan ke Inventaris'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
