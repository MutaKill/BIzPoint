import React, { useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  ShoppingBag,
  Search,
  Plus,
  Minus,
  ArrowRight,
  Clock,
  MapPin,
  Utensils,
  Coffee,
  Sparkles,
  ChevronRight,
  Wallet,
  ArrowUpRight,
  QrCode,
  Tag,
  CheckCircle2,
  AlertCircle,
  PackageCheck,
  User,
  X,
  Cookie,
  Home,
  Store,
  Star,
  Check,
  Bell,
  SlidersHorizontal,
  LogOut,
  Shirt,
  Printer,
  PenTool,
  Truck,
  MessageSquare,
} from 'lucide-react';
import { Product, ProductCategory, Order, TopUpRequest } from '../types';
import { TopUpModal } from './TopUpModal';

interface GojekMobileViewProps {
  onOpenCheckout: () => void;
  onOpenReceipt: (order: Order) => void;
  onOpenQris: (order: Order) => void;
  onOpenLowStock: () => void;
}

export const GojekMobileView: React.FC<GojekMobileViewProps> = ({
  onOpenCheckout,
  onOpenReceipt,
  onOpenQris,
  onOpenLowStock,
}) => {
  const {
    authUser,
    logout,
    products,
    students,
    currentStudent,
    setCurrentStudent,
    orders,
    cart,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    cartTotalAmount,
    cartTotalItems,
    mobileActiveTab,
    setMobileActiveTab,
    setCurrentRole,
    getLowStockProducts,
    topUpRequests,
    updateOrderStatus,
    feedbacks,
    addFeedback,
  } = useApp();

  // Local UI States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>('all');
  const [topUpModalOpen, setTopUpModalOpen] = useState(false);
  const [selectedTopUpRequest, setSelectedTopUpRequest] = useState<TopUpRequest | null>(null);
  const [addedToast, setAddedToast] = useState<string | null>(null);
  const [activePromoSlide, setActivePromoSlide] = useState(0);
  const promoScrollRef = useRef<HTMLDivElement>(null);
  const [orderFeedbackInputs, setOrderFeedbackInputs] = useState<
    Record<string, { category: 'kritik' | 'saran' | 'pujian'; message: string }>
  >({});

  const scrollToPromoSlide = (index: number) => {
    const el = promoScrollRef.current;
    if (!el) return;
    el.scrollTo({
      left: index * el.clientWidth,
      behavior: 'smooth',
    });
    setActivePromoSlide(index);
  };

  const studentPendingTopUps = topUpRequests.filter(
    (r) => r.studentId === currentStudent.id && r.status === 'menunggu_konfirmasi'
  );

  // Helper formatting currency
  const formatRp = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  // Trigger feedback toast when item is added
  const handleAddToCartWithToast = (product: Product, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    addToCart(product, 1);
    setAddedToast(`${product.name} dimasukkan ke keranjang`);
    setTimeout(() => {
      setAddedToast(null);
    }, 2000);
  };

  // Filter products by search and category
  const filteredProducts = products.filter((prod) => {
    const matchesSearch =
      prod.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prod.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === 'all' || prod.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Featured popular products for the "Featured / Menu Populer" carousel
  const featuredProducts = products.filter((p) => p.soldCount > 70).slice(0, 5);

  // Current student orders
  const studentOrders = orders.filter((o) => o.studentId === currentStudent.id);

  // Category Configuration matching the circular badges in reference image
  const categoryChips: {
    key: ProductCategory | 'all';
    label: string;
    icon: React.ReactNode;
    bgClass: string;
    textClass: string;
  }[] = [
    {
      key: 'all',
      label: 'Semua',
      icon: <Sparkles className="w-4 h-4 text-blue-700" />,
      bgClass: 'bg-blue-50 border-blue-200',
      textClass: 'text-blue-900',
    },
    {
      key: 'makanan',
      label: 'Makanan',
      icon: <Utensils className="w-4 h-4 text-amber-600" />,
      bgClass: 'bg-amber-50 border-amber-200',
      textClass: 'text-amber-900',
    },
    {
      key: 'minuman',
      label: 'Minuman',
      icon: <Coffee className="w-4 h-4 text-cyan-600" />,
      bgClass: 'bg-cyan-50 border-cyan-200',
      textClass: 'text-cyan-900',
    },
    {
      key: 'merchandise', // used for Snacks / camilan
      label: 'Snack',
      icon: <Cookie className="w-4 h-4 text-orange-600" />,
      bgClass: 'bg-orange-50 border-orange-200',
      textClass: 'text-orange-900',
    },
    {
      key: 'atk',
      label: 'Paket ATK',
      icon: <PenTool className="w-4 h-4 text-emerald-600" />,
      bgClass: 'bg-emerald-50 border-emerald-200',
      textClass: 'text-emerald-900',
    },
    {
      key: 'seragam',
      label: 'Seragam',
      icon: <Shirt className="w-4 h-4 text-indigo-600" />,
      bgClass: 'bg-indigo-50 border-indigo-200',
      textClass: 'text-indigo-900',
    },
    {
      key: 'jasa',
      label: 'Fotokopi',
      icon: <Printer className="w-4 h-4 text-slate-600" />,
      bgClass: 'bg-slate-100 border-slate-200',
      textClass: 'text-slate-800',
    },
  ];

  return (
    <div className="w-full max-w-md mx-auto bg-white min-h-screen relative pb-28 font-sans border-x border-slate-200 shadow-sm">
      
      {/* ========================================================
          APP HEADER: Logo (BizPoint)
          ======================================================== */}
      <div className="sticky top-0 z-30 px-5 py-3.5 flex items-center justify-center bg-white border-b border-slate-100 shadow-2xs">
        <div className="flex items-baseline">
          <span className="text-2xl font-black tracking-tight text-blue-700 font-sans leading-none">
            Biz
          </span>
          <span className="text-2xl font-black tracking-tight text-slate-900 font-sans leading-none">
            Point
          </span>
        </div>
      </div>

      {/* ========================================================
          TOP SEARCH BAR ON BERANDA (Replaces top saldo position)
          ======================================================== */}
      {mobileActiveTab === 'beranda' && (
        <div className="px-4 py-2.5 bg-white border-b border-slate-100">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari makanan, minuman, snack, ATK..."
              className="w-full pl-10 pr-9 py-2.5 bg-slate-100/90 text-slate-900 rounded-xl text-xs font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white border border-slate-200 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-slate-200/80 hover:bg-slate-300 text-slate-600 flex items-center justify-center"
                title="Hapus pencarian"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Quick BizPay Wallet Bar for Menu Tab */}
      {mobileActiveTab === 'menu' && (
        <div className="px-5 py-2.5 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-blue-700 text-white flex items-center justify-center text-xs font-black">
              {currentStudent.name.charAt(0)}
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block leading-none">
                {currentStudent.name} · {currentStudent.className}
              </span>
              <div className="flex items-center gap-1 mt-0.5">
                <Wallet className="w-3 h-3 text-blue-700" />
                <span className="text-xs font-black text-blue-950 tabular-nums">
                  {formatRp(currentStudent.balance)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setSelectedTopUpRequest(null);
                setTopUpModalOpen(true);
              }}
              className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 rounded-full text-[11px] font-bold shadow-2xs active:scale-95 transition-all"
            >
              <Plus className="w-3 h-3 stroke-[3]" />
              <span>Isi Saldo</span>
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification when adding item */}
      {addedToast && (
        <div className="absolute top-28 left-4 right-4 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-bold">{addedToast}</span>
          </div>
          <button
            onClick={onOpenCheckout}
            className="text-[11px] font-bold text-blue-300 underline"
          >
            Buka
          </button>
        </div>
      )}

      {/* ========================================================
          TAB CONTENT
          ======================================================== */}
      
      {/* ----------------- TAB 1: BERANDA ----------------- */}
      {mobileActiveTab === 'beranda' && (
        <div className="animate-fadeIn pb-6">
          
          {/* 1. SQUARE 3-SLIDE PROMO CAROUSEL WITH 3 CIRCLE INDICATORS INSIDE */}
          <div className="relative w-full rounded-none overflow-hidden">
            <div
              ref={promoScrollRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                if (el.clientWidth > 0) {
                  const nextIndex = Math.round(el.scrollLeft / el.clientWidth);
                  if (nextIndex !== activePromoSlide && nextIndex >= 0 && nextIndex <= 2) {
                    setActivePromoSlide(nextIndex);
                  }
                }
              }}
              className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar touch-pan-x"
            >
              {/* Slide 1: Menu Spesial Kantin */}
              <div className="w-full shrink-0 snap-center bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white px-5 pt-5 pb-9 relative overflow-hidden flex items-center justify-between min-h-[186px] rounded-none">
                <div className="absolute -top-10 -right-10 w-44 h-44 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>

                <div className="relative z-10 max-w-[58%]">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-200 block mb-1">
                    MENU SPESIAL KANTIN
                  </span>
                  <h2 className="text-lg font-black leading-tight tracking-tight text-white mb-1.5 drop-shadow-xs">
                    Nasi Ayam Crispy Sambal Bawang
                  </h2>
                  <p className="text-[11px] text-blue-100 font-medium mb-3 line-clamp-2">
                    Hangat, krispi &amp; higienis untuk harimu!
                  </p>

                  <button
                    onClick={() => {
                      const signature = products.find((p) => p.code === 'MKN-000') || products[0];
                      if (signature) handleAddToCartWithToast(signature);
                    }}
                    className="bg-white text-blue-900 hover:bg-blue-50 active:scale-95 text-xs font-black px-4 py-2 rounded-full shadow-md transition-all inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Pesan Sekarang</span>
                    <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                  </button>
                </div>

                <div className="relative z-10 w-[40%] flex justify-end">
                  <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden shadow-2xl border-2 border-white/30">
                    <img
                      src="/assets/images/canteen_crispy_chicken_1791098537276.jpg"
                      alt="Nasi Ayam Crispy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Slide 2: Snack & Minuman */}
              <div className="w-full shrink-0 snap-center bg-gradient-to-r from-indigo-700 via-blue-700 to-sky-600 text-white px-5 pt-5 pb-9 relative overflow-hidden flex items-center justify-between min-h-[186px] rounded-none">
                <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>

                <div className="relative z-10 max-w-[58%]">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-sky-200 block mb-1">
                    PAKET JAM ISTIRAHAT
                  </span>
                  <h2 className="text-lg font-black leading-tight tracking-tight text-white mb-1.5 drop-shadow-xs">
                    Snack Renyah &amp; Es Teh Segar
                  </h2>
                  <p className="text-[11px] text-blue-100 font-medium mb-3 line-clamp-2">
                    Camilan favorit dan minuman dingin di Business Center SMKN 46!
                  </p>

                  <button
                    onClick={() => setSelectedCategory('merchandise')}
                    className="bg-white text-blue-900 hover:bg-blue-50 active:scale-95 text-xs font-black px-4 py-2 rounded-full shadow-md transition-all inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Lihat Snack</span>
                    <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                  </button>
                </div>

                <div className="relative z-10 w-[40%] flex justify-end">
                  <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden shadow-2xl border-2 border-white/30">
                    <img
                      src="/assets/images/bizpoint_promo_snack_1790729544287.jpg"
                      alt="Promo Snack & Minuman"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Slide 3: ATK & Seragam Sekolah */}
              <div className="w-full shrink-0 snap-center bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-800 text-white px-5 pt-5 pb-9 relative overflow-hidden flex items-center justify-between min-h-[186px] rounded-none">
                <div className="absolute -top-10 -right-10 w-44 h-44 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>

                <div className="relative z-10 max-w-[58%]">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-300 block mb-1">
                    BUSINESS CENTER SMKN 46
                  </span>
                  <h2 className="text-lg font-black leading-tight tracking-tight text-white mb-1.5 drop-shadow-xs">
                    Alat Tulis &amp; Seragam Lengkap
                  </h2>
                  <p className="text-[11px] text-slate-200 font-medium mb-3 line-clamp-2">
                    Cek ketersediaan stok perlengkapan sekolah langsung di aplikasi.
                  </p>

                  <button
                    onClick={() => setSelectedCategory('atk')}
                    className="bg-white text-slate-900 hover:bg-slate-100 active:scale-95 text-xs font-black px-4 py-2 rounded-full shadow-md transition-all inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Lihat Paket ATK</span>
                    <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                  </button>
                </div>

                <div className="relative z-10 w-[40%] flex justify-end">
                  <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden shadow-2xl border-2 border-white/30">
                    <img
                      src="/assets/images/bizpoint_cat_stationery_1790729556476.jpg"
                      alt="Paket Alat Tulis Sekolah"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 3 Circular Pagination Dots Inside Bottom of Promo */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
              {[0, 1, 2].map((dotIndex) => (
                <button
                  key={dotIndex}
                  type="button"
                  onClick={() => scrollToPromoSlide(dotIndex)}
                  aria-label={`Slide promosi ${dotIndex + 1}`}
                  className={`w-2.5 h-2.5 rounded-full transition-all cursor-pointer ${
                    activePromoSlide === dotIndex
                      ? 'bg-white scale-110 shadow-xs'
                      : 'bg-white/40 hover:bg-white/70'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* 1B. QUICK BIZPAY WALLET BAR (Moved Below Promo Banner) */}
          <div className="px-5 py-2.5 bg-slate-50/90 border-b border-slate-200/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-blue-700 text-white flex items-center justify-center text-xs font-black">
                {currentStudent.name.charAt(0)}
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block leading-none">
                  {currentStudent.name} · {currentStudent.className}
                </span>
                <div className="flex items-center gap-1 mt-0.5">
                  <Wallet className="w-3.5 h-3.5 text-blue-700" />
                  <span className="text-xs font-black text-blue-950 tabular-nums">
                    {formatRp(currentStudent.balance)}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setSelectedTopUpRequest(null);
                setTopUpModalOpen(true);
              }}
              className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 rounded-full text-[11px] font-bold shadow-2xs active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-3 h-3 stroke-[3]" />
              <span>Isi Saldo</span>
            </button>
          </div>

          {/* Pending Top-Up Alert Ribbon if awaiting cashier validation */}
          {studentPendingTopUps.length > 0 && (
            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                setSelectedTopUpRequest(studentPendingTopUps[0]);
                setTopUpModalOpen(true);
              }}
              className="mx-4 mt-2.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 flex items-center justify-between text-xs cursor-pointer hover:bg-amber-100 transition-colors"
            >
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="text-[11px] font-bold">
                  Menunggu Kasir: {formatRp(studentPendingTopUps[0].amount)}
                </span>
              </div>
              <span className="text-[10px] font-bold underline text-blue-700">
                Lihat Tiket
              </span>
            </div>
          )}

          {/* Active Order Live Status Ribbon */}
          {studentOrders.some((o) => o.orderStatus !== 'selesai' && o.orderStatus !== 'dibatalkan') && (() => {
            const activeOrd = studentOrders.find(
              (o) => o.orderStatus !== 'selesai' && o.orderStatus !== 'dibatalkan'
            )!;
            const statusText =
              activeOrd.orderStatus === 'pending'
                ? 'Menunggu Konfirmasi Admin'
                : activeOrd.orderStatus === 'diproses'
                ? 'Pesanan Sedang Disiapkan'
                : activeOrd.orderStatus === 'diantar'
                ? 'Pesanan Sedang Diantar ke Kelas'
                : 'Pesanan Siap Diambil';
            return (
              <div
                role="button"
                tabIndex={0}
                onClick={() => setMobileActiveTab('dompet')}
                className="mx-4 mt-2.5 px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 flex items-center justify-between text-xs cursor-pointer hover:bg-blue-100/80 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {activeOrd.orderStatus === 'diantar' ? (
                    <Truck className="w-4 h-4 text-indigo-600 shrink-0" />
                  ) : (
                    <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold block truncate">{statusText}</span>
                    <span className="text-[10px] text-blue-700 font-mono">{activeOrd.invoiceNumber}</span>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-blue-700 shrink-0 ml-2 flex items-center gap-0.5">
                  Pantau <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            );
          })()}

          {/* 2. CATEGORY ICONS ROW (Circular Badges with Labels) */}
          <div className="py-1">
            <div
              onWheel={(e) => {
                if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                  e.currentTarget.scrollLeft += e.deltaY;
                }
              }}
              className="flex items-center justify-start gap-3.5 overflow-x-auto no-scrollbar touch-pan-x scroll-smooth px-4 py-2"
            >
              {categoryChips.map((chip) => {
                const isActive = selectedCategory === chip.key;
                return (
                  <button
                    key={chip.key}
                    onClick={() => {
                      setSelectedCategory(chip.key);
                    }}
                    className="flex flex-col items-center gap-1.5 shrink-0 min-w-[52px] group focus:outline-none cursor-pointer"
                  >
                    <div
                      className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                        isActive
                          ? 'ring-2 ring-blue-600 ring-offset-1 bg-blue-100/90 shadow-sm'
                          : `${chip.bgClass} border hover:border-blue-300`
                      }`}
                    >
                      {chip.icon}
                    </div>
                    <span
                      className={`text-[11px] font-bold tracking-tight text-center whitespace-nowrap ${
                        isActive ? 'text-blue-700 font-extrabold' : 'text-slate-600'
                      }`}
                    >
                      {chip.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. FEATURED ITEMS (Hidden while actively searching) */}
          {!searchQuery.trim() && (
            <div className="px-4 mt-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                  Menu Populer
                </h3>
                <button
                  onClick={() => {
                    setSelectedCategory('all');
                    setMobileActiveTab('menu');
                  }}
                  className="text-xs font-bold text-blue-700 hover:text-blue-800"
                >
                  Lihat Semua
                </button>
              </div>

              {/* Featured Cards Side-by-Side Carousel */}
              <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-2">
                {featuredProducts.map((item, index) => {
                  const colors = [
                    'bg-blue-50/80 border-blue-100',
                    'bg-amber-50/80 border-amber-100',
                    'bg-emerald-50/80 border-emerald-100',
                    'bg-cyan-50/80 border-cyan-100',
                    'bg-orange-50/80 border-orange-100',
                  ];
                  const cardColor = colors[index % colors.length];

                  const isOut = item.stock <= 0;
                  const isLow = item.stock > 0 && item.stock <= item.minStock;
                  const inCartItem = cart.find((c) => c.product.id === item.id);
                  const maxReached = !!inCartItem && inCartItem.quantity >= item.stock;

                  return (
                    <div
                      key={item.id}
                      className="w-36 shrink-0 bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between overflow-hidden"
                    >
                      <div className={`p-2.5 ${cardColor} relative flex flex-col items-center justify-center`}>
                        <span className="absolute top-2 left-2 text-[9px] font-extrabold uppercase tracking-wider bg-white text-blue-700 px-1.5 py-0.5 rounded-full shadow-2xs border border-blue-100">
                          FAVORIT
                        </span>
                        <div className="w-24 h-24 rounded-xl overflow-hidden mt-3 shadow-xs relative">
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className={`w-full h-full object-cover ${isOut ? 'opacity-50 grayscale' : ''}`}
                            onError={(e) => {
                              e.currentTarget.src = '/assets/images/canteen_crispy_chicken_1791098537276.jpg';
                            }}
                          />
                          {isOut && (
                            <div className="absolute inset-0 bg-slate-900/50 flex items-center justify-center">
                              <span className="text-[9px] font-extrabold text-white bg-rose-600 px-2 py-0.5 rounded-full">
                                HABIS
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="p-3 flex flex-col justify-between flex-1">
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">
                            {item.name}
                          </h4>
                          <span
                            className={`text-[10px] font-bold block mt-1 ${
                              isOut ? 'text-rose-600' : isLow ? 'text-amber-600' : 'text-emerald-700'
                            }`}
                          >
                            {isOut ? 'Stok Habis' : `Stok: ${item.stock} ${item.unit}`}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-xs font-black text-blue-700 tabular-nums">
                            {formatRp(item.sellingPrice)}
                          </span>

                          <button
                            onClick={(e) => handleAddToCartWithToast(item, e)}
                            disabled={isOut || maxReached}
                            className="w-7 h-7 rounded-full bg-blue-700 hover:bg-blue-800 disabled:opacity-35 text-white flex items-center justify-center shadow-xs active:scale-95 transition-all"
                            title={isOut ? 'Stok Habis' : 'Tambah ke Keranjang'}
                          >
                            <Plus className="w-4 h-4 stroke-[2.5]" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. ALL PRODUCTS GRID */}
          <div className="px-4 mt-5">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {searchQuery.trim()
                  ? `Hasil Pencarian "${searchQuery.trim()}"`
                  : selectedCategory === 'all'
                  ? 'Semua Menu Kantin'
                  : `Kategori: ${selectedCategory.toUpperCase()}`}
              </h3>
              <span className="text-xs font-medium text-slate-400">
                {filteredProducts.length} produk
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {filteredProducts.map((product) => {
                const inCartItem = cart.find((c) => c.product.id === product.id);
                const isOutOfStock = product.stock <= 0;
                const isLowStock = product.stock > 0 && product.stock <= product.minStock;

                return (
                  <div
                    key={product.id}
                    className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow"
                  >
                    <div className="relative aspect-square bg-slate-100 overflow-hidden">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className={`w-full h-full object-cover ${isOutOfStock ? 'opacity-50 grayscale' : ''}`}
                        onError={(e) => {
                          e.currentTarget.src = '/assets/images/canteen_crispy_chicken_1791098537276.jpg';
                        }}
                      />
                      {isOutOfStock ? (
                        <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center">
                          <span className="text-[10px] font-extrabold text-white bg-rose-600 px-2 py-0.5 rounded-full">
                            HABIS
                          </span>
                        </div>
                      ) : (
                        <span
                          className={`absolute top-2 left-2 text-[9px] font-extrabold px-2 py-0.5 rounded-md shadow-xs ${
                            isLowStock
                              ? 'bg-amber-500 text-white'
                              : 'bg-white/90 text-slate-800 border border-slate-200/70'
                          }`}
                        >
                          Stok: {product.stock} {product.unit}
                        </span>
                      )}
                    </div>

                    <div className="p-2.5 flex flex-col justify-between flex-1">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 line-clamp-1">
                          {product.name}
                        </h4>
                        <div className="flex items-center justify-between gap-1 mt-0.5">
                          <span className="text-[11px] font-black text-blue-700 tabular-nums">
                            {formatRp(product.sellingPrice)}
                          </span>
                          <span
                            className={`text-[10px] font-bold ${
                              isOutOfStock ? 'text-rose-600' : isLowStock ? 'text-amber-600' : 'text-emerald-700'
                            }`}
                          >
                            {isOutOfStock ? 'Habis' : `Sisa ${product.stock}`}
                          </span>
                        </div>
                      </div>

                      <div className="mt-2">
                        {isOutOfStock ? (
                          <span className="text-[10px] font-medium text-slate-400 block text-center py-1">
                            Stok Kosong
                          </span>
                        ) : inCartItem ? (
                          <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg p-1">
                            <button
                              onClick={() => updateCartQuantity(product.id, inCartItem.quantity - 1)}
                              className="w-6 h-6 rounded bg-white text-blue-700 flex items-center justify-center font-bold text-xs shadow-2xs hover:bg-blue-100"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-black text-blue-900 tabular-nums">
                              {inCartItem.quantity}
                            </span>
                            <button
                              onClick={() => updateCartQuantity(product.id, inCartItem.quantity + 1)}
                              disabled={inCartItem.quantity >= product.stock}
                              className="w-6 h-6 rounded bg-blue-700 text-white flex items-center justify-center font-bold text-xs shadow-2xs hover:bg-blue-800 disabled:opacity-50"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={(e) => handleAddToCartWithToast(product, e)}
                            className="w-full py-1.5 px-3 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-xl shadow-2xs flex items-center justify-center gap-1 active:scale-95 transition-all"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>Beli</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      )}

      {/* ----------------- TAB 2: MENU (KATALOG LENGKAP) ----------------- */}
      {mobileActiveTab === 'menu' && (
        <div className="p-4 animate-fadeIn pb-6">
          <div className="mb-3">
            <h2 className="text-lg font-black text-slate-900">Katalog Lengkap</h2>
            <p className="text-xs text-slate-500">Pilih menu favorit sekolah Anda</p>
          </div>

          {/* Search */}
          <div className="relative mb-3">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari produk di kantin..."
              className="w-full pl-10 pr-4 py-2 bg-slate-100 text-slate-900 rounded-xl text-xs font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Horizontal Category Switcher */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3">
            {categoryChips.map((chip) => (
              <button
                key={chip.key}
                onClick={() => setSelectedCategory(chip.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                  selectedCategory === chip.key
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Catalog Grid */}
          <div className="grid grid-cols-2 gap-3">
            {filteredProducts.map((product) => {
              const inCartItem = cart.find((c) => c.product.id === product.id);
              const isOutOfStock = product.stock <= 0;
              const isLowStock = product.stock > 0 && product.stock <= product.minStock;
              const maxReached = !!inCartItem && inCartItem.quantity >= product.stock;

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between"
                >
                  <div className="relative aspect-square bg-slate-100 overflow-hidden">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className={`w-full h-full object-cover ${isOutOfStock ? 'opacity-50 grayscale' : ''}`}
                      onError={(e) => {
                        e.currentTarget.src = '/assets/images/canteen_crispy_chicken_1791098537276.jpg';
                      }}
                    />
                    {isOutOfStock ? (
                      <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center">
                        <span className="text-[10px] font-extrabold text-white bg-rose-600 px-2 py-0.5 rounded-full">
                          HABIS
                        </span>
                      </div>
                    ) : (
                      <span
                        className={`absolute top-2 left-2 text-[9px] font-extrabold px-2 py-0.5 rounded-md shadow-xs ${
                          isLowStock
                            ? 'bg-amber-500 text-white'
                            : 'bg-white/90 text-slate-800 border border-slate-200/70'
                        }`}
                      >
                        Stok: {product.stock} {product.unit}
                      </span>
                    )}
                  </div>
                  <div className="p-2.5">
                    <h4 className="text-xs font-bold text-slate-900 line-clamp-1">
                      {product.name}
                    </h4>
                    <div className="flex items-center justify-between gap-1 mt-0.5">
                      <span className="text-xs font-black text-blue-700">
                        {formatRp(product.sellingPrice)}
                      </span>
                      <span
                        className={`text-[10px] font-bold ${
                          isOutOfStock ? 'text-rose-600' : isLowStock ? 'text-amber-600' : 'text-emerald-700'
                        }`}
                      >
                        {isOutOfStock ? 'Stok Habis' : `${product.stock} ${product.unit}`}
                      </span>
                    </div>
                    <button
                      onClick={(e) => handleAddToCartWithToast(product, e)}
                      disabled={isOutOfStock || maxReached}
                      className="w-full mt-2 py-1.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-40 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1 active:scale-95 transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        {isOutOfStock
                          ? 'Stok Habis'
                          : inCartItem
                          ? `Tambah (${inCartItem.quantity})`
                          : 'Pesan'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ----------------- TAB 3: DOMPET / BIZPAY ----------------- */}
      {(mobileActiveTab === 'dompet' || mobileActiveTab === 'pesanan') && (
        <div className="p-4 animate-fadeIn pb-6">
          
          {/* Card Digital Siswa */}
          <div className="bg-gradient-to-br from-blue-800 to-indigo-950 text-white rounded-3xl p-5 shadow-xl relative overflow-hidden mb-4">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-[10px] uppercase font-extrabold tracking-widest text-blue-200 block">
                  KARTU DIGITAL SISWA
                </span>
                <h3 className="text-base font-black text-white">{currentStudent.name}</h3>
                <span className="text-xs text-blue-200">
                  NIS: {currentStudent.nis} · {currentStudent.className}
                </span>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center">
                <Wallet className="w-5 h-5 text-blue-200" />
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-blue-200 block uppercase font-bold">
                  Saldo BizPay
                </span>
                <span className="text-xl font-black text-white tabular-nums">
                  {formatRp(currentStudent.balance)}
                </span>
              </div>

              <button
                onClick={() => {
                  setSelectedTopUpRequest(null);
                  setTopUpModalOpen(true);
                }}
                className="px-4 py-2 bg-white text-blue-900 rounded-full text-xs font-extrabold shadow-md hover:bg-blue-50 active:scale-95 transition-all flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>+ Isi Saldo</span>
              </button>
            </div>
          </div>

          {/* Pending Top-Up Card */}
          {studentPendingTopUps.length > 0 && (
            <div className="mb-4 bg-amber-50 border border-amber-300 rounded-2xl p-3.5 text-amber-950 shadow-xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold flex items-center gap-1.5 text-amber-900">
                  <Clock className="w-4 h-4 animate-spin text-amber-600" />
                  Antrean Top-Up Menunggu Validasi Kasir
                </span>
                <span className="text-xs font-mono font-bold bg-white px-2 py-0.5 rounded border border-amber-200">
                  {studentPendingTopUps[0].referenceCode}
                </span>
              </div>
              <p className="text-xs text-amber-800">
                Nominal: <strong className="font-bold">{formatRp(studentPendingTopUps[0].amount)}</strong> via {studentPendingTopUps[0].method === 'kasir' ? 'Setor Kasir' : 'QRIS'}.
              </p>
              <button
                onClick={() => {
                  setSelectedTopUpRequest(studentPendingTopUps[0]);
                  setTopUpModalOpen(true);
                }}
                className="mt-2 text-xs font-bold text-blue-700 bg-white border border-blue-200 px-3 py-1 rounded-lg hover:bg-blue-50"
              >
                Buka Barcode / Tiket Kasir
              </button>
            </div>
          )}

          {/* Riwayat & Pelacakan Sesi Pesanan Siswa */}
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2.5">
              Status &amp; Riwayat Pesanan
            </h4>

            {studentOrders.length === 0 ? (
              <div className="text-center py-8 bg-slate-50 rounded-2xl border border-slate-200">
                <ShoppingBag className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
                <p className="text-xs text-slate-500">Belum ada transaksi belanja.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {studentOrders.map((order) => {
                  const steps =
                    order.fulfillmentType === 'antar'
                      ? [
                          { key: 'pending', label: 'Konfirmasi Admin' },
                          { key: 'diproses', label: 'Diproses' },
                          { key: 'diantar', label: 'Sedang Diantar' },
                          { key: 'selesai', label: 'Sampai' },
                        ]
                      : [
                          { key: 'pending', label: 'Konfirmasi Admin' },
                          { key: 'diproses', label: 'Disiapkan' },
                          { key: 'siap_diambil', label: 'Siap Diambil' },
                          { key: 'selesai', label: 'Selesai' },
                        ];

                  const activeStepIdx =
                    order.orderStatus === 'selesai'
                      ? 3
                      : order.orderStatus === 'diantar' || order.orderStatus === 'siap_diambil'
                      ? 2
                      : order.orderStatus === 'diproses'
                      ? 1
                      : 0;

                  const existingFeedback = feedbacks.find((f) => f.orderId === order.id);
                  const draft = orderFeedbackInputs[order.id] || { category: 'saran' as const, message: '' };

                  return (
                    <div
                      key={order.id}
                      className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-3"
                    >
                      {/* Top Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-xs font-mono font-bold text-blue-800 block">
                            {order.invoiceNumber}
                          </span>
                          <span className="text-[11px] text-slate-500 block mt-0.5">
                            {order.items.map((it) => `${it.quantity}x ${it.productName}`).join(', ')}
                          </span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            {order.fulfillmentType === 'antar'
                              ? `Antar ke: ${order.deliveryLocation || order.studentClass}`
                              : 'Ambil di Counter Business Center'}
                          </span>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-xs font-black text-slate-900 tabular-nums block">
                            {formatRp(order.totalAmount)}
                          </span>
                          <span className="text-[10px] uppercase font-bold text-slate-400">
                            {order.paymentMethod === 'saldo' ? 'BizPay' : order.paymentMethod}
                          </span>
                        </div>
                      </div>

                      {/* 4-Step Delivery/Order Session Progress */}
                      {order.orderStatus !== 'dibatalkan' && (
                        <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100 space-y-2">
                          <div className="grid grid-cols-4 gap-1">
                            {steps.map((step, idx) => {
                              const done = idx <= activeStepIdx;
                              const isCurrent = idx === activeStepIdx;
                              return (
                                <div key={step.key} className="text-center">
                                  <div
                                    className={`h-1.5 rounded-full mb-1.5 transition-colors ${
                                      done
                                        ? order.orderStatus === 'selesai'
                                          ? 'bg-emerald-500'
                                          : 'bg-blue-600'
                                        : 'bg-slate-200'
                                    }`}
                                  />
                                  <span
                                    className={`text-[9px] leading-tight block ${
                                      isCurrent
                                        ? 'font-extrabold text-slate-900'
                                        : done
                                        ? 'font-semibold text-blue-700'
                                        : 'text-slate-400'
                                    }`}
                                  >
                                    {step.label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                            <span className="text-[11px] font-semibold text-slate-700">
                              {order.orderStatus === 'pending'
                                ? 'Menunggu konfirmasi Admin...'
                                : order.orderStatus === 'diproses'
                                ? 'Pesanan sedang disiapkan Admin'
                                : order.orderStatus === 'diantar'
                                ? 'Pesanan sedang diantar ke kelas!'
                                : order.orderStatus === 'siap_diambil'
                                ? 'Siap diambil di counter'
                                : 'Pesanan sudah sampai!'}
                            </span>

                            {order.orderStatus === 'diantar' && (
                              <button
                                type="button"
                                onClick={() => updateOrderStatus(order.id, 'selesai')}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded-lg shrink-0 cursor-pointer"
                              >
                                Pesanan Sampai
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            order.paymentStatus === 'lunas'
                              ? 'bg-emerald-100 text-emerald-800'
                              : order.paymentStatus === 'menunggu_konfirmasi'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {order.paymentStatus === 'lunas'
                            ? 'Pembayaran Lunas'
                            : order.paymentStatus === 'menunggu_konfirmasi'
                            ? 'Menunggu Konfirmasi Admin'
                            : 'Belum Bayar'}
                        </span>

                        <div className="flex items-center gap-1.5">
                          {order.paymentMethod === 'qris' && order.paymentStatus !== 'lunas' && (
                            <button
                              type="button"
                              onClick={() => onOpenQris(order)}
                              className="px-2.5 py-1 text-[11px] font-bold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
                            >
                              Bayar QRIS
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenReceipt(order)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
                          >
                            Struk
                          </button>
                        </div>
                      </div>

                      {/* Kritik & Saran Form when Order Has Arrived (selesai) */}
                      {order.orderStatus === 'selesai' && (
                        <div className="pt-2.5 border-t border-slate-100">
                          {existingFeedback ? (
                            <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] text-emerald-900">
                              <span className="font-bold capitalize block mb-0.5">
                                {existingFeedback.category} Anda Terkirim:
                              </span>
                              <p className="text-emerald-800">{existingFeedback.message}</p>
                            </div>
                          ) : (
                            <div className="space-y-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1">
                                  <MessageSquare className="w-3.5 h-3.5 text-blue-700" />
                                  <span>Kritik &amp; Saran Pesanan</span>
                                </span>
                                <div className="flex items-center gap-1">
                                  {(['kritik', 'saran'] as const).map((cat) => (
                                    <button
                                      key={cat}
                                      type="button"
                                      onClick={() =>
                                        setOrderFeedbackInputs((prev) => ({
                                          ...prev,
                                          [order.id]: { ...draft, category: cat },
                                        }))
                                      }
                                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold capitalize cursor-pointer ${
                                        draft.category === cat
                                          ? 'bg-blue-700 text-white'
                                          : 'bg-white text-slate-600 border border-slate-200'
                                      }`}
                                    >
                                      {cat}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <textarea
                                rows={2}
                                value={draft.message}
                                onChange={(e) =>
                                  setOrderFeedbackInputs((prev) => ({
                                    ...prev,
                                    [order.id]: { ...draft, message: e.target.value },
                                  }))
                                }
                                placeholder="Tulis kritik atau saran tentang pesanan & layanan pengantaran..."
                                className="w-full p-2 text-[11px] bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                              />
                              <button
                                type="button"
                                disabled={!draft.message.trim()}
                                onClick={() => {
                                  addFeedback({
                                    orderId: order.id,
                                    invoiceNumber: order.invoiceNumber,
                                    category: draft.category,
                                    message: draft.message,
                                  });
                                }}
                                className="w-full py-1.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-40 text-white text-[11px] font-bold rounded-lg transition-colors cursor-pointer"
                              >
                                Kirim {draft.category === 'kritik' ? 'Kritik' : 'Saran'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      )}

      {/* ----------------- TAB 4: PROFIL ----------------- */}
      {(mobileActiveTab === 'profil' || mobileActiveTab === 'notif') && (
        <div className="p-4 animate-fadeIn pb-6">
          <div className="text-center py-6 border-b border-slate-100">
            <div className="w-20 h-20 rounded-full bg-blue-700 text-white text-2xl font-black flex items-center justify-center mx-auto mb-2 shadow-md">
              {currentStudent.name.charAt(0)}
            </div>
            <h2 className="text-base font-black text-slate-900">{currentStudent.name}</h2>
            <p className="text-xs text-slate-500">
              NIS: {currentStudent.nis} · {currentStudent.className}
            </p>

            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-bold border border-blue-200">
              <span>Saldo BizPay:</span>
              <span className="tabular-nums font-black">{formatRp(currentStudent.balance)}</span>
            </div>
          </div>

          <div className="py-4 space-y-4">
            {authUser?.role === 'admin' && (
              <>
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                    Ganti Akun Siswa (Simulasi)
                  </h3>
                  <div className="space-y-1.5">
                    {students.map((std) => (
                      <button
                        key={std.id}
                        onClick={() => setCurrentStudent(std)}
                        className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left text-xs transition-colors ${
                          std.id === currentStudent.id
                            ? 'border-blue-600 bg-blue-50/70 font-bold text-blue-900'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div>
                          <span className="block font-bold">{std.name}</span>
                          <span className="text-[10px] text-slate-400">
                            {std.className} · NIS {std.nis}
                          </span>
                        </div>
                        <span className="font-bold text-blue-900">{formatRp(std.balance)}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                    Akses Mode Pengelola
                  </h3>
                  <button
                    onClick={() => setCurrentRole('admin')}
                    className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Buka Dashboard Kasir / Admin</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}

            <div className="pt-2">
              <button
                onClick={() => void logout()}
                className="w-full py-2.5 px-4 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar Akun</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          FLOATING CART SUMMARY (WHEN CART HAS ITEMS)
          ======================================================== */}
      {cartTotalItems > 0 && (mobileActiveTab === 'beranda' || mobileActiveTab === 'menu') && (
        <div className="fixed bottom-20 left-0 right-0 max-w-md mx-auto px-4 z-30 pointer-events-none">
          <div className="pointer-events-auto bg-blue-800 text-white p-3.5 rounded-2xl shadow-xl border border-blue-600 flex items-center justify-between animate-bounceOnce">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center text-white">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold block">{cartTotalItems} Menu Terpilih</span>
                <span className="text-xs font-black text-blue-200 tabular-nums">
                  {formatRp(cartTotalAmount)}
                </span>
              </div>
            </div>

            <button
              onClick={onOpenCheckout}
              className="bg-white text-blue-900 font-black text-xs px-4 py-2 rounded-xl shadow-md hover:bg-blue-50 active:scale-95 transition-all flex items-center gap-1.5"
            >
              <span>Bayar</span>
              <ChevronRight className="w-4 h-4 stroke-[3]" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================
          FIXED BOTTOM NAVIGATION BAR (Matches exactly the 4 tabs in image)
          ======================================================== */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2">
        <div className="grid grid-cols-4 items-center">
          
          {/* Tab 1: Home (Beranda) */}
          <button
            onClick={() => setMobileActiveTab('beranda')}
            className={`flex flex-col items-center justify-center py-1 transition-colors ${
              mobileActiveTab === 'beranda'
                ? 'text-blue-700 font-extrabold'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Home className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Beranda</span>
          </button>

          {/* Tab 2: Menu (Katalog) */}
          <button
            onClick={() => setMobileActiveTab('menu')}
            className={`flex flex-col items-center justify-center py-1 transition-colors ${
              mobileActiveTab === 'menu'
                ? 'text-blue-700 font-extrabold'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Store className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Menu</span>
          </button>

          {/* Tab 3: Dompet / BizPay */}
          <button
            onClick={() => setMobileActiveTab('dompet')}
            className={`flex flex-col items-center justify-center py-1 transition-colors relative ${
              mobileActiveTab === 'dompet' || mobileActiveTab === 'pesanan'
                ? 'text-blue-700 font-extrabold'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Wallet className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Dompet</span>
            {studentPendingTopUps.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-500 absolute top-1 right-6 animate-pulse"></span>
            )}
          </button>

          {/* Tab 4: Profil */}
          <button
            onClick={() => setMobileActiveTab('profil')}
            className={`flex flex-col items-center justify-center py-1 transition-colors ${
              mobileActiveTab === 'profil' || mobileActiveTab === 'notif'
                ? 'text-blue-700 font-extrabold'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <User className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Profil</span>
          </button>

        </div>
      </nav>

      {/* Top Up Modal with Kasir & QRIS Options */}
      <TopUpModal
        isOpen={topUpModalOpen}
        onClose={() => {
          setTopUpModalOpen(false);
          setSelectedTopUpRequest(null);
        }}
        initialRequest={selectedTopUpRequest}
      />

    </div>
  );
};
