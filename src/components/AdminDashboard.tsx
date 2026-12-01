import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  TrendingUp,
  ShoppingBag,
  AlertTriangle,
  Flame,
  Clock,
  ArrowRight,
  CheckCircle2,
  Utensils,
  Coffee,
  PenTool,
  Shirt,
  Sparkles,
  Printer,
  Check,
  Package,
  Wallet,
  Banknote,
  QrCode,
  X,
  AlertCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { AdminProfitChart } from './AdminProfitChart';
import { Order, ProductCategory, TopUpRequest } from '../types';

interface AdminDashboardProps {
  onNavigateTab: (tab: 'dashboard' | 'kasir' | 'kurir' | 'transaksi' | 'stok' | 'siswa' | 'akun') => void;
  onOpenLowStock: () => void;
  onOpenReceipt: (order: Order) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onNavigateTab,
  onOpenLowStock,
  onOpenReceipt,
}) => {
  const {
    profitStats,
    getLowStockProducts,
    orders,
    products,
    updatePaymentStatus,
    updateOrderStatus,
    topUpRequests,
    pendingTopUpCount,
    approveTopUp,
    rejectTopUp,
  } = useApp();

  const [topUpFilterStatus, setTopUpFilterStatus] = useState<'menunggu' | 'disetujui' | 'ditolak' | 'semua'>('menunggu');
  const [topUpFilterMethod, setTopUpFilterMethod] = useState<'all' | 'kasir' | 'qris'>('all');
  const [rejectModalTarget, setRejectModalTarget] = useState<TopUpRequest | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('Uang tunai belum diserahkan ke kasir');
  const [customRejectReason, setCustomRejectReason] = useState<string>('');
  const [topUpToast, setTopUpToast] = useState<{ title: string; subtitle: string; type: 'success' | 'reject' } | null>(null);

  const lowStockProducts = getLowStockProducts();
  const lowStockCount = lowStockProducts.length;
  const recentOrders = orders.slice(0, 6);

  const formatRp = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  const handleApproveTopUp = (req: TopUpRequest) => {
    approveTopUp(req.id, 'Kasir Utama');
    setTopUpToast({
      title: 'Top-Up Saldo Berhasil Masuk!',
      subtitle: `Saldo ${req.studentName} (${req.studentClass}) telah bertambah +${formatRp(req.amount)}.`,
      type: 'success',
    });
    try {
      confetti({
        particleCount: 75,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10B981', '#1D4ED8', '#F59E0B'],
      });
    } catch {
      // ignore
    }
    setTimeout(() => setTopUpToast(null), 4000);
  };

  const handleExecuteReject = () => {
    if (!rejectModalTarget) return;
    const finalReason = customRejectReason.trim() || rejectReason;
    rejectTopUp(rejectModalTarget.id, finalReason);
    setTopUpToast({
      title: 'Permintaan Isi Saldo Ditolak',
      subtitle: `Tiket ${rejectModalTarget.referenceCode} ditolak. Alasan: ${finalReason}`,
      type: 'reject',
    });
    setRejectModalTarget(null);
    setCustomRejectReason('');
    setTimeout(() => setTopUpToast(null), 4000);
  };

  const categoryConfig: {
    key: ProductCategory;
    label: string;
    icon: React.ReactNode;
    colorBg: string;
  }[] = [
    {
      key: 'makanan',
      label: 'Makanan & Snack',
      icon: <Utensils className="w-4 h-4 text-amber-600" />,
      colorBg: 'bg-amber-50',
    },
    {
      key: 'minuman',
      label: 'Minuman Segar',
      icon: <Coffee className="w-4 h-4 text-cyan-600" />,
      colorBg: 'bg-cyan-50',
    },
    {
      key: 'atk',
      label: 'Alat Tulis & Buku',
      icon: <PenTool className="w-4 h-4 text-indigo-600" />,
      colorBg: 'bg-indigo-50',
    },
    {
      key: 'seragam',
      label: 'Seragam & Atribut',
      icon: <Shirt className="w-4 h-4 text-emerald-600" />,
      colorBg: 'bg-emerald-50',
    },
    {
      key: 'merchandise',
      label: 'Merchandise',
      icon: <Sparkles className="w-4 h-4 text-purple-600" />,
      colorBg: 'bg-purple-50',
    },
    {
      key: 'jasa',
      label: 'Cetak & Fotokopi',
      icon: <Printer className="w-4 h-4 text-rose-600" />,
      colorBg: 'bg-rose-50',
    },
  ];

  const categoryStats = categoryConfig.map((cat) => {
    const catProducts = products.filter((p) => p.category === cat.key);
    const totalStock = catProducts.reduce((sum, p) => sum + p.stock, 0);
    const lowStockItems = catProducts.filter((p) => p.stock <= p.minStock);
    const catRevenueData = profitStats.categoryRevenue.find((c) => c.category === cat.key);
    const revenue = catRevenueData ? catRevenueData.amount : 0;

    return {
      ...cat,
      productsCount: catProducts.length,
      totalStock,
      lowStockCount: lowStockItems.length,
      revenue,
    };
  });

  const totalPhysicalUnits = products.reduce((acc, p) => acc + p.stock, 0);

  return (
    <div className="space-y-6">
      {/* ROW 1: 4 MAIN KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Total Omzet */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block mb-1.5">
              Omzet Penjualan
            </span>
            <span className="text-2xl font-black text-slate-900 tabular-nums">
              {formatRp(profitStats.totalRevenue)}
            </span>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-blue-700 font-semibold">
            <span>{profitStats.paidOrdersCount} transaksi lunas</span>
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>

        {/* Total Laba Bersih */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block mb-1.5">
              Laba Bersih Business Center
            </span>
            <span className="text-2xl font-black text-emerald-600 tabular-nums">
              {formatRp(profitStats.totalProfit)}
            </span>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-emerald-700 font-semibold">
            <span>Margin keuntungan</span>
            <span className="font-mono tabular-nums font-bold">
              {profitStats.profitMarginPercent.toFixed(1)}%
            </span>
          </div>
        </div>

        {/* Status Tagihan */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block mb-1.5">
              Total Pesanan Masuk
            </span>
            <span className="text-2xl font-black text-slate-900 tabular-nums">
              {orders.length} Pesanan
            </span>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="font-semibold text-amber-700">
              {profitStats.pendingPaymentCount} belum lunas
            </span>
            <ShoppingBag className="w-4 h-4 text-slate-400" />
          </div>
        </div>

        {/* Notifikasi Stok Menipis */}
        <button
          type="button"
          onClick={onOpenLowStock}
          className="bg-white p-5 rounded-2xl border border-amber-200/90 flex flex-col justify-between text-left cursor-pointer hover:border-amber-400 transition-colors group"
        >
          <div>
            <span className="text-xs font-semibold text-amber-700 block mb-1.5">
              Peringatan Stok Menipis
            </span>
            <span className="text-2xl font-black text-amber-600 tabular-nums">
              {lowStockCount} Produk
            </span>
          </div>
          <div className="mt-4 pt-3 border-t border-amber-100 flex items-center justify-between text-xs text-amber-800 font-semibold group-hover:underline">
            <span>Periksa stok segera</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
        </button>
      </div>

      {/* ROW 2: PROFIT CHART & TOP SELLING PRODUCTS */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7">
          <AdminProfitChart />
        </div>

        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Flame className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Produk Paling Laku
                  </h3>
                  <p className="text-xs text-slate-500">
                    5 barang dengan penjualan tertinggi
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-slate-400">
                Top 5
              </span>
            </div>

            <div className="space-y-4">
              {profitStats.topSellingProducts.slice(0, 5).map((item, idx) => {
                const maxSold = profitStats.topSellingProducts[0]?.soldCount || 1;
                const percent = Math.round((item.soldCount / maxSold) * 100);

                return (
                  <div key={item.product.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 h-5 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center text-[11px] font-bold font-mono shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-semibold text-slate-800 truncate">
                          {item.product.name}
                        </span>
                      </div>
                      <span className="font-bold text-slate-900 tabular-nums shrink-0 ml-2">
                        {item.soldCount} {item.product.unit}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          style={{ width: `${percent}%` }}
                          className={`h-full rounded-full ${
                            idx === 0
                              ? 'bg-blue-700'
                              : idx === 1
                              ? 'bg-blue-500'
                              : 'bg-slate-400'
                          }`}
                        />
                      </div>
                      <span className="text-[11px] text-emerald-700 font-semibold tabular-nums shrink-0">
                        +{formatRp(item.profit)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 mt-5 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onNavigateTab('stok')}
              className="w-full py-2 px-4 text-xs font-bold text-blue-700 hover:bg-blue-50 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Kelola Stok & Barang</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ROW 3: RINGKASAN KATEGORI INVENTARIS */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Ringkasan Stok per Kategori
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {products.length} SKU barang · {totalPhysicalUnits} total unit fisik di Business Center
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('stok')}
            className="text-xs font-bold text-blue-700 hover:underline flex items-center gap-1 self-start sm:self-auto cursor-pointer"
          >
            <Package className="w-3.5 h-3.5" />
            <span>Kelola Semua Stok</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
          {categoryStats.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => onNavigateTab('stok')}
              className="p-3.5 rounded-xl border border-slate-200/80 hover:border-blue-300 hover:bg-slate-50/70 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`w-8 h-8 rounded-lg ${cat.colorBg} flex items-center justify-center shrink-0`}>
                  {cat.icon}
                </div>
                <span
                  className={`text-[11px] font-bold ${
                    cat.lowStockCount > 0 ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {cat.lowStockCount > 0 ? `${cat.lowStockCount} menipis` : 'Aman'}
                </span>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-900 truncate">
                  {cat.label}
                </h4>
                <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 tabular-nums">
                  <span>{cat.productsCount} item</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-slate-700">{cat.totalStock} stok</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* ROW 4: KONFIRMASI PERMINTAAN ISI SALDO SISWA (TOP-UP MASUK) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Konfirmasi Isi Saldo Siswa (Top-Up BizPay)
              </h3>
              <p className="text-xs text-slate-500">
                Validasi pembayaran via Setor Kasir atau QRIS sebelum saldo siswa dikreditkan
              </p>
            </div>
          </div>

          <div className="text-xs font-semibold">
            {pendingTopUpCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>{pendingTopUpCount} Menunggu Konfirmasi</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Semua Saldo Terverifikasi</span>
              </span>
            )}
          </div>
        </div>

        {/* Filter Tabs for Top-Up */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs">
            <button
              type="button"
              onClick={() => setTopUpFilterStatus('menunggu')}
              className={`py-1.5 px-3 rounded-lg font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                topUpFilterStatus === 'menunggu'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Menunggu</span>
              {pendingTopUpCount > 0 && (
                <span className="font-mono font-bold text-amber-700">
                  ({pendingTopUpCount})
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTopUpFilterStatus('disetujui')}
              className={`py-1.5 px-3 rounded-lg font-semibold transition-colors cursor-pointer ${
                topUpFilterStatus === 'disetujui'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Disetujui ({topUpRequests.filter((r) => r.status === 'disetujui').length})
            </button>
            <button
              type="button"
              onClick={() => setTopUpFilterStatus('ditolak')}
              className={`py-1.5 px-3 rounded-lg font-semibold transition-colors cursor-pointer ${
                topUpFilterStatus === 'ditolak'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ditolak ({topUpRequests.filter((r) => r.status === 'ditolak').length})
            </button>
            <button
              type="button"
              onClick={() => setTopUpFilterStatus('semua')}
              className={`py-1.5 px-3 rounded-lg font-semibold transition-colors cursor-pointer ${
                topUpFilterStatus === 'semua'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua ({topUpRequests.length})
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Metode:</span>
            <select
              value={topUpFilterMethod}
              onChange={(e) => setTopUpFilterMethod(e.target.value as 'all' | 'kasir' | 'qris')}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">Semua Metode</option>
              <option value="kasir">Setor di Kasir (Tunai)</option>
              <option value="qris">Bayar Lewat QR (QRIS)</option>
            </select>
          </div>
        </div>

        {(() => {
          const filtered = topUpRequests.filter((req) => {
            const matchStatus =
              topUpFilterStatus === 'semua'
                ? true
                : topUpFilterStatus === 'menunggu'
                ? req.status === 'menunggu_konfirmasi'
                : req.status === topUpFilterStatus;
            const matchMethod =
              topUpFilterMethod === 'all' ? true : req.method === topUpFilterMethod;
            return matchStatus && matchMethod;
          });

          if (filtered.length === 0) {
            return (
              <div className="p-6 bg-slate-50 rounded-xl border border-slate-200/80 text-center text-xs text-slate-500 space-y-1">
                <p className="font-semibold text-slate-700">
                  Tidak ada pengajuan isi saldo pada filter ini.
                </p>
                <p className="text-slate-400">
                  {topUpFilterStatus === 'menunggu'
                    ? 'Semua pengajuan telah divalidasi oleh petugas kasir.'
                    : 'Belum ada catatan mutasi saldo untuk kriteria yang dipilih.'}
                </p>
              </div>
            );
          }

          return (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Kode Ref</th>
                    <th className="py-2.5 px-3">Nama Siswa & Kelas</th>
                    <th className="py-2.5 px-3 text-right">Nominal</th>
                    <th className="py-2.5 px-3">Metode</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Catatan / Waktu</th>
                    <th className="py-2.5 px-3 text-center">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((req) => (
                    <tr
                      key={req.id}
                      className={`transition-colors ${
                        req.status === 'menunggu_konfirmasi'
                          ? 'hover:bg-amber-50/40 bg-amber-50/15'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-3 px-3 font-mono font-bold text-blue-700 whitespace-nowrap">
                        {req.referenceCode}
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-bold text-slate-900 block">
                          {req.studentName}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {req.studentClass} · {req.studentNis}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                        +{formatRp(req.amount)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {req.method === 'kasir' ? (
                          <span className="inline-flex items-center gap-1.5 text-amber-800 font-semibold">
                            <Banknote className="w-3.5 h-3.5 text-amber-600" />
                            <span>Setor di Kasir</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-blue-800 font-semibold">
                            <QrCode className="w-3.5 h-3.5 text-blue-600" />
                            <span>QRIS</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {req.status === 'menunggu_konfirmasi' ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Menunggu Bayar</span>
                          </span>
                        ) : req.status === 'disetujui' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <Check className="w-3.5 h-3.5" />
                            <span>Lunas</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                            <X className="w-3.5 h-3.5" />
                            <span>Ditolak</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-500">
                        <span className="block truncate max-w-[180px] text-slate-700">
                          {req.notes || '-'}
                        </span>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {new Date(req.createdAt).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          WIB
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        {req.status === 'menunggu_konfirmasi' ? (
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleApproveTopUp(req)}
                              className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Setujui</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectModalTarget(req);
                                setRejectReason('Uang tunai belum diserahkan ke kasir');
                                setCustomRejectReason('');
                              }}
                              className="py-1.5 px-2.5 text-rose-600 hover:bg-rose-50 border border-rose-200 text-[11px] font-bold rounded-lg transition-colors cursor-pointer"
                            >
                              Tolak
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            {req.status === 'disetujui'
                              ? `Oleh ${req.confirmedBy || 'Kasir'}`
                              : 'Dibatalkan'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })()}
      </div>

      {/* ROW 5: AKTIVITAS TRANSAKSI TERBARU */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Aktivitas Transaksi Terbaru
              </h3>
              <p className="text-xs text-slate-500">
                Pembayaran pesanan siswa yang masuk ke kasir
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('transaksi')}
            className="text-xs font-bold text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Lihat Semua Laporan</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                <th className="py-2.5 px-3">Invoice</th>
                <th className="py-2.5 px-3">Siswa & Kelas</th>
                <th className="py-2.5 px-3">Penerimaan</th>
                <th className="py-2.5 px-3 text-right">Total Bayar</th>
                <th className="py-2.5 px-3">Metode</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentOrders.map((order) => {
                const isPaid = order.paymentStatus === 'lunas';
                return (
                  <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-blue-700 whitespace-nowrap">
                      {order.invoiceNumber}
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-bold text-slate-900 block">
                        {order.studentName}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {order.studentClass}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {order.fulfillmentType === 'antar'
                        ? `Antar (${order.deliveryLocation || 'Kelas'})`
                        : 'Ambil di Kasir'}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatRp(order.totalAmount)}
                    </td>
                    <td className="py-3 px-3 uppercase font-semibold text-[11px] text-slate-600">
                      {order.paymentMethod === 'saldo' ? 'BizPay' : order.paymentMethod}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex flex-col gap-0.5">
                        <span
                          className={`text-xs font-bold ${
                            isPaid
                              ? 'text-emerald-700'
                              : order.paymentStatus === 'menunggu_konfirmasi'
                              ? 'text-blue-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {isPaid
                            ? 'Lunas'
                            : order.paymentStatus === 'menunggu_konfirmasi'
                            ? 'Cek QRIS'
                            : 'Belum Lunas'}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500">
                          {order.orderStatus === 'selesai'
                            ? order.fulfillmentType === 'antar'
                              ? 'Pesanan Sampai'
                              : 'Selesai'
                            : order.orderStatus === 'diantar'
                            ? 'Sedang Diantar'
                            : order.orderStatus === 'siap_diambil'
                            ? 'Siap Diambil'
                            : order.orderStatus === 'diproses'
                            ? 'Diproses Admin'
                            : 'Menunggu Konfirmasi'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        {!isPaid ? (
                          <button
                            type="button"
                            onClick={() => updatePaymentStatus(order.id, 'lunas')}
                            className="py-1 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg transition-colors cursor-pointer"
                          >
                            Konfirmasi Bayar
                          </button>
                        ) : order.orderStatus === 'pending' ? (
                          <button
                            type="button"
                            onClick={() => updateOrderStatus(order.id, 'diproses')}
                            className="py-1 px-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] rounded-lg transition-colors cursor-pointer"
                          >
                            Konfirmasi Pesanan
                          </button>
                        ) : order.orderStatus === 'diproses' ? (
                          order.fulfillmentType === 'antar' ? (
                            <span className="text-[11px] font-semibold text-blue-700">
                              Siap Diantar Kurir
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(order.id, 'siap_diambil')}
                              className="py-1 px-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] rounded-lg transition-colors cursor-pointer"
                            >
                              Siap Diambil
                            </button>
                          )
                        ) : order.orderStatus === 'siap_diambil' ? (
                          <button
                            type="button"
                            onClick={() => updateOrderStatus(order.id, 'selesai')}
                            className="py-1 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg transition-colors cursor-pointer"
                          >
                            Selesai
                          </button>
                        ) : order.orderStatus === 'diantar' ? (
                          <span className="text-[11px] font-semibold text-indigo-700">
                            Diantar Kurir
                          </span>
                        ) : null}

                        <button
                          type="button"
                          onClick={() => onOpenReceipt(order)}
                          className="text-xs font-bold text-blue-700 hover:bg-blue-50 px-2 py-1 rounded-lg cursor-pointer"
                        >
                          Struk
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

      {/* REJECT MODAL DIALOG */}
      {rejectModalTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-rose-50/60">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                  <X className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Tolak Pengajuan Isi Saldo
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    {rejectModalTarget.referenceCode} · {rejectModalTarget.studentName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRejectModalTarget(null)}
                className="w-8 h-8 rounded-full bg-white text-slate-400 hover:text-slate-700 flex items-center justify-center border border-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs text-slate-700 flex justify-between">
                <span>Nominal Dibatalkan:</span>
                <strong className="text-rose-700 font-black tabular-nums">
                  {formatRp(rejectModalTarget.amount)}
                </strong>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-900 block mb-2">
                  Pilih Alasan Penolakan:
                </label>
                <div className="space-y-1.5">
                  {[
                    'Uang tunai belum diserahkan ke kasir',
                    'Bukti transfer QRIS tidak ditemukan / belum masuk',
                    'Nominal transfer tidak cocok dengan tiket',
                    'Permintaan dibatalkan atas permintaan siswa',
                  ].map((r) => (
                    <label
                      key={r}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer text-xs transition-colors ${
                        rejectReason === r && !customRejectReason
                          ? 'border-rose-500 bg-rose-50/50 font-bold text-rose-950'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name="rejectReason"
                        checked={rejectReason === r && !customRejectReason}
                        onChange={() => {
                          setRejectReason(r);
                          setCustomRejectReason('');
                        }}
                        className="text-rose-600 focus:ring-rose-500"
                      />
                      <span>{r}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">
                  Atau tulis alasan lain (opsional):
                </label>
                <input
                  type="text"
                  value={customRejectReason}
                  onChange={(e) => setCustomRejectReason(e.target.value)}
                  placeholder="Contoh: Jam layanan kasir sudah tutup..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectModalTarget(null)}
                  className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleExecuteReject}
                  className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  Konfirmasi Tolak
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOAST FEEDBACK FOR TOP-UP CONFIRMATION */}
      {topUpToast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm">
          <div
            className={`p-4 rounded-2xl shadow-xl border flex items-start gap-3 ${
              topUpToast.type === 'success'
                ? 'bg-emerald-950 text-white border-emerald-800'
                : 'bg-slate-900 text-white border-slate-800'
            }`}
          >
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                topUpToast.type === 'success'
                  ? 'bg-emerald-500 text-white'
                  : 'bg-rose-500 text-white'
              }`}
            >
              {topUpToast.type === 'success' ? (
                <Check className="w-5 h-5 stroke-[3]" />
              ) : (
                <AlertCircle className="w-5 h-5" />
              )}
            </div>
            <div className="flex-1">
              <h4 className="text-xs font-black">{topUpToast.title}</h4>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                {topUpToast.subtitle}
              </p>
            </div>
            <button
              onClick={() => setTopUpToast(null)}
              className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
