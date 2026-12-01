import React, { useMemo, useState } from 'react';
import { useApp, DELIVERY_FEE } from '../context/AppContext';
import { Order } from '../types';
import {
  Truck,
  PackageCheck,
  Clock,
  CheckCircle2,
  MapPin,
  Search,
  RefreshCw,
  LogOut,
  ShoppingBasket,
  Receipt,
  Banknote,
  User,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface CourierDashboardProps {
  embedded?: boolean;
  onOpenReceipt?: (order: Order) => void;
}

export const CourierDashboard: React.FC<CourierDashboardProps> = ({
  embedded = false,
  onOpenReceipt,
}) => {
  const {
    orders,
    authUser,
    updateOrderStatus,
    refreshOrders,
    logout,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<'aktif' | 'perlu_diantar' | 'diantar' | 'selesai' | 'semua'>('aktif');
  const [searchQuery, setSearchQuery] = useState('');
  const [basketFilter, setBasketFilter] = useState<string>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const formatRp = (num: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);

  // All delivery orders (antar ke kelas)
  const deliveryOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.fulfillmentType === 'antar' && o.orderStatus !== 'dibatalkan'
      ),
    [orders]
  );

  // KPI metrics
  const perluDiantarOrders = deliveryOrders.filter(
    (o) => o.orderStatus === 'pending' || o.orderStatus === 'diproses'
  );
  const sedangDiantarOrders = deliveryOrders.filter(
    (o) => o.orderStatus === 'diantar'
  );
  const selesaiOrders = deliveryOrders.filter(
    (o) => o.orderStatus === 'selesai'
  );

  const earnedOngkir = selesaiOrders.reduce(
    (sum, o) => sum + (o.deliveryFee ?? DELIVERY_FEE),
    0
  );
  const pendingOngkir = [...perluDiantarOrders, ...sedangDiantarOrders].reduce(
    (sum, o) => sum + (o.deliveryFee ?? DELIVERY_FEE),
    0
  );

  // Unique basket options
  const availableBaskets = useMemo(() => {
    const set = new Set<string>();
    deliveryOrders.forEach((o) => {
      if (o.courierBasket?.trim()) {
        set.add(o.courierBasket.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [deliveryOrders]);

  // Apply filters
  const filteredOrders = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return deliveryOrders.filter((o) => {
      const matchStatus =
        statusFilter === 'semua'
          ? true
          : statusFilter === 'aktif'
          ? o.orderStatus !== 'selesai'
          : statusFilter === 'perlu_diantar'
          ? o.orderStatus === 'pending' || o.orderStatus === 'diproses'
          : o.orderStatus === statusFilter;

      const basketName = o.courierBasket?.trim() || 'UNASSIGNED';
      const matchBasket =
        basketFilter === 'all'
          ? true
          : basketFilter === 'UNASSIGNED'
          ? !o.courierBasket?.trim()
          : basketName === basketFilter;

      const matchQuery =
        !q ||
        o.invoiceNumber.toLowerCase().includes(q) ||
        o.studentName.toLowerCase().includes(q) ||
        o.studentClass.toLowerCase().includes(q) ||
        (o.deliveryLocation || '').toLowerCase().includes(q) ||
        (o.courierBasket || '').toLowerCase().includes(q) ||
        (o.courierName || '').toLowerCase().includes(q);

      return matchStatus && matchBasket && matchQuery;
    });
  }, [deliveryOrders, statusFilter, basketFilter, searchQuery]);

  // Group filtered orders by courierBasket so courier sees:
  // "Keranjang ini pesanan siapa saja & diantar ke mana"
  const groupedByBasket = useMemo(() => {
    const groups = new Map<string, Order[]>();
    filteredOrders.forEach((o) => {
      const key = o.courierBasket?.trim() || 'Belum Masuk Keranjang Kasir';
      const list = groups.get(key) || [];
      list.push(o);
      groups.set(key, list);
    });

    return Array.from(groups.entries()).sort(([a], [b]) => {
      if (a === 'Belum Masuk Keranjang Kasir') return 1;
      if (b === 'Belum Masuk Keranjang Kasir') return -1;
      return a.localeCompare(b, 'id');
    });
  }, [filteredOrders]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshOrders();
    setIsRefreshing(false);
  };

  const handleMarkDelivered = (order: Order) => {
    updateOrderStatus(order.id, 'selesai');
    try {
      confetti({
        particleCount: 55,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#10B981', '#1D4ED8'],
      });
    } catch {
      // ignore
    }
  };

  const renderWorkspace = () => (
    <div className="space-y-6">
      {/* Header / Action Row */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center border border-blue-100 shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900 tracking-tight">
              Dashboard Pengantaran Kurir
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Daftar keranjang dari kasir beserta nama pemesan, daftar barang, tujuan kelas, dan ongkir Rp 1.000/pesanan
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleRefresh()}
          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl inline-flex items-center gap-2 transition-colors self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Muat Ulang Pesanan</span>
        </button>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block mb-1.5">
              Siap / Perlu Diantar
            </span>
            <span className="text-2xl font-black text-amber-600 tabular-nums">
              {perluDiantarOrders.length} Pesanan
            </span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Menunggu diambil kurir</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block mb-1.5">
              Sedang Diantar
            </span>
            <span className="text-2xl font-black text-indigo-700 tabular-nums">
              {sedangDiantarOrders.length} Pesanan
            </span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-indigo-700 font-medium">
            <span>Dalam perjalanan ke kelas</span>
            <Truck className="w-4 h-4 text-indigo-600" />
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block mb-1.5">
              Sudah Sampai
            </span>
            <span className="text-2xl font-black text-emerald-600 tabular-nums">
              {selesaiOrders.length} Pesanan
            </span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-emerald-700 font-medium">
            <span>Selesai diterima pemesan</span>
            <PackageCheck className="w-4 h-4 text-emerald-600" />
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block mb-1.5">
              Total Ongkir Kurir
            </span>
            <span className="text-2xl font-black text-slate-900 tabular-nums">
              {formatRp(earnedOngkir)}
            </span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium tabular-nums">
            <span>Aktif berjalan: +{formatRp(pendingOngkir)}</span>
            <Banknote className="w-4 h-4 text-emerald-600" />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs">
          {(
            [
              { key: 'aktif', label: `Aktif (${perluDiantarOrders.length + sedangDiantarOrders.length})` },
              { key: 'perlu_diantar', label: `Perlu Diantar (${perluDiantarOrders.length})` },
              { key: 'diantar', label: `Sedang Diantar (${sedangDiantarOrders.length})` },
              { key: 'selesai', label: `Sampai (${selesaiOrders.length})` },
              { key: 'semua', label: `Semua (${deliveryOrders.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <select
            value={basketFilter}
            onChange={(e) => setBasketFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-600"
          >
            <option value="all">Semua Keranjang</option>
            {availableBaskets.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
            <option value="UNASSIGNED">Belum Masuk Keranjang</option>
          </select>

          <div className="relative min-w-[230px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama siswa, kelas, keranjang..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:bg-white focus:border-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Grouped Delivery Baskets */}
      {groupedByBasket.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-2">
          <ShoppingBasket className="w-9 h-9 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">
            Tidak ada pesanan pengantaran pada filter ini
          </p>
          <p className="text-xs text-slate-400">
            Pesanan dengan pilihan &quot;Antar ke Kelas&quot; akan muncul otomatis di sini.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {groupedByBasket.map(([basketName, basketOrders]) => {
            const isUnassigned = basketName === 'Belum Masuk Keranjang Kasir';
            const destinations = Array.from(
              new Set(
                basketOrders.map(
                  (o) => o.deliveryLocation || o.studentClass || 'Ruang Kelas'
                )
              )
            );
            const assignedCourier = basketOrders.find((o) => o.courierName)?.courierName;
            const totalOngkirBasket = basketOrders.reduce(
              (s, o) => s + (o.deliveryFee ?? DELIVERY_FEE),
              0
            );

            return (
              <section
                key={basketName}
                className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden"
              >
                {/* Basket Header */}
                <div
                  className={`px-5 py-4 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isUnassigned ? 'bg-slate-50' : 'bg-blue-50/40'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <ShoppingBasket
                        className={`w-4 h-4 shrink-0 ${
                          isUnassigned ? 'text-slate-500' : 'text-blue-700'
                        }`}
                      />
                      <h3 className="text-sm font-black text-slate-900">
                        {basketName}
                      </h3>
                      <span className="text-xs font-semibold text-slate-500 tabular-nums">
                        · {basketOrders.length} pesanan
                      </span>
                      {assignedCourier && (
                        <span className="text-xs font-semibold text-blue-700 inline-flex items-center gap-1">
                          · <User className="w-3 h-3" /> Kurir: {assignedCourier}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 flex items-center gap-1.5 flex-wrap">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span className="font-semibold text-slate-700">Tujuan Pengantaran:</span>
                      <span>{destinations.join(', ')}</span>
                    </p>
                  </div>

                  <div className="text-left sm:text-right shrink-0">
                    <span className="text-[11px] font-semibold text-slate-500 block">
                      Total Ongkir Keranjang
                    </span>
                    <span className="text-sm font-black text-emerald-700 tabular-nums">
                      {formatRp(totalOngkirBasket)}
                    </span>
                  </div>
                </div>

                {/* Order List inside Basket */}
                <div className="divide-y divide-slate-100">
                  {basketOrders.map((order) => {
                    const isPaid = order.paymentStatus === 'lunas';
                    const fee = order.deliveryFee ?? DELIVERY_FEE;

                    return (
                      <div
                        key={order.id}
                        className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                      >
                        <div className="space-y-2 min-w-0 flex-1">
                          {/* Top identity row */}
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                            <span className="font-mono font-bold text-blue-700">
                              {order.invoiceNumber}
                            </span>
                            <span className="text-slate-300" aria-hidden="true">·</span>
                            <span className="font-bold text-slate-900 text-sm">
                              {order.studentName}
                            </span>
                            <span className="text-slate-500 font-semibold">
                              ({order.studentClass})
                            </span>
                            <span className="text-slate-300" aria-hidden="true">·</span>
                            <span
                              className={`font-bold ${
                                order.orderStatus === 'selesai'
                                  ? 'text-emerald-700'
                                  : order.orderStatus === 'diantar'
                                  ? 'text-indigo-700'
                                  : order.orderStatus === 'diproses'
                                  ? 'text-blue-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {order.orderStatus === 'selesai'
                                ? 'Pesanan Sampai'
                                : order.orderStatus === 'diantar'
                                ? 'Sedang Diantar'
                                : order.orderStatus === 'diproses'
                                ? 'Siap Diambil Kurir'
                                : 'Menunggu Konfirmasi Admin'}
                            </span>
                          </div>

                          {/* Destination & Notes */}
                          <div className="text-xs text-slate-700 flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                              <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                              Antar ke: {order.deliveryLocation || order.studentClass}
                            </span>
                            {order.deliveryNotes && (
                              <span className="text-slate-500">
                                · Catatan: {order.deliveryNotes}
                              </span>
                            )}
                          </div>

                          {/* Items list */}
                          <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="font-semibold text-slate-500">Isi Pesanan:</span>
                            <span className="font-medium text-slate-800">
                              {order.items
                                .map((it) => `${it.quantity}× ${it.productName}`)
                                .join(', ')}
                            </span>
                          </div>

                          {/* Payment & Ongkir line */}
                          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
                            <span>
                              Bayar:{' '}
                              <strong className="text-slate-700 uppercase">
                                {order.paymentMethod === 'saldo' ? 'BizPay' : order.paymentMethod}
                              </strong>{' '}
                              ({isPaid ? 'Lunas' : 'Belum Dikonfirmasi'})
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              Total Tagihan:{' '}
                              <strong className="text-slate-900">
                                {formatRp(order.totalAmount)}
                              </strong>
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-emerald-700">
                              Ongkir Kurir: {formatRp(fee)}
                            </span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                          {!isPaid || order.orderStatus === 'pending' ? (
                            <span className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold whitespace-nowrap">
                              Tunggu Konfirmasi Kasir
                            </span>
                          ) : order.orderStatus === 'diproses' ? (
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(order.id, 'diantar')}
                              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Truck className="w-3.5 h-3.5" />
                              <span>Ambil &amp; Antar</span>
                            </button>
                          ) : order.orderStatus === 'diantar' ? (
                            <button
                              type="button"
                              onClick={() => handleMarkDelivered(order)}
                              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Pesanan Sampai</span>
                            </button>
                          ) : (
                            <span className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Sudah Sampai</span>
                            </span>
                          )}

                          {onOpenReceipt && (
                            <button
                              type="button"
                              onClick={() => onOpenReceipt(order)}
                              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              <span>Struk</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );

  if (embedded) {
    return renderWorkspace();
  }

  return (
    <div className="min-h-screen bg-slate-50/70 flex flex-col font-sans text-slate-900">
      {/* Standalone Courier Header */}
      <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xl font-black tracking-tight text-slate-900 leading-none shrink-0">
            <span className="text-blue-700">Biz</span>Point
          </span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-900 truncate">
              Dashboard Kurir · Business Center SMKN 46 Jakarta
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:block text-right">
            <div className="text-xs font-bold text-slate-900 leading-tight">
              {authUser?.fullName || 'Kurir'}
            </div>
            <div className="text-[11px] text-slate-500">
              @{authUser?.username || 'kurir'} · Kurir Pengantar
            </div>
          </div>

          <button
            type="button"
            onClick={() => void logout()}
            className="px-3.5 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/90 rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <div className="max-w-[1280px] mx-auto">{renderWorkspace()}</div>
      </main>
    </div>
  );
};
