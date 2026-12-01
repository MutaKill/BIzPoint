import React, { useMemo, useState } from 'react';
import { useApp, DELIVERY_FEE } from '../context/AppContext';
import { CartItem, Order, Product, ProductCategory } from '../types';
import {
  ShoppingCart,
  ShoppingBasket,
  Plus,
  Minus,
  Trash2,
  Search,
  Banknote,
  QrCode,
  CheckCircle2,
  MapPin,
  Receipt,
  Check,
  UserCheck,
  Store,
  X,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface KasirPosViewProps {
  onOpenReceipt: (order: Order) => void;
}

const DEFAULT_BASKETS = ['Keranjang 1', 'Keranjang 2', 'Keranjang 3', 'Keranjang 4'];

export const KasirPosView: React.FC<KasirPosViewProps> = ({ onOpenReceipt }) => {
  const {
    products,
    orders,
    userAccounts,
    createOfflineOrder,
    assignCourierBasket,
    updatePaymentStatus,
  } = useApp();

  const [kasirTab, setKasirTab] = useState<'pos' | 'keranjang'>('pos');

  // --- POS OFFLINE STATE ---
  const [posSearch, setPosSearch] = useState('');
  const [posCategory, setPosCategory] = useState<ProductCategory | 'all'>('all');
  const [posCart, setPosCart] = useState<CartItem[]>([]);
  const [posPaymentMethod, setPosPaymentMethod] = useState<'cash' | 'qris'>('cash');
  const [cashTenderedStr, setCashTenderedStr] = useState<string>('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [lastOfflineOrder, setLastOfflineOrder] = useState<Order | null>(null);

  // --- PELIMPAHAN KERANJANG KURIR STATE ---
  const [basketDrafts, setBasketDrafts] = useState<Record<string, string>>({});
  const [courierDrafts, setCourierDrafts] = useState<Record<string, string>>({});
  const [deliverySearch, setDeliverySearch] = useState('');

  const formatRp = (num: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  // --- POS CATALOG FILTERING ---
  const filteredProducts = useMemo(() => {
    const q = posSearch.toLowerCase().trim();
    return products.filter((p) => {
      const matchCat = posCategory === 'all' || p.category === posCategory;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, posSearch, posCategory]);

  const posTotalAmount = posCart.reduce(
    (sum, item) => sum + item.product.sellingPrice * item.quantity,
    0
  );
  const posTotalItems = posCart.reduce((sum, item) => sum + item.quantity, 0);
  const cashTendered = Number(cashTenderedStr.replace(/[^0-9]/g, '')) || 0;
  const cashChange = Math.max(0, cashTendered - posTotalAmount);

  const handleAddPosItem = (product: Product) => {
    if (product.stock <= 0) return;
    setPosCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const handleUpdatePosQty = (productId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setPosCart((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    const targetProd = products.find((p) => p.id === productId);
    const maxStock = targetProd?.stock ?? nextQty;
    setPosCart((prev) =>
      prev.map((i) =>
        i.product.id === productId
          ? { ...i, quantity: Math.min(nextQty, maxStock) }
          : i
      )
    );
  };

  const handleCheckoutOffline = () => {
    if (posCart.length === 0) return;
    if (posPaymentMethod === 'cash' && cashTendered > 0 && cashTendered < posTotalAmount) {
      showToast('Nominal uang tunai kurang dari total belanja.');
      return;
    }

    const created = createOfflineOrder({
      items: posCart,
      paymentMethod: posPaymentMethod,
    });

    setPosCart([]);
    setCashTenderedStr('');
    setLastOfflineOrder(created);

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

    showToast(`Transaksi offline ${created.invoiceNumber} berhasil dicatat ke database.`);
  };

  // --- DELIVERY ORDERS FOR COURIER BASKET ASSIGNMENT ---
  const courierAccounts = useMemo(
    () => userAccounts.filter((u) => u.role === 'kurir' && u.isActive),
    [userAccounts]
  );

  const activeDeliveryOrders = useMemo(() => {
    const q = deliverySearch.toLowerCase().trim();
    return orders.filter((o) => {
      if (o.fulfillmentType !== 'antar') return false;
      if (o.orderStatus === 'selesai' || o.orderStatus === 'dibatalkan') return false;
      if (!q) return true;
      return (
        o.invoiceNumber.toLowerCase().includes(q) ||
        o.studentName.toLowerCase().includes(q) ||
        o.studentClass.toLowerCase().includes(q) ||
        (o.deliveryLocation || '').toLowerCase().includes(q) ||
        (o.courierBasket || '').toLowerCase().includes(q)
      );
    });
  }, [orders, deliverySearch]);

  const basketGroups = useMemo(() => {
    const map = new Map<string, Order[]>();
    activeDeliveryOrders.forEach((o) => {
      if (!o.courierBasket?.trim()) return;
      const key = o.courierBasket.trim();
      const list = map.get(key) || [];
      list.push(o);
      map.set(key, list);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b, 'id'));
  }, [activeDeliveryOrders]);

  const handleSaveBasket = (order: Order) => {
    const basket =
      (basketDrafts[order.id] ?? order.courierBasket ?? 'Keranjang 1').trim() ||
      'Keranjang 1';
    const courier = (courierDrafts[order.id] ?? order.courierName ?? '').trim();

    assignCourierBasket(order.id, basket, courier || undefined, false);
    showToast(`${order.studentName} dimasukkan ke ${basket}.`);
  };

  return (
    <div className="space-y-6">
      {/* Top Kasir Mode Switcher */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center border border-blue-100 shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900">
              Meja Kasir &amp; Keranjang Kurir
            </h2>
            <p className="text-xs text-slate-500">
              Layani pembeli offline langsung di toko serta kelompokkan pesanan antar ke keranjang kurir
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setKasirTab('pos')}
            className={`px-3.5 py-2 rounded-lg font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              kasirTab === 'pos'
                ? 'bg-white text-blue-700 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>Kasir Offline (POS)</span>
          </button>

          <button
            type="button"
            onClick={() => setKasirTab('keranjang')}
            className={`px-3.5 py-2 rounded-lg font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              kasirTab === 'keranjang'
                ? 'bg-white text-blue-700 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShoppingBasket className="w-3.5 h-3.5" />
            <span>Keranjang Kurir</span>
            {activeDeliveryOrders.length > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-amber-100 text-amber-800 rounded-md tabular-nums">
                {activeDeliveryOrders.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ================================================================
          TAB 1: KASIR OFFLINE (POS PEMBAYARAN LANGSUNG)
          ================================================================ */}
      {kasirTab === 'pos' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Product Picker */}
          <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={posSearch}
                  onChange={(e) => setPosSearch(e.target.value)}
                  placeholder="Cari nama barang atau kode SKU..."
                  className="w-full pl-10 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:bg-white focus:border-blue-600"
                />
              </div>

              <select
                value={posCategory}
                onChange={(e) => setPosCategory(e.target.value as ProductCategory | 'all')}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-600"
              >
                <option value="all">Semua Kategori</option>
                <option value="makanan">Makanan</option>
                <option value="minuman">Minuman</option>
                <option value="atk">Alat Tulis</option>
                <option value="seragam">Seragam</option>
                <option value="merchandise">Merchandise</option>
                <option value="jasa">Cetak &amp; Jasa</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[560px] overflow-y-auto pr-1">
              {filteredProducts.map((prod) => {
                const inCart = posCart.find((i) => i.product.id === prod.id);
                const outOfStock = prod.stock <= 0;

                return (
                  <button
                    key={prod.id}
                    type="button"
                    disabled={outOfStock}
                    onClick={() => handleAddPosItem(prod)}
                    className={`p-3 rounded-xl border text-left transition-colors flex flex-col justify-between gap-2.5 ${
                      outOfStock
                        ? 'bg-slate-50 border-slate-200 opacity-55 cursor-not-allowed'
                        : inCart
                        ? 'bg-blue-50/40 border-blue-500 cursor-pointer'
                        : 'bg-white border-slate-200 hover:border-blue-400 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <img
                        src={prod.imageUrl}
                        alt={prod.name}
                        className="w-11 h-11 rounded-lg object-cover border border-slate-100 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-mono text-slate-400 block">
                          {prod.code}
                        </span>
                        <h4 className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">
                          {prod.name}
                        </h4>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs tabular-nums">
                      <span className="font-black text-blue-700">
                        {formatRp(prod.sellingPrice)}
                      </span>
                      <span
                        className={`text-[11px] font-semibold ${
                          outOfStock
                            ? 'text-rose-600'
                            : prod.stock <= prod.minStock
                            ? 'text-amber-700'
                            : 'text-slate-500'
                        }`}
                      >
                        {outOfStock ? 'Habis' : `Stok ${prod.stock}`}
                        {inCart ? ` · (${inCart.quantity})` : ''}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Checkout Offline Counter */}
          <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Keranjang Kasir Offline
                </h3>
                <p className="text-xs text-slate-500">
                  Otomatis memotong stok &amp; tercatat ke laporan database
                </p>
              </div>
              {posCart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPosCart([])}
                  className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  Kosongkan
                </button>
              )}
            </div>

            {/* Cart Items */}
            {posCart.length === 0 ? (
              <div className="p-8 bg-slate-50 rounded-xl border border-slate-200/80 text-center space-y-1">
                <ShoppingCart className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-600">
                  Belum ada barang dipilih
                </p>
                <p className="text-[11px] text-slate-400">
                  Klik produk di sebelah kiri untuk menambahkan ke transaksi kasir.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto border border-slate-200/80 rounded-xl">
                {posCart.map((item) => (
                  <div
                    key={item.product.id}
                    className="p-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-bold text-slate-900 block truncate">
                        {item.product.name}
                      </span>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {formatRp(item.product.sellingPrice)} × {item.quantity} ={' '}
                        <strong className="text-slate-800">
                          {formatRp(item.product.sellingPrice * item.quantity)}
                        </strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdatePosQty(item.product.id, item.quantity - 1)
                        }
                        className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center font-bold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdatePosQty(item.product.id, item.quantity + 1)
                        }
                        disabled={item.quantity >= item.product.stock}
                        className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdatePosQty(item.product.id, 0)}
                        className="w-7 h-7 rounded-lg text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Payment Method */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setPosPaymentMethod('cash')}
                  className={`p-2.5 rounded-xl border font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    posPaymentMethod === 'cash'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Banknote className="w-4 h-4" />
                  <span>Tunai (Cash)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPosPaymentMethod('qris')}
                  className={`p-2.5 rounded-xl border font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    posPaymentMethod === 'qris'
                      ? 'bg-blue-50 border-blue-500 text-blue-800'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <QrCode className="w-4 h-4" />
                  <span>QRIS Toko</span>
                </button>
              </div>

              {posPaymentMethod === 'cash' && posCart.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <label className="font-semibold text-slate-700">
                      Uang Diterima:
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={cashTenderedStr}
                      onChange={(e) => setCashTenderedStr(e.target.value)}
                      placeholder={String(posTotalAmount)}
                      className="w-36 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-right font-bold tabular-nums focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[posTotalAmount, 10000, 20000, 50000].map((val, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCashTenderedStr(String(val))}
                        className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:border-blue-400 text-[11px] font-semibold text-slate-700 tabular-nums cursor-pointer"
                      >
                        {idx === 0 ? 'Uang Pas' : formatRp(val)}
                      </button>
                    ))}
                  </div>
                  {cashTendered >= posTotalAmount && cashTendered > 0 && (
                    <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/80 font-bold text-emerald-700 tabular-nums">
                      <span>Kembalian:</span>
                      <span>{formatRp(cashChange)}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Total & Submit */}
              <div className="flex items-center justify-between text-sm pt-1 tabular-nums">
                <span className="font-semibold text-slate-600">
                  Total ({posTotalItems} item)
                </span>
                <span className="text-xl font-black text-slate-900">
                  {formatRp(posTotalAmount)}
                </span>
              </div>

              <button
                type="button"
                disabled={posCart.length === 0}
                onClick={handleCheckoutOffline}
                className="w-full py-3 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Catat &amp; Selesaikan Transaksi Offline</span>
              </button>

              {lastOfflineOrder && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-bold text-emerald-800 block truncate">
                      Tercatat: {lastOfflineOrder.invoiceNumber}
                    </span>
                    <span className="text-[11px] text-emerald-700 tabular-nums">
                      {lastOfflineOrder.studentName} · {formatRp(lastOfflineOrder.totalAmount)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenReceipt(lastOfflineOrder)}
                    className="px-3 py-1.5 bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold rounded-lg inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>Struk</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          TAB 2: PELIMPAHAN KERANJANG PENGANTARAN KE KURIR
          ================================================================ */}
      {kasirTab === 'keranjang' && (
        <div className="space-y-6">
          {/* Active Basket Overview for Courier */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Ringkasan Keranjang Pengantaran untuk Kurir
                </h3>
                <p className="text-xs text-slate-500">
                  Kurir bisa langsung melihat di Dashboard Kurir keranjang mana berisi pesanan siapa dan diantar ke mana
                </p>
              </div>
              <span className="text-xs font-bold text-blue-700 tabular-nums">
                {basketGroups.length} Keranjang Terisi
              </span>
            </div>

            {basketGroups.length === 0 ? (
              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200/80 text-center text-xs text-slate-500">
                Belum ada pesanan yang dimasukkan ke keranjang kurir. Pilih keranjang pada daftar pesanan di bawah.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {basketGroups.map(([basketName, list]) => {
                  const courierName = list.find((o) => o.courierName)?.courierName;

                  return (
                    <div
                      key={basketName}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-black text-slate-900 inline-flex items-center gap-1.5">
                            <ShoppingBasket className="w-4 h-4 text-blue-700" />
                            {basketName}
                          </span>
                          <span className="text-xs font-bold text-emerald-700 tabular-nums">
                            Ongkir {formatRp(list.reduce((s, o) => s + (o.deliveryFee ?? DELIVERY_FEE), 0))}
                          </span>
                        </div>

                        {courierName && (
                          <div className="text-xs text-slate-600 flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                            <span>Kurir: <strong>{courierName}</strong></span>
                          </div>
                        )}

                        <ul className="space-y-1.5 text-xs border-t border-slate-200/80 pt-2">
                          {list.map((o) => (
                            <li key={o.id} className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <span className="font-bold text-slate-900 block truncate">
                                  {o.studentName}
                                </span>
                                <span className="text-[11px] text-slate-500 flex items-center gap-1">
                                  <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                                  {o.deliveryLocation || o.studentClass}
                                </span>
                              </div>
                              <span
                                className={`text-[10px] font-bold shrink-0 ${
                                  o.orderStatus === 'diantar'
                                    ? 'text-indigo-700'
                                    : o.paymentStatus === 'lunas'
                                    ? 'text-emerald-700'
                                    : 'text-amber-700'
                                }`}
                              >
                                {o.orderStatus === 'diantar'
                                  ? 'Diantar Kurir'
                                  : o.paymentStatus === 'lunas'
                                  ? 'Siap di Keranjang'
                                  : 'Belum Lunas'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Orders Assignment Table */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Atur Keranjang Pesanan Antar ke Kelas
                </h3>
                <p className="text-xs text-slate-500">
                  Masukkan setiap pesanan ke nomor keranjang agar kurir tidak salah mengantar
                </p>
              </div>

              <div className="relative min-w-[240px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={deliverySearch}
                  onChange={(e) => setDeliverySearch(e.target.value)}
                  placeholder="Cari nama siswa, kelas, tujuan..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:bg-white focus:border-blue-600"
                />
              </div>
            </div>

            {activeDeliveryOrders.length === 0 ? (
              <div className="p-8 rounded-xl bg-slate-50 border border-slate-200/80 text-center text-xs text-slate-500">
                Tidak ada pesanan antar ke kelas yang aktif saat ini.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {activeDeliveryOrders.map((order) => {
                  const currentBasket =
                    basketDrafts[order.id] ?? order.courierBasket ?? 'Keranjang 1';
                  const currentCourier =
                    courierDrafts[order.id] ?? order.courierName ?? (courierAccounts[0]?.fullName || '');
                  const isPaid = order.paymentStatus === 'lunas';

                  return (
                    <div
                      key={order.id}
                      className="py-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                          <span className="font-mono font-bold text-blue-700">
                            {order.invoiceNumber}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <span className="font-bold text-slate-900 text-sm">
                            {order.studentName}
                          </span>
                          <span className="text-slate-500">({order.studentClass})</span>
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <span
                            className={`font-bold ${
                              isPaid ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {isPaid ? 'Lunas' : 'Perlu Konfirmasi Bayar'}
                          </span>
                        </div>

                        <div className="text-xs text-slate-700 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            {order.deliveryLocation || order.studentClass}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-600">
                            {order.items.map((i) => `${i.quantity}× ${i.productName}`).join(', ')}
                          </span>
                        </div>

                        <div className="text-xs text-slate-500 tabular-nums">
                          Total {formatRp(order.totalAmount)} (termasuk ongkir kurir{' '}
                          <strong className="text-emerald-700">
                            {formatRp(order.deliveryFee ?? DELIVERY_FEE)}
                          </strong>
                          )
                          {order.courierBasket && (
                            <span className="ml-2 font-bold text-blue-700">
                              · Saat ini: {order.courierBasket}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Assignment Controls */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          value={DEFAULT_BASKETS.includes(currentBasket) ? currentBasket : 'custom'}
                          onChange={(e) => {
                            const val = e.target.value;
                            setBasketDrafts((prev) => ({
                              ...prev,
                              [order.id]: val === 'custom' ? '' : val,
                            }));
                          }}
                          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-600"
                        >
                          {DEFAULT_BASKETS.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                          <option value="custom">Tulis Keranjang Lain...</option>
                        </select>

                        {!DEFAULT_BASKETS.includes(currentBasket) && (
                          <input
                            type="text"
                            value={currentBasket}
                            onChange={(e) =>
                              setBasketDrafts((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            placeholder="Nama keranjang"
                            className="w-32 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:bg-white focus:border-blue-600"
                          />
                        )}

                        {courierAccounts.length > 0 ? (
                          <select
                            value={currentCourier}
                            onChange={(e) =>
                              setCourierDrafts((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-600"
                          >
                            <option value="">Semua Kurir</option>
                            {courierAccounts.map((c) => (
                              <option key={c.id} value={c.fullName}>
                                {c.fullName}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={currentCourier}
                            onChange={(e) =>
                              setCourierDrafts((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            placeholder="Nama kurir (opsional)"
                            className="w-36 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:bg-white focus:border-blue-600"
                          />
                        )}

                        {!isPaid ? (
                          <button
                            type="button"
                            onClick={() => updatePaymentStatus(order.id, 'lunas')}
                            className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Konfirmasi Lunas</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSaveBasket(order)}
                            className="px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-xl whitespace-nowrap cursor-pointer"
                          >
                            Simpan ke Keranjang
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm">
          <div className="p-3.5 rounded-2xl shadow-xl border bg-slate-900 text-white border-slate-800 flex items-center gap-2.5 text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="flex-1 font-medium">{toastMsg}</span>
            <button
              type="button"
              onClick={() => setToastMsg(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
