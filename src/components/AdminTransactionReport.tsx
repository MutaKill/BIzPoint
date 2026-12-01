import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Search,
  CheckCircle,
  Clock,
  MapPin,
  Store,
  QrCode,
  Banknote,
  Wallet,
  Receipt,
  Check,
  Send,
  XCircle,
  Filter,
  RefreshCw,
  ExternalLink,
  AlertCircle,
  X,
} from 'lucide-react';
import { Order, PaymentStatus, OrderStatus, FulfillmentType, TopUpRequest } from '../types';
import confetti from 'canvas-confetti';

interface AdminTransactionReportProps {
  onOpenReceipt: (order: Order) => void;
  onOpenQris: (order: Order) => void;
}

export const AdminTransactionReport: React.FC<AdminTransactionReportProps> = ({
  onOpenReceipt,
  onOpenQris,
}) => {
  const {
    orders,
    updatePaymentStatus,
    updateOrderStatus,
    topUpRequests,
    approveTopUp,
    rejectTopUp,
    pendingTopUpCount,
  } = useApp();

  const [reportSection, setReportSection] = useState<'belanja' | 'topup'>('belanja');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPayment, setFilterPayment] = useState<PaymentStatus | 'all'>('all');
  const [filterFulfillment, setFilterFulfillment] = useState<FulfillmentType | 'all'>('all');
  const [justConfirmedId, setJustConfirmedId] = useState<string | null>(null);

  // Top-Up report filter states
  const [topUpSearch, setTopUpSearch] = useState('');
  const [topUpStatusFilter, setTopUpStatusFilter] = useState<'all' | 'menunggu_konfirmasi' | 'disetujui' | 'ditolak'>('all');
  const [topUpMethodFilter, setTopUpMethodFilter] = useState<'all' | 'kasir' | 'qris'>('all');
  const [rejectTarget, setRejectTarget] = useState<TopUpRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('Uang tunai belum diserahkan ke kasir');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const formatRp = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.studentClass.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (order.deliveryLocation || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesPayment =
      filterPayment === 'all' || order.paymentStatus === filterPayment;

    const matchesFulfillment =
      filterFulfillment === 'all' || order.fulfillmentType === filterFulfillment;

    return matchesSearch && matchesPayment && matchesFulfillment;
  });

  const filteredTopUps = topUpRequests.filter((req) => {
    const matchSearch =
      req.referenceCode.toLowerCase().includes(topUpSearch.toLowerCase()) ||
      req.studentName.toLowerCase().includes(topUpSearch.toLowerCase()) ||
      req.studentClass.toLowerCase().includes(topUpSearch.toLowerCase()) ||
      req.studentNis.includes(topUpSearch);
    const matchStatus =
      topUpStatusFilter === 'all' || req.status === topUpStatusFilter;
    const matchMethod =
      topUpMethodFilter === 'all' || req.method === topUpMethodFilter;
    return matchSearch && matchStatus && matchMethod;
  });

  const totalApprovedTopUp = topUpRequests
    .filter((r) => r.status === 'disetujui')
    .reduce((sum, r) => sum + r.amount, 0);

  const handleConfirmPaid = (order: Order) => {
    updatePaymentStatus(order.id, 'lunas');
    setJustConfirmedId(order.id);

    try {
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#10B981', '#1D4ED8', '#F59E0B'],
      });
    } catch {
      // ignore
    }

    setTimeout(() => {
      setJustConfirmedId(null);
    }, 1500);
  };

  const handleApprove = (req: TopUpRequest) => {
    approveTopUp(req.id, 'Kasir Utama');
    setToastMsg(`Saldo ${req.studentName} berhasil bertambah +${formatRp(req.amount)}!`);
    try {
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#10B981', '#1D4ED8', '#F59E0B'],
      });
    } catch {
      // ignore
    }
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleExecuteReject = () => {
    if (!rejectTarget) return;
    rejectTopUp(rejectTarget.id, rejectReason);
    setToastMsg(`Tiket ${rejectTarget.referenceCode} ditolak.`);
    setRejectTarget(null);
    setTimeout(() => setToastMsg(null), 3500);
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      
      {/* Header & Section Switcher */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-4">
        
        {/* Main Section Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setReportSection('belanja')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                reportSection === 'belanja'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Receipt className="w-4 h-4" />
              <span>Transaksi Penjualan Barang ({orders.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setReportSection('topup')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                reportSection === 'topup'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Wallet className="w-4 h-4 text-emerald-400" />
              <span>Verifikasi & Rekap Isi Saldo</span>
              {pendingTopUpCount > 0 && (
                <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.2 rounded-full font-black animate-pulse">
                  {pendingTopUpCount}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500">
              {reportSection === 'belanja' ? 'Total Transaksi:' : 'Saldo Terkumpul:'}
            </span>
            <span className="font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
              {reportSection === 'belanja'
                ? `${filteredOrders.length} Pesanan`
                : formatRp(totalApprovedTopUp)}
            </span>
          </div>
        </div>

        {/* ========================================================
            TAB 1: LAPORAN BELANJA & PESANAN SISWA
            ======================================================== */}
        {reportSection === 'belanja' && (
          <div className="space-y-4">
            {/* Filter Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              
              {/* Search Box */}
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari invoice, nama siswa, atau kelas..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

              {/* Payment Status Filter */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setFilterPayment('all')}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-semibold transition-colors ${
                    filterPayment === 'all'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Semua Status
                </button>
                <button
                  type="button"
                  onClick={() => setFilterPayment('menunggu_konfirmasi')}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-semibold transition-colors ${
                    filterPayment === 'menunggu_konfirmasi'
                      ? 'bg-white text-amber-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Cek QRIS
                </button>
                <button
                  type="button"
                  onClick={() => setFilterPayment('lunas')}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-semibold transition-colors ${
                    filterPayment === 'lunas'
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Lunas
                </button>
              </div>

              {/* Fulfillment Type Filter */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setFilterFulfillment('all')}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-semibold transition-colors ${
                    filterFulfillment === 'all'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Semua Cara
                </button>
                <button
                  type="button"
                  onClick={() => setFilterFulfillment('ambil')}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-semibold transition-colors ${
                    filterFulfillment === 'ambil'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Ambil Kasir
                </button>
                <button
                  type="button"
                  onClick={() => setFilterFulfillment('antar')}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-semibold transition-colors ${
                    filterFulfillment === 'antar'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Antar Kelas
                </button>
              </div>
            </div>

            {/* Orders Table */}
            {filteredOrders.length === 0 ? (
              <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-2xl border border-slate-200">
                <p className="text-xs font-semibold">Tidak ada transaksi yang cocok.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 uppercase tracking-wider font-bold text-[10px]">
                      <th className="py-2.5 px-3">Invoice</th>
                      <th className="py-2.5 px-3">Siswa & Kelas</th>
                      <th className="py-2.5 px-3">Item Pesanan</th>
                      <th className="py-2.5 px-3 text-right">Total Bayar</th>
                      <th className="py-2.5 px-3">Metode & Status</th>
                      <th className="py-2.5 px-3">Pengiriman</th>
                      <th className="py-2.5 px-3 text-center">Tindakan Kasir</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredOrders.map((order) => {
                      const isPaid = order.paymentStatus === 'lunas';
                      return (
                        <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3 px-3 font-mono font-bold text-blue-700">
                            {order.invoiceNumber}
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-bold text-slate-900 block">
                              {order.studentName}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {order.studentClass} · NIS: {order.studentPhone || '-'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-[11px] text-slate-600">
                            <span className="block truncate max-w-[180px]">
                              {order.items.map((i) => `${i.productName} (${i.quantity})`).join(', ')}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {order.items.length} macam produk
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right font-black text-slate-900 tabular-nums">
                            <span className="block">{formatRp(order.totalAmount)}</span>
                            {(order.deliveryFee || 0) > 0 && (
                              <span className="text-[10px] font-semibold text-emerald-700 block">
                                +Ongkir {formatRp(order.deliveryFee || 0)}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="uppercase font-bold text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                {order.paymentMethod === 'saldo' ? 'BizPay' : order.paymentMethod}
                              </span>
                              {order.orderSource === 'offline' && (
                                <span className="font-bold text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-white">
                                  Offline
                                </span>
                              )}
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  isPaid
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : order.paymentStatus === 'menunggu_konfirmasi'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {isPaid
                                  ? 'Lunas'
                                  : order.paymentStatus === 'menunggu_konfirmasi'
                                  ? 'Cek QRIS'
                                  : 'Belum Lunas'}
                              </span>
                            </div>
                            <div className="mt-1">
                              <span
                                className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  order.orderStatus === 'selesai'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : order.orderStatus === 'diantar'
                                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                    : order.orderStatus === 'siap_diambil'
                                    ? 'bg-cyan-50 text-cyan-700 border border-cyan-200'
                                    : order.orderStatus === 'diproses'
                                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}
                              >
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
                                  : 'Menunggu Konfirmasi Admin'}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-[11px] text-slate-600">
                            <span className="block font-semibold">
                              {order.orderSource === 'offline'
                                ? 'Kasir Offline'
                                : order.fulfillmentType === 'antar'
                                ? 'Antar Kelas'
                                : 'Ambil di Kasir'}
                            </span>
                            {order.deliveryLocation && (
                              <span className="text-[10px] text-slate-400 block truncate max-w-[130px]">
                                {order.deliveryLocation}
                              </span>
                            )}
                            {order.courierBasket && (
                              <span className="text-[10px] font-bold text-blue-700 block">
                                {order.courierBasket}
                                {order.courierName ? ` · ${order.courierName}` : ''}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <div className="flex items-center justify-center gap-1.5 flex-wrap">
                              {!isPaid ? (
                                <button
                                  type="button"
                                  onClick={() => handleConfirmPaid(order)}
                                  className="py-1 px-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-[10px] rounded-lg shadow-2xs transition-all flex items-center gap-1 cursor-pointer"
                                >
                                  <Check className="w-3 h-3 stroke-[3]" />
                                  <span>Konfirmasi Bayar</span>
                                </button>
                              ) : order.orderStatus === 'pending' ? (
                                <button
                                  type="button"
                                  onClick={() => updateOrderStatus(order.id, 'diproses')}
                                  className="py-1 px-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-[10px] rounded-lg shadow-2xs transition-all flex items-center gap-1 cursor-pointer"
                                >
                                  <Check className="w-3 h-3 stroke-[3]" />
                                  <span>Konfirmasi Pesanan</span>
                                </button>
                              ) : order.orderStatus === 'diproses' ? (
                                order.fulfillmentType === 'antar' ? (
                                  <span className="text-[11px] font-bold text-blue-700">
                                    Siap Diantar Kurir
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => updateOrderStatus(order.id, 'siap_diambil')}
                                    className="py-1 px-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-[10px] rounded-lg shadow-2xs transition-all flex items-center gap-1 cursor-pointer"
                                  >
                                    <CheckCircle className="w-3 h-3" />
                                    <span>Siap Diambil</span>
                                  </button>
                                )
                              ) : order.orderStatus === 'siap_diambil' ? (
                                <button
                                  type="button"
                                  onClick={() => updateOrderStatus(order.id, 'selesai')}
                                  className="py-1 px-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-[10px] rounded-lg shadow-2xs transition-all flex items-center gap-1 cursor-pointer"
                                >
                                  <CheckCircle className="w-3 h-3" />
                                  <span>Selesai</span>
                                </button>
                              ) : order.orderStatus === 'diantar' ? (
                                <span className="text-[11px] font-bold text-indigo-700">
                                  Diantar Kurir
                                </span>
                              ) : (
                                <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                                  <CheckCircle className="w-3.5 h-3.5" />
                                  <span>{order.fulfillmentType === 'antar' ? 'Sampai' : 'Selesai'}</span>
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => onOpenReceipt(order)}
                                className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                                title="Lihat & Cetak Struk"
                              >
                                <Receipt className="w-3.5 h-3.5" />
                              </button>

                              {order.paymentMethod === 'qris' && !isPaid && (
                                <button
                                  type="button"
                                  onClick={() => onOpenQris(order)}
                                  className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition-colors cursor-pointer"
                                  title="Tampilkan Kode QRIS"
                                >
                                  <QrCode className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            TAB 2: VERIFIKASI & REKAPITULASI ISI SALDO (TOP-UP)
            ======================================================== */}
        {reportSection === 'topup' && (
          <div className="space-y-4">
            {/* Top Up Filter Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              
              {/* Search Box */}
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={topUpSearch}
                  onChange={(e) => setTopUpSearch(e.target.value)}
                  placeholder="Cari ref kode, nama siswa, atau kelas..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setTopUpStatusFilter('all')}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-semibold transition-colors ${
                    topUpStatusFilter === 'all'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Semua
                </button>
                <button
                  type="button"
                  onClick={() => setTopUpStatusFilter('menunggu_konfirmasi')}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-semibold transition-colors ${
                    topUpStatusFilter === 'menunggu_konfirmasi'
                      ? 'bg-white text-amber-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Menunggu ({pendingTopUpCount})
                </button>
                <button
                  type="button"
                  onClick={() => setTopUpStatusFilter('disetujui')}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-semibold transition-colors ${
                    topUpStatusFilter === 'disetujui'
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Disetujui
                </button>
              </div>

              {/* Method Filter */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setTopUpMethodFilter('all')}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-semibold transition-colors ${
                    topUpMethodFilter === 'all'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Semua Metode
                </button>
                <button
                  type="button"
                  onClick={() => setTopUpMethodFilter('kasir')}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-semibold transition-colors ${
                    topUpMethodFilter === 'kasir'
                      ? 'bg-white text-amber-800 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Setor Kasir
                </button>
                <button
                  type="button"
                  onClick={() => setTopUpMethodFilter('qris')}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-semibold transition-colors ${
                    topUpMethodFilter === 'qris'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Bayar QR
                </button>
              </div>
            </div>

            {/* Top Up Table */}
            {filteredTopUps.length === 0 ? (
              <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-2xl border border-slate-200">
                <p className="text-xs font-semibold">Tidak ada pengajuan top-up yang cocok dengan filter.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 uppercase tracking-wider font-bold text-[10px]">
                      <th className="py-2.5 px-3">Kode Ref</th>
                      <th className="py-2.5 px-3">Nama Siswa & Kelas</th>
                      <th className="py-2.5 px-3 text-right">Nominal Top-Up</th>
                      <th className="py-2.5 px-3">Metode Bayar</th>
                      <th className="py-2.5 px-3">Status Saldo</th>
                      <th className="py-2.5 px-3">Waktu & Catatan</th>
                      <th className="py-2.5 px-3 text-center">Tindakan Kasir</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredTopUps.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-3 font-mono font-bold text-blue-700">
                          {req.referenceCode}
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-900 block">
                            {req.studentName}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {req.studentClass} · NIS: {req.studentNis}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-black text-emerald-700 tabular-nums">
                          +{formatRp(req.amount)}
                        </td>
                        <td className="py-3 px-3">
                          {req.method === 'kasir' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
                              <Banknote className="w-3 h-3 text-amber-700" />
                              <span>Setor Kasir</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-blue-100 text-blue-900 border border-blue-200">
                              <QrCode className="w-3 h-3 text-blue-700" />
                              <span>Bayar via QRIS</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          {req.status === 'menunggu_konfirmasi' ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                              <Clock className="w-3 h-3 animate-pulse" />
                              <span>Menunggu Validasi</span>
                            </span>
                          ) : req.status === 'disetujui' ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                              <Check className="w-3 h-3 stroke-[3]" />
                              <span>Lunas / Masuk</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full">
                              <X className="w-3 h-3" />
                              <span>Ditolak</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-[11px] text-slate-500">
                          <span className="block truncate max-w-[150px] text-slate-700">
                            {req.notes || '-'}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(req.createdAt).toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}{' '}
                            WIB
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          {req.status === 'menunggu_konfirmasi' ? (
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleApprove(req)}
                                className="py-1 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] rounded-lg shadow-2xs transition-all active:scale-95 flex items-center gap-1"
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                                <span>Setujui</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setRejectTarget(req)}
                                className="py-1 px-2 text-rose-600 hover:bg-rose-50 border border-rose-200 text-[10px] font-bold rounded-lg transition-colors"
                              >
                                Tolak
                              </button>
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-400">
                              {req.status === 'disetujui'
                                ? `Validasi: ${req.confirmedBy || 'Kasir'}`
                                : 'Dibatalkan'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

      </div>

      {/* REJECT MODAL */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl border border-slate-200 overflow-hidden animate-fadeIn p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-xs font-black text-slate-900">
                Tolak Pengajuan Isi Saldo ({rejectTarget.referenceCode})
              </h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Pengajuan sebesar <strong>{formatRp(rejectTarget.amount)}</strong> oleh <strong>{rejectTarget.studentName}</strong> akan dibatalkan.
            </p>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Alasan Penolakan:
              </label>
              <select
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="Uang tunai belum diserahkan ke kasir">Uang tunai belum diserahkan ke kasir</option>
                <option value="Mutasi transfer QRIS belum masuk">Mutasi transfer QRIS belum masuk</option>
                <option value="Nominal transfer tidak sesuai">Nominal transfer tidak sesuai</option>
                <option value="Dibatalkan atas permintaan siswa">Dibatalkan atas permintaan siswa</option>
              </select>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="flex-1 py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleExecuteReject}
                className="flex-1 py-2 px-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-2xs"
              >
                Tolak Tiket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounceOnce max-w-sm">
          <div className="p-3.5 rounded-2xl shadow-xl border bg-emerald-950 text-white border-emerald-800 flex items-center gap-2.5 text-xs">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="flex-1 font-medium">{toastMsg}</span>
            <button onClick={() => setToastMsg(null)} className="text-slate-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
