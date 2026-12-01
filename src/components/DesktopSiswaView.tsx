import React, { useState, useEffect } from 'react';
import { useApp, DELIVERY_FEE } from '../context/AppContext';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  Clock,
  MapPin,
  Utensils,
  Coffee,
  PenTool,
  Shirt,
  Sparkles,
  Printer,
  Wallet,
  QrCode,
  CheckCircle2,
  Receipt,
  CreditCard,
  Building,
  RotateCcw,
  Check,
  Star,
  Heart,
  Bell,
  Cookie,
  ArrowUpRight,
  ChevronRight,
  ChevronDown,
  ExternalLink,
  Flame,
  ShieldCheck,
  Smartphone,
  User,
  LogOut,
  MessageSquare,
  Truck,
  AlertTriangle,
} from 'lucide-react';
import { Product, ProductCategory, Order, FulfillmentType, PaymentMethod, TopUpRequest, UserRole } from '../types';
import QRCode from 'qrcode';
import { TopUpModal } from './TopUpModal';

interface DesktopSiswaViewProps {
  onOpenReceipt: (order: Order) => void;
  onOpenQris: (order: Order) => void;
}

export const DesktopSiswaView: React.FC<DesktopSiswaViewProps> = ({
  onOpenReceipt,
  onOpenQris,
}) => {
  const {
    authUser,
    logout,
    products,
    currentStudent,
    students,
    setCurrentStudent,
    orders,
    cart,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    cartTotalAmount,
    cartTotalItems,
    createOrder,
    topUpRequests,
    currentRole,
    setCurrentRole,
    viewMode,
    setViewMode,
    updateOrderStatus,
    feedbacks,
    addFeedback,
  } = useApp();

  // Active sub-tab: 'katalog' matches the Food Delivery Web App mockup layout!
  const [activeTab, setActiveTab] = useState<'katalog' | 'pesanan' | 'bizpay' | 'info'>('katalog');
  const [isTopUpModalOpen, setIsTopUpModalOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [selectedTopUpRequest, setSelectedTopUpRequest] = useState<TopUpRequest | null>(null);
  const [walletTab, setWalletTab] = useState<'belanja' | 'topup'>('belanja');
  const [cartBalanceError, setCartBalanceError] = useState<string | null>(null);
  const [orderFeedbackInputs, setOrderFeedbackInputs] = useState<
    Record<string, { category: 'kritik' | 'saran' | 'pujian'; message: string }>
  >({});

  // Filter & search states
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllCatalog, setShowAllCatalog] = useState(false);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({
    'prod-0': true,
    'prod-2': true,
    'prod-5': true,
  });

  // Checkout states
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('ambil');
  const [deliveryLocation, setDeliveryLocation] = useState(
    currentStudent.className ? `Kelas ${currentStudent.className}` : ''
  );
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('saldo');
  const [isProcessingOrder, setIsProcessingOrder] = useState(false);
  const [isOptionsExpanded, setIsOptionsExpanded] = useState(false);

  // Orders status filter
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | 'belum_bayar' | 'diproses' | 'selesai'>('all');

  // Student card QR code
  const [studentCardQr, setStudentCardQr] = useState<string>('');

  useEffect(() => {
    QRCode.toDataURL(`BIZPOINT-STD:${currentStudent.nis}`, {
      width: 140,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => setStudentCardQr(url))
      .catch((err) => console.error(err));
  }, [currentStudent.nis]);

  const toggleFavorite = (productId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setFavorites((prev) => ({ ...prev, [productId]: !prev[productId] }));
  };

  const formatRp = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  // Mockup category pills matching the exact squircle design
  const menuCategories: {
    key: ProductCategory | 'all';
    label: string;
    sublabel: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: 'all',
      label: 'Semua',
      sublabel: 'All Items',
      icon: <Sparkles className="w-5 h-5" />,
    },
    {
      key: 'makanan',
      label: 'Makanan',
      sublabel: 'Hot Food',
      icon: <Utensils className="w-5 h-5" />,
    },
    {
      key: 'minuman',
      label: 'Minuman',
      sublabel: 'Beverages',
      icon: <Coffee className="w-5 h-5" />,
    },
    {
      key: 'merchandise', // used for Snacks / Camilan
      label: 'Snack & Roti',
      sublabel: 'Bakery',
      icon: <Cookie className="w-5 h-5" />,
    },
    {
      key: 'atk',
      label: 'Paket ATK',
      sublabel: 'Stationery',
      icon: <PenTool className="w-5 h-5" />,
    },
    {
      key: 'seragam',
      label: 'Seragam',
      sublabel: 'Uniforms',
      icon: <Shirt className="w-5 h-5" />,
    },
    {
      key: 'jasa',
      label: 'Fotokopi',
      sublabel: 'Print & Copy',
      icon: <Printer className="w-5 h-5" />,
    },
  ];

  // Filter products by category and search
  const filteredProducts = products.filter((prod) => {
    const matchCat = selectedCategory === 'all' || prod.category === selectedCategory;
    const matchSearch =
      prod.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prod.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prod.code.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  // Section 1: "Katalog Produk" (tampilkan semua jika sedang filter/cari/See All)
  const nearYouProducts =
    showAllCatalog || selectedCategory !== 'all' || searchQuery.trim() !== ''
      ? filteredProducts
      : filteredProducts.slice(0, 8);

  // Section 2: "Most Popular" (Paling Banyak Dipesan Siswa)
  const mostPopularProducts = [...filteredProducts]
    .sort((a, b) => b.soldCount - a.soldCount)
    .slice(0, 4);

  // Student orders
  const studentOrders = orders.filter(
    (o) => o.studentId === currentStudent.id || o.studentName.toLowerCase().includes(currentStudent.name.toLowerCase())
  );

  const filteredStudentOrders = studentOrders.filter((ord) => {
    if (orderStatusFilter === 'all') return true;
    if (orderStatusFilter === 'belum_bayar') return ord.paymentStatus !== 'lunas';
    if (orderStatusFilter === 'diproses')
      return (
        ord.orderStatus === 'pending' ||
        ord.orderStatus === 'diproses' ||
        ord.orderStatus === 'siap_diambil' ||
        ord.orderStatus === 'diantar'
      );
    if (orderStatusFilter === 'selesai') return ord.orderStatus === 'selesai';
    return true;
  });

  const unpaidCount = studentOrders.filter(
    (o) => o.paymentStatus !== 'lunas' || o.orderStatus !== 'selesai'
  ).length;

  const handleCheckoutDirect = () => {
    if (cart.length === 0) return;

    if (fulfillmentType === 'antar' && paymentMethod === 'cash') {
      setCartBalanceError('Pesanan diantar ke kelas tidak dapat dibayar tunai di kasir. Silakan pilih QRIS atau BizPay.');
      return;
    }

    const finalAmount = cartTotalAmount + (fulfillmentType === 'antar' ? DELIVERY_FEE : 0);
    if (paymentMethod === 'saldo' && currentStudent.balance < finalAmount) {
      setCartBalanceError(
        `Saldo BizPay (${formatRp(currentStudent.balance)}) tidak mencukupi untuk total ${formatRp(finalAmount)}. Silakan isi saldo terlebih dahulu.`
      );
      setSelectedTopUpRequest(null);
      setIsTopUpModalOpen(true);
      return;
    }
    setCartBalanceError(null);

    setIsProcessingOrder(true);
    try {
      const newOrder = createOrder({
        fulfillmentType,
        deliveryLocation: fulfillmentType === 'antar' ? (deliveryLocation || `Kelas ${currentStudent.className}`) : undefined,
        deliveryNotes: fulfillmentType === 'antar' ? deliveryNotes : undefined,
        paymentMethod,
      });

      setIsProcessingOrder(false);

      if (paymentMethod === 'qris') {
        onOpenQris(newOrder);
      } else {
        onOpenReceipt(newOrder);
      }
    } catch (err) {
      console.error(err);
      setCartBalanceError(err instanceof Error ? err.message : 'Gagal membuat pesanan.');
      setIsProcessingOrder(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-white font-sans text-slate-800 relative">
      <div className="w-full px-4 sm:px-6 lg:px-10 py-5 min-h-screen">
        
        {/* ========================================================
            TOP BAR: LOGO | SEARCH PILL | NOTIF & PROFILE
            ======================================================== */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          
          {/* Brand Logo - BizPoint */}
          <div className="flex items-center">
            <div
              className="flex items-baseline cursor-pointer select-none group"
              onClick={() => setActiveTab('katalog')}
              title="BizPoint Beranda"
            >
              <span className="text-2xl font-black tracking-tight text-blue-700 font-sans">
                Biz
              </span>
              <span className="text-2xl font-black tracking-tight text-slate-900 font-sans">
                Point
              </span>
            </div>
          </div>

          {/* Center Search Bar with Blue "Search" Button */}
          <div className="flex-1 max-w-lg mx-auto w-full">
            <div className="bg-slate-50 hover:bg-white border border-slate-200/90 rounded-2xl p-1.5 pl-4 flex items-center justify-between shadow-2xs transition-all focus-within:ring-2 focus-within:ring-blue-600/20 focus-within:bg-white focus-within:border-blue-600">
              <div className="flex items-center gap-2.5 flex-1 mr-2">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari menu & kebutuhan sekolah..."
                  className="w-full bg-transparent text-xs sm:text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="text-slate-400 hover:text-slate-600 text-xs px-1 cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>
              <button
                type="button"
                className="bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
              >
                Search
              </button>
            </div>
          </div>

          {/* Right Zone: Saldo Badge, Bell Notification & Profile Avatar / Logo Profil */}
          <div className="flex items-center gap-3 self-end md:self-auto relative">
            
            {/* Quick Saldo BizPay Chip */}
            <div className="hidden sm:flex items-center gap-2 bg-slate-50 border border-slate-200/90 py-1.5 px-3 rounded-2xl">
              <div className="flex items-center gap-1.5 text-xs">
                <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-[11px] text-slate-500 font-medium">Saldo:</span>
                <span className="font-extrabold text-blue-700 tabular-nums">{formatRp(currentStudent.balance)}</span>
              </div>
              <button
                onClick={() => {
                  setSelectedTopUpRequest(null);
                  setIsTopUpModalOpen(true);
                }}
                className="bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-bold px-2.5 py-1 rounded-xl shadow-xs transition-all flex items-center gap-1 active:scale-95 cursor-pointer"
                title="Isi Saldo BizPay"
              >
                <Plus className="w-3 h-3 stroke-[3]" />
                <span>Top-Up</span>
              </button>
            </div>

            {/* Notification Bell */}
            <button
              onClick={() => setActiveTab('pesanan')}
              className="relative w-10 h-10 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-600 flex items-center justify-center transition-colors border border-slate-200/80 cursor-pointer"
              title="Pesanan & Notifikasi"
            >
              <Bell className="w-4 h-4" />
              {unpaidCount > 0 && (
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 absolute top-2 right-2 ring-2 ring-white"></span>
              )}
            </button>

            {/* Profile Logo / Avatar Button with Popover Menu */}
            <div className="relative">
              <button
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-2xl hover:bg-slate-100 transition-all border border-slate-200/80 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                title="Profil Siswa & Pengaturan"
              >
                {/* Circular Profile Avatar / Logo Profil */}
                <div className="relative w-9 h-9 rounded-full bg-gradient-to-tr from-blue-700 via-indigo-600 to-cyan-500 p-0.5 shadow-sm">
                  <div className="w-full h-full rounded-full bg-blue-700 flex items-center justify-center text-white font-black text-sm uppercase overflow-hidden">
                    <span>{currentStudent.name.charAt(0)}</span>
                  </div>
                  {/* Active green status dot */}
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white"></span>
                </div>
                <div className="hidden xl:flex flex-col text-left">
                  <span className="text-xs font-bold text-slate-800 leading-tight max-w-[110px] truncate">
                    {currentStudent.name}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {currentStudent.className}
                  </span>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isProfileMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Profile Dropdown Popover */}
              {isProfileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsProfileMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-3xl shadow-2xl border border-slate-200/90 p-5 z-50 text-slate-800 font-sans">
                    {/* User Profile Header */}
                    <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-blue-700 via-indigo-600 to-cyan-500 p-0.5 shadow-md shadow-blue-700/20">
                        <div className="w-full h-full rounded-full bg-blue-700 flex items-center justify-center text-white font-black text-lg">
                          {currentStudent.name.charAt(0)}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-black text-slate-900 truncate">
                          {currentStudent.name}
                        </h4>
                        <p className="text-xs text-slate-500 font-medium">
                          {currentStudent.className} • NIS {currentStudent.nis}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5 text-xs font-extrabold text-blue-700">
                          <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{formatRp(currentStudent.balance)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Quick Saldo Action */}
                    <div className="py-3 border-b border-slate-100">
                      <button
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          setSelectedTopUpRequest(null);
                          setIsTopUpModalOpen(true);
                        }}
                        className="w-full py-2.5 px-3 bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Isi Saldo BizPay (Top-Up)</span>
                      </button>
                    </div>

                    {/* Admin Only: Ganti Siswa & Ganti Peran */}
                    {authUser?.role === 'admin' && (
                      <>
                        <div className="py-3 border-b border-slate-100">
                          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                            Ganti Akun Siswa
                          </label>
                          <select
                            value={currentStudent.id}
                            onChange={(e) => {
                              const s = students.find((st) => st.id === e.target.value);
                              if (s) setCurrentStudent(s);
                            }}
                            className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold py-2 px-3 rounded-xl cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                          >
                            {students.map((st) => (
                              <option key={st.id} value={st.id}>
                                {st.name} ({st.className})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="py-3 border-b border-slate-100">
                          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                            Ganti Peran Pengguna
                          </label>
                          <div className="grid grid-cols-5 gap-1 bg-slate-100 p-1 rounded-xl">
                            {(['siswa', 'guru', 'kasir', 'kurir', 'admin'] as UserRole[]).map((role) => (
                              <button
                                key={role}
                                onClick={() => {
                                  setCurrentRole(role);
                                  setIsProfileMenuOpen(false);
                                }}
                                className={`py-1.5 text-[11px] font-bold rounded-lg capitalize transition-all cursor-pointer ${
                                  currentRole === role
                                    ? 'bg-white text-blue-700 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {role}
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}

                    {/* Mode HP Simulator Link & Logout */}
                    <div className="pt-3 space-y-2">
                      <button
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          setViewMode('mobile_preview');
                        }}
                        className="w-full flex items-center justify-between py-2 px-3 text-xs font-bold text-slate-700 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-xl transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <Smartphone className="w-4 h-4 text-blue-700" />
                          <span>Simulasi Tampilan HP</span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </button>

                      <button
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          void logout();
                        }}
                        className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-all cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Keluar Akun</span>
                      </button>
                    </div>

                  </div>
                </>
              )}
            </div>

          </div>

        </header>

        {/* ========================================================
            SUB NAVIGATION TABS (Preserves All App Features)
            ======================================================== */}
        <div className="flex items-center justify-between pt-4 pb-2 text-xs">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab('katalog')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'katalog'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Menu & Makanan</span>
            </button>

            <button
              onClick={() => setActiveTab('pesanan')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 relative ${
                activeTab === 'pesanan'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Receipt className="w-4 h-4" />
              <span>Pesanan Saya</span>
              {unpaidCount > 0 && (
                <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                  {unpaidCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('bizpay')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'bizpay'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Wallet className="w-4 h-4 text-emerald-500" />
              <span>Dompet Siswa</span>
              <span className="text-[11px] font-extrabold text-blue-900 bg-white/40 px-1.5 rounded ml-1">
                {formatRp(currentStudent.balance)}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('info')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'info'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Building className="w-4 h-4" />
              <span>Info Kantin</span>
            </button>
          </div>

          {/* Pending Top-Up Reminder Alert Ribbon */}
          {(() => {
            const pendingReq = topUpRequests.find(
              (r) => r.studentId === currentStudent.id && r.status === 'menunggu_konfirmasi'
            );
            if (pendingReq) {
              return (
                <button
                  onClick={() => {
                    setSelectedTopUpRequest(pendingReq);
                    setIsTopUpModalOpen(true);
                  }}
                  className="hidden sm:flex items-center gap-2 px-3 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl font-bold text-xs animate-pulse transition-all"
                  title="Ada isi saldo yang sedang menunggu konfirmasi kasir"
                >
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  <span>Top-Up Menunggu: {formatRp(pendingReq.amount)} ({pendingReq.method === 'kasir' ? 'Setor Kasir' : 'QRIS'})</span>
                  <span className="underline text-blue-700 ml-1">Lihat Tiket</span>
                </button>
              );
            }
            return null;
          })()}
        </div>

        {/* ========================================================
            TAB 1: FOOD DELIVERY WEB APP LAYOUT (KATALOG & MY ORDER)
            ======================================================== */}
        {activeTab === 'katalog' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4 items-start">
            
            {/* LEFT MAIN REGION (MENU CATEGORY + NEAR YOU + MOST POPULAR) */}
            <div className="lg:col-span-8 xl:col-span-8 space-y-7">
              
              {/* 1. MENU CATEGORY SECTION (Matches mockup squircles row) */}
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                    Menu Category
                  </h2>
                  {selectedCategory !== 'all' && (
                    <button
                      onClick={() => setSelectedCategory('all')}
                      className="text-xs font-bold text-blue-700 hover:underline"
                    >
                      Reset Kategori
                    </button>
                  )}
                </div>

                {/* Squircles Category Row with exact Pasta active pill style */}
                <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto no-scrollbar pb-2 pt-1">
                  {menuCategories.map((cat) => {
                    const isActive = selectedCategory === cat.key;
                    return (
                      <button
                        key={cat.key}
                        onClick={() => setSelectedCategory(cat.key)}
                        className={`flex flex-col items-center justify-center min-w-[92px] sm:min-w-[102px] h-[98px] sm:h-[108px] rounded-[22px] transition-all cursor-pointer group focus:outline-none ${
                          isActive
                            ? 'bg-blue-700 text-white shadow-lg shadow-blue-700/25 scale-102 ring-2 ring-blue-700/30'
                            : 'bg-white text-slate-700 border border-slate-100 shadow-[0_6px_20px_rgba(0,0,0,0.04)] hover:shadow-md hover:border-slate-200'
                        }`}
                      >
                        {/* Icon Container: In image, active has white pill container */}
                        <div
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-1.5 transition-transform group-hover:scale-105 ${
                            isActive
                              ? 'bg-white text-blue-700 shadow-xs'
                              : 'bg-slate-50 text-slate-700 border border-slate-100'
                          }`}
                        >
                          {cat.icon}
                        </div>
                        <span className={`text-xs font-bold tracking-tight ${isActive ? 'text-white' : 'text-slate-800'}`}>
                          {cat.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. "KATALOG PRODUK" SECTION */}
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                      Daftar Barang Business Center
                    </h3>
                    <span className="text-xs text-slate-400 font-medium hidden sm:inline">
                      • {filteredProducts.length} Produk Tersedia
                    </span>
                  </div>
                  <button
                    onClick={() => setShowAllCatalog((prev) => !prev)}
                    className="text-xs font-bold text-blue-700 hover:text-blue-800 transition-colors cursor-pointer"
                  >
                    {showAllCatalog ? 'Tampilkan Ringkas' : `Lihat Semua (${filteredProducts.length})`}
                  </button>
                </div>

                {nearYouProducts.length === 0 ? (
                  <div className="bg-slate-50 rounded-2xl p-8 text-center text-slate-400 text-xs">
                    Tidak ada menu yang sesuai pencarian.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
                    {nearYouProducts.map((prod) => {
                      const isFav = !!favorites[prod.id];
                      const inCart = cart.find((c) => c.product.id === prod.id);
                      const isOut = prod.stock <= 0;
                      const isLow = prod.stock > 0 && prod.stock <= prod.minStock;

                      return (
                        <div
                          key={prod.id}
                          className="bg-white rounded-[22px] p-2.5 sm:p-3 border border-slate-100 shadow-[0_8px_24px_rgba(0,0,0,0.04)] hover:shadow-lg transition-all group flex flex-col justify-between"
                        >
                          {/* Image Box with Heart Button */}
                          <div className="relative aspect-[4/3] rounded-[16px] overflow-hidden bg-slate-100 mb-2.5">
                            <img
                              src={prod.imageUrl}
                              alt={prod.name}
                              className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${isOut ? 'opacity-50 grayscale' : ''}`}
                              onError={(e) => {
                                e.currentTarget.src = '/assets/images/canteen_crispy_chicken_1791098537276.jpg';
                              }}
                            />

                            {isOut && (
                              <div className="absolute inset-0 bg-slate-900/45 flex items-center justify-center">
                                <span className="bg-rose-600 text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
                                  HABIS
                                </span>
                              </div>
                            )}

                            {/* Favorite Heart Button */}
                            <button
                              onClick={(e) => toggleFavorite(prod.id, e)}
                              className={`w-7 h-7 rounded-full absolute top-2 right-2 flex items-center justify-center transition-all ${
                                isFav
                                  ? 'bg-[#00c2b2] text-white shadow-xs'
                                  : 'bg-white/80 hover:bg-white text-slate-400 hover:text-rose-500 shadow-2xs'
                              }`}
                            >
                              <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-white stroke-white' : ''}`} />
                            </button>

                            {/* Stock badge always visible to buyer */}
                            {!isOut && (
                              <span
                                className={`absolute top-2 left-2 text-[9px] font-extrabold px-2 py-0.5 rounded-md shadow-xs ${
                                  isLow
                                    ? 'bg-amber-500 text-white'
                                    : 'bg-white/90 text-slate-800 border border-slate-200/70'
                                }`}
                              >
                                Stok: {prod.stock} {prod.unit}
                              </span>
                            )}
                          </div>

                          {/* Info Rows */}
                          <div>
                            <div className="flex items-center justify-between gap-1 mb-0.5">
                              <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                                {prod.name}
                              </h4>
                              <div className="flex items-center gap-1 text-[11px] font-bold text-slate-700 shrink-0">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                <span>4.7</span>
                              </div>
                            </div>

                            <p className="text-[10px] sm:text-[11px] mb-2 flex items-center gap-1.5">
                              <span
                                className={`font-bold ${
                                  isOut
                                    ? 'text-rose-600'
                                    : isLow
                                    ? 'text-amber-600'
                                    : 'text-emerald-700'
                                }`}
                              >
                                {isOut ? 'Stok Habis' : `Tersedia ${prod.stock} ${prod.unit}`}
                              </span>
                              <span className="text-slate-300">•</span>
                              <span className="text-slate-400 truncate">SMKN 46</span>
                            </p>
                          </div>

                          {/* Price & Add to Cart Action */}
                          <div className="flex items-center justify-between pt-1 border-t border-slate-100/80">
                            <span className="text-xs sm:text-sm font-black text-slate-900 tabular-nums">
                              {formatRp(prod.sellingPrice)}
                            </span>

                            {inCart ? (
                              <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5">
                                <button
                                  onClick={() => updateCartQuantity(prod.id, inCart.quantity - 1)}
                                  className="w-5 h-5 rounded bg-white text-slate-700 flex items-center justify-center font-bold text-xs hover:bg-slate-200"
                                >
                                  <Minus className="w-2.5 h-2.5" />
                                </button>
                                <span className="w-4 text-center text-xs font-bold text-slate-900 tabular-nums">
                                  {inCart.quantity}
                                </span>
                                <button
                                  onClick={() => addToCart(prod, 1)}
                                  disabled={inCart.quantity >= prod.stock}
                                  className="w-5 h-5 rounded bg-blue-700 text-white flex items-center justify-center font-bold text-xs hover:bg-blue-800 disabled:opacity-30"
                                >
                                  <Plus className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => addToCart(prod, 1)}
                                disabled={isOut}
                                className="w-7 h-7 rounded-full bg-blue-700 hover:bg-blue-800 text-white flex items-center justify-center shadow-xs active:scale-95 transition-all disabled:opacity-30"
                                title={isOut ? 'Stok Habis' : 'Tambah ke Pesanan'}
                              >
                                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                              </button>
                            )}
                          </div>

                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 3. "MOST POPULAR" SECTION (4 Cards Grid in Mockup) */}
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                      Most Popular
                    </h3>
                    <span className="text-xs text-amber-500 font-bold flex items-center gap-1 hidden sm:inline">
                      <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      Paling Laris di Sekolah
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedCategory('all');
                      setSearchQuery('');
                    }}
                    className="text-xs font-bold text-slate-400 hover:text-blue-700 transition-colors"
                  >
                    See All
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
                  {mostPopularProducts.map((prod) => {
                    const isFav = !!favorites[prod.id];
                    const inCart = cart.find((c) => c.product.id === prod.id);
                    const isOut = prod.stock <= 0;
                    const isLow = prod.stock > 0 && prod.stock <= prod.minStock;

                    return (
                      <div
                        key={prod.id}
                        className="bg-white rounded-[22px] p-2.5 sm:p-3 border border-slate-100 shadow-[0_8px_24px_rgba(0,0,0,0.04)] hover:shadow-lg transition-all group flex flex-col justify-between"
                      >
                        {/* Image Box */}
                        <div className="relative aspect-[4/3] rounded-[16px] overflow-hidden bg-slate-100 mb-2.5">
                          <img
                            src={prod.imageUrl}
                            alt={prod.name}
                            className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${isOut ? 'opacity-50 grayscale' : ''}`}
                            onError={(e) => {
                              e.currentTarget.src = '/assets/images/canteen_crispy_chicken_1791098537276.jpg';
                            }}
                          />

                          {isOut && (
                            <div className="absolute inset-0 bg-slate-900/45 flex items-center justify-center">
                              <span className="bg-rose-600 text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
                                HABIS
                              </span>
                            </div>
                          )}

                          {!isOut && (
                            <span
                              className={`absolute top-2 left-2 text-[9px] font-extrabold px-2 py-0.5 rounded-md shadow-xs ${
                                isLow
                                  ? 'bg-amber-500 text-white'
                                  : 'bg-white/90 text-slate-800 border border-slate-200/70'
                              }`}
                            >
                              Stok: {prod.stock} {prod.unit}
                            </span>
                          )}
                          
                          <button
                            onClick={(e) => toggleFavorite(prod.id, e)}
                            className={`w-7 h-7 rounded-full absolute top-2 right-2 flex items-center justify-center transition-all ${
                              isFav
                                ? 'bg-[#00c2b2] text-white shadow-xs'
                                : 'bg-white/80 hover:bg-white text-slate-400 hover:text-rose-500 shadow-2xs'
                            }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-white stroke-white' : ''}`} />
                          </button>
                        </div>

                        {/* Title & Star Rating */}
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-0.5">
                            <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                              {prod.name}
                            </h4>
                            <div className="flex items-center gap-1 text-[11px] font-bold text-slate-700 shrink-0">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              <span>4.8</span>
                            </div>
                          </div>

                          <p className="text-[10px] sm:text-[11px] mb-2 flex items-center gap-1.5">
                            <span
                              className={`font-bold ${
                                isOut
                                  ? 'text-rose-600'
                                  : isLow
                                  ? 'text-amber-600'
                                  : 'text-emerald-700'
                              }`}
                            >
                              {isOut ? 'Stok Habis' : `Stok ${prod.stock}`}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="text-slate-400">Terjual {prod.soldCount}x</span>
                          </p>
                        </div>

                        {/* Price & Add Action */}
                        <div className="flex items-center justify-between pt-1 border-t border-slate-100/80">
                          <span className="text-xs sm:text-sm font-black text-slate-900 tabular-nums">
                            {formatRp(prod.sellingPrice)}
                          </span>

                          {inCart ? (
                            <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5">
                              <button
                                onClick={() => updateCartQuantity(prod.id, inCart.quantity - 1)}
                                className="w-5 h-5 rounded bg-white text-slate-700 flex items-center justify-center font-bold text-xs hover:bg-slate-200"
                              >
                                <Minus className="w-2.5 h-2.5" />
                              </button>
                              <span className="w-4 text-center text-xs font-bold text-slate-900 tabular-nums">
                                {inCart.quantity}
                              </span>
                              <button
                                onClick={() => addToCart(prod, 1)}
                                disabled={inCart.quantity >= prod.stock}
                                className="w-5 h-5 rounded bg-blue-700 text-white flex items-center justify-center font-bold text-xs hover:bg-blue-800 disabled:opacity-30"
                              >
                                <Plus className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => addToCart(prod, 1)}
                              disabled={isOut}
                              className="w-7 h-7 rounded-full bg-blue-700 hover:bg-blue-800 text-white flex items-center justify-center shadow-xs active:scale-95 transition-all disabled:opacity-30"
                            >
                              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                            </button>
                          )}
                        </div>

                      </div>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* ========================================================
                RIGHT REGION: "MY ORDER" SIDEBAR (Exact Match to Mockup)
                ======================================================== */}
            <div className="lg:col-span-4 xl:col-span-4 sticky top-6">
              <div className="bg-[#fbfcff] rounded-[30px] p-5 sm:p-6 border border-slate-100/90 shadow-[0_10px_35px_rgba(0,0,0,0.04)] relative overflow-hidden flex flex-col justify-between min-h-[640px]">
                
                {/* Header: "My Order" with top illustration motif */}
                <div>
                  <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                    <div>
                      <h3 className="text-lg font-black text-slate-900 tracking-tight">
                        My Order
                      </h3>
                      <span className="text-[11px] text-slate-400 font-medium">
                        {cartTotalItems} item dipilih
                      </span>
                    </div>

                    {/* Cute hand illustration motif in top corner */}
                    <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-full border border-slate-100 shadow-2xs">
                      <span className="text-xs">🥢</span>
                      <span className="text-[11px] font-bold text-slate-700">Kantin Fresh</span>
                    </div>
                  </div>

                  {/* Cart Items List matching the mockup layout */}
                  {cart.length === 0 ? (
                    <div className="py-14 text-center text-slate-400 space-y-2">
                      <div className="w-14 h-14 rounded-2xl bg-slate-100/80 mx-auto flex items-center justify-center text-slate-300">
                        <ShoppingBag className="w-7 h-7" />
                      </div>
                      <p className="text-xs font-bold text-slate-600">Pesanan masih kosong</p>
                      <p className="text-[11px] text-slate-400 max-w-[200px] mx-auto">
                        Pilih menu lezat di sebelah kiri untuk memasukkannya ke keranjang.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3.5 max-h-[290px] overflow-y-auto pr-1 no-scrollbar">
                      {cart.map((item) => (
                        <div
                          key={item.product.id}
                          className="flex items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-slate-100 shadow-2xs"
                        >
                          {/* Item Thumbnail */}
                          <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                            <img
                              src={item.product.imageUrl}
                              alt={item.product.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.src = '/assets/images/canteen_crispy_chicken_1791098537276.jpg';
                              }}
                            />
                          </div>

                          {/* Title & Unit Price */}
                          <div className="min-w-0 flex-1">
                            <h4 className="text-xs font-bold text-slate-900 truncate leading-tight">
                              {item.product.name}
                            </h4>
                            <span className="text-[11px] text-slate-400 block mt-0.5">
                              {formatRp(item.product.sellingPrice)}
                            </span>
                          </div>

                          {/* Stepper: - 2 + (Mockup Style) */}
                          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 rounded-xl px-1.5 py-1 shrink-0">
                            <button
                              onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                              className="text-slate-500 hover:text-slate-800 font-bold text-xs px-1"
                            >
                              -
                            </button>
                            <span className="text-xs font-extrabold text-slate-800 tabular-nums px-1">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => addToCart(item.product, 1)}
                              disabled={item.quantity >= item.product.stock}
                              className="text-slate-500 hover:text-slate-800 font-bold text-xs px-1 disabled:opacity-30"
                            >
                              +
                            </button>
                          </div>

                          {/* Subtotal */}
                          <div className="text-right shrink-0">
                            <span className="text-xs font-bold text-slate-900 tabular-nums">
                              {formatRp(item.product.sellingPrice * item.quantity)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bottom Section: Delivery & Payment Options + Total Amount + Checkout Button */}
                <div className="pt-4 border-t border-slate-100 mt-4 space-y-3.5">
                  
                  {/* Fulfillment & Payment Mini Switcher */}
                  <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Metode Antar:</span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setFulfillmentType('ambil');
                            setCartBalanceError(null);
                          }}
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                            fulfillmentType === 'ambil'
                              ? 'bg-blue-700 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          Ambil Kasir
                        </button>
                        <button
                          onClick={() => {
                            setFulfillmentType('antar');
                            if (paymentMethod === 'cash') {
                              setPaymentMethod('qris');
                            }
                            setCartBalanceError(null);
                          }}
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                            fulfillmentType === 'antar'
                              ? 'bg-blue-700 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          Antar Kelas
                        </button>
                      </div>
                    </div>

                    {fulfillmentType === 'antar' && (
                      <input
                        type="text"
                        value={deliveryLocation}
                        onChange={(e) => setDeliveryLocation(e.target.value)}
                        placeholder="Contoh: Kelas XII RPL 1"
                        className="w-full text-xs px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    )}

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                      <span className="text-slate-500 font-medium">Bayar Dengan:</span>
                      <div className="flex items-center gap-1">
                        {(['saldo', 'qris', 'cash'] as PaymentMethod[]).map((m) => {
                          const isDisabledCash = m === 'cash' && fulfillmentType === 'antar';
                          return (
                            <button
                              key={m}
                              disabled={isDisabledCash}
                              title={isDisabledCash ? 'Bayar di kasir tidak tersedia untuk Antar Kelas' : undefined}
                              onClick={() => {
                                if (isDisabledCash) return;
                                setPaymentMethod(m);
                                setCartBalanceError(null);
                              }}
                              className={`px-2 py-0.5 rounded-lg text-[11px] font-bold uppercase transition-all ${
                                isDisabledCash
                                  ? 'bg-slate-100 text-slate-300 cursor-not-allowed line-through'
                                  : paymentMethod === m
                                  ? 'bg-blue-700 text-white cursor-pointer'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer'
                              }`}
                            >
                              {m === 'saldo' ? 'BizPay' : m}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {fulfillmentType === 'antar' && (
                      <div className="flex items-center gap-1.5 text-[10px] text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg px-2 py-1 font-medium">
                        <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                        <span>Antar ke kelas dilarang bayar di kasir (gunakan BizPay/QRIS).</span>
                      </div>
                    )}

                    {cartBalanceError && (
                      <div className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5 font-medium">
                        {cartBalanceError}
                      </div>
                    )}

                    {/* BizPay balance warning if insufficient */}
                    {paymentMethod === 'saldo' && (
                      <div className="flex items-center justify-between text-[11px] pt-1">
                        <span className="text-slate-400">Saldo: {formatRp(currentStudent.balance)}</span>
                        {currentStudent.balance < cartTotalAmount + (fulfillmentType === 'antar' ? DELIVERY_FEE : 0) ? (
                          <button
                            onClick={() => {
                              setSelectedTopUpRequest(null);
                              setIsTopUpModalOpen(true);
                            }}
                            className="text-rose-600 font-bold underline"
                          >
                            Saldo Kurang · + Isi Saldo
                          </button>
                        ) : (
                          <span className="text-emerald-600 font-bold">✓ Cukup</span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Subtotal + Ongkir + Total Amount */}
                  <div className="space-y-1 px-1">
                    {fulfillmentType === 'antar' && (
                      <>
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span>Subtotal Barang</span>
                          <span className="font-semibold tabular-nums">{formatRp(cartTotalAmount)}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span>Ongkir Kurir</span>
                          <span className="font-semibold text-blue-700 tabular-nums">+{formatRp(DELIVERY_FEE)}</span>
                        </div>
                      </>
                    )}
                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-sm font-semibold text-slate-500">
                        Total Amount
                      </span>
                      <span className="text-xl sm:text-2xl font-black text-slate-900 tabular-nums">
                        {formatRp(cartTotalAmount + (fulfillmentType === 'antar' ? DELIVERY_FEE : 0))}
                      </span>
                    </div>
                  </div>

                  {/* Large Checkout Button (Exact Mockup Match: Royal Blue with Right Arrow) */}
                  <button
                    onClick={handleCheckoutDirect}
                    disabled={cart.length === 0 || isProcessingOrder}
                    className="w-full py-3.5 px-6 bg-blue-700 hover:bg-blue-800 active:scale-98 text-white font-bold text-sm rounded-2xl flex items-center justify-between shadow-lg shadow-blue-700/25 transition-all disabled:opacity-40 disabled:cursor-not-allowed group cursor-pointer"
                  >
                    <span>
                      {isProcessingOrder
                        ? 'Memproses...'
                        : paymentMethod === 'qris'
                        ? 'Checkout via QRIS'
                        : paymentMethod === 'cash'
                        ? 'Checkout (Bayar Kasir)'
                        : 'Checkout'}
                    </span>
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>

                  {/* Bottom Playful Illustration: Stir Fry Pan with herbs & vegetables (SVG) */}
                  <div className="pt-2 flex justify-end items-center opacity-85 select-none pointer-events-none">
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <span className="text-[10px] font-bold text-slate-400 block leading-tight">
                          Masakan Segar & Hangat
                        </span>
                        <span className="text-[9px] text-slate-300 block">
                          BizPoint School Kitchen
                        </span>
                      </div>
                      <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-2xl shadow-2xs">
                        🍳
                      </div>
                    </div>
                  </div>

                </div>

              </div>
            </div>

          </div>
        )}

        {/* ========================================================
            TAB 2: PESANAN SAYA (TRANSAKSI SISWA)
            ======================================================== */}
        {activeTab === 'pesanan' && (
          <div className="py-6">
            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <h1 className="text-lg font-bold text-slate-900">
                    Daftar Pesanan Siswa
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Transaksi atas nama {currentStudent.name} ({currentStudent.className})
                  </p>
                </div>

                {/* Status Filters */}
                <div className="flex items-center gap-1.5">
                  {[
                    { key: 'all', label: 'Semua' },
                    { key: 'belum_bayar', label: 'Belum Bayar' },
                    { key: 'diproses', label: 'Diproses' },
                    { key: 'selesai', label: 'Selesai' },
                  ].map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setOrderStatusFilter(f.key as any)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        orderStatusFilter === f.key
                          ? 'bg-blue-700 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredStudentOrders.length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  <p className="text-xs font-medium text-slate-600">Belum ada riwayat pesanan</p>
                  <button
                    onClick={() => setActiveTab('katalog')}
                    className="mt-3 px-4 py-2 bg-blue-700 text-white text-xs font-semibold rounded-xl hover:bg-blue-800 transition-colors"
                  >
                    Belanja Sekarang
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredStudentOrders.map((ord) => {
                    const isPaid = ord.paymentStatus === 'lunas';
                    const steps =
                      ord.fulfillmentType === 'antar'
                        ? [
                            { key: 'pending', label: 'Menunggu Konfirmasi Admin' },
                            { key: 'diproses', label: 'Diproses Admin' },
                            { key: 'diantar', label: 'Pesanan Sedang Diantar' },
                            { key: 'selesai', label: 'Pesanan Sampai' },
                          ]
                        : [
                            { key: 'pending', label: 'Menunggu Konfirmasi Admin' },
                            { key: 'diproses', label: 'Disiapkan Admin' },
                            { key: 'siap_diambil', label: 'Siap Diambil' },
                            { key: 'selesai', label: 'Selesai' },
                          ];
                    const activeIdx =
                      ord.orderStatus === 'selesai'
                        ? 3
                        : ord.orderStatus === 'diantar' || ord.orderStatus === 'siap_diambil'
                        ? 2
                        : ord.orderStatus === 'diproses'
                        ? 1
                        : 0;
                    const existingFeedback = feedbacks.find((f) => f.orderId === ord.id);
                    const draft = orderFeedbackInputs[ord.id] || { category: 'saran' as const, message: '' };

                    return (
                      <div key={ord.id} className="py-5 space-y-3">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span className="font-mono text-xs font-bold text-blue-900">
                                {ord.invoiceNumber}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                {new Date(ord.createdAt).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  isPaid
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : ord.paymentStatus === 'menunggu_konfirmasi'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {isPaid
                                  ? 'Lunas'
                                  : ord.paymentStatus === 'menunggu_konfirmasi'
                                  ? 'Menunggu Konfirmasi Admin'
                                  : 'Belum Lunas'}
                              </span>
                              <span className="text-[10px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                                {ord.fulfillmentType === 'ambil' ? 'Ambil di Counter' : `Antar: ${ord.deliveryLocation}`}
                              </span>
                            </div>

                            <div className="text-xs text-slate-600 space-y-0.5">
                              {ord.items.map((it, idx) => (
                                <span key={idx} className="mr-3">
                                  {it.quantity}x {it.productName}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <span className="text-[10px] text-slate-400 block uppercase">
                                Total ({ord.paymentMethod === 'saldo' ? 'BIZPAY' : ord.paymentMethod.toUpperCase()})
                              </span>
                              <span className="text-sm font-bold text-slate-900 tabular-nums">
                                {formatRp(ord.totalAmount)}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              {!isPaid && ord.paymentMethod === 'qris' && (
                                <button
                                  onClick={() => onOpenQris(ord)}
                                  className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer"
                                >
                                  <QrCode className="w-3.5 h-3.5" />
                                  <span>QRIS</span>
                                </button>
                              )}
                              {ord.orderStatus === 'diantar' && (
                                <button
                                  type="button"
                                  onClick={() => updateOrderStatus(ord.id, 'selesai')}
                                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs cursor-pointer"
                                >
                                  Pesanan Sampai
                                </button>
                              )}
                              <button
                                onClick={() => onOpenReceipt(ord)}
                                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
                              >
                                Struk
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* 4-Step Session Tracker */}
                        {ord.orderStatus !== 'dibatalkan' && (
                          <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/70">
                            <div className="grid grid-cols-4 gap-2">
                              {steps.map((step, idx) => {
                                const done = idx <= activeIdx;
                                const isCurrent = idx === activeIdx;
                                return (
                                  <div key={step.key}>
                                    <div
                                      className={`h-1.5 rounded-full mb-1.5 ${
                                        done
                                          ? ord.orderStatus === 'selesai'
                                            ? 'bg-emerald-500'
                                            : 'bg-blue-600'
                                          : 'bg-slate-200'
                                      }`}
                                    />
                                    <span
                                      className={`text-[11px] block ${
                                        isCurrent
                                          ? 'font-bold text-slate-900'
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
                          </div>
                        )}

                        {/* Kritik & Saran Form when order arrived */}
                        {ord.orderStatus === 'selesai' && (
                          <div className="pt-1">
                            {existingFeedback ? (
                              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900">
                                <span className="font-bold capitalize">
                                  {existingFeedback.category} Anda:
                                </span>{' '}
                                {existingFeedback.message}
                              </div>
                            ) : (
                              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                    <MessageSquare className="w-3.5 h-3.5 text-blue-700" />
                                    <span>Kolom Kritik &amp; Saran Pesanan Ini</span>
                                  </span>
                                  <div className="flex items-center gap-1">
                                    {(['kritik', 'saran'] as const).map((cat) => (
                                      <button
                                        key={cat}
                                        type="button"
                                        onClick={() =>
                                          setOrderFeedbackInputs((prev) => ({
                                            ...prev,
                                            [ord.id]: { ...draft, category: cat },
                                          }))
                                        }
                                        className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold capitalize cursor-pointer ${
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
                                <div className="flex flex-col sm:flex-row gap-2">
                                  <input
                                    type="text"
                                    value={draft.message}
                                    onChange={(e) =>
                                      setOrderFeedbackInputs((prev) => ({
                                        ...prev,
                                        [ord.id]: { ...draft, message: e.target.value },
                                      }))
                                    }
                                    placeholder="Tulis kritik atau saran setelah pesanan sampai..."
                                    className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                                  />
                                  <button
                                    type="button"
                                    disabled={!draft.message.trim()}
                                    onClick={() =>
                                      addFeedback({
                                        orderId: ord.id,
                                        invoiceNumber: ord.invoiceNumber,
                                        category: draft.category,
                                        message: draft.message,
                                      })
                                    }
                                    className="px-4 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-40 text-white text-xs font-bold rounded-xl cursor-pointer shrink-0"
                                  >
                                    Kirim {draft.category === 'kritik' ? 'Kritik' : 'Saran'}
                                  </button>
                                </div>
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

        {/* ========================================================
            TAB 3: DOMPET BIZPAY SISWA (TOP-UP & DIGITAL CARD)
            ======================================================== */}
        {activeTab === 'bizpay' && (
          <div className="py-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
              
              {/* Student Digital Card */}
              <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Kartu Pelajar & Saldo</h2>
                    <p className="text-xs text-slate-400">BizPoint Digital Wallet</p>
                  </div>
                  <CreditCard className="w-5 h-5 text-blue-700" />
                </div>

                <div className="flex items-center justify-between bg-blue-50/70 p-5 rounded-2xl border border-blue-100">
                  <div>
                    <span className="text-xs text-blue-600 block">Saldo Anda Saat Ini</span>
                    <div className="text-2xl font-black text-blue-950 tabular-nums mt-0.5">
                      {formatRp(currentStudent.balance)}
                    </div>
                    <div className="mt-2 text-xs text-slate-600 space-y-0.5">
                      <div><strong>Nama:</strong> {currentStudent.name}</div>
                      <div><strong>Kelas:</strong> {currentStudent.className}</div>
                      <div><strong>NIS:</strong> {currentStudent.nis}</div>
                    </div>
                  </div>

                  {studentCardQr && (
                    <div className="text-center bg-white p-2 rounded-xl border border-blue-200 shadow-xs">
                      <img src={studentCardQr} alt="QR NIS" className="w-24 h-24 object-contain" />
                      <span className="text-[9px] text-slate-400 block mt-1 font-mono">
                        {currentStudent.nis}
                      </span>
                    </div>
                  )}
                </div>

                {/* Tombol Aksi Isi Saldo & Permintaan Tertunda */}
                <div className="space-y-3">
                  <button
                    onClick={() => {
                      setSelectedTopUpRequest(null);
                      setIsTopUpModalOpen(true);
                    }}
                    className="w-full py-3 px-4 bg-blue-700 hover:bg-blue-800 active:scale-98 text-white font-bold text-xs rounded-2xl shadow-xs transition-all flex items-center justify-center gap-2"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                    <span>Isi Saldo (Pilih Setor di Kasir / Bayar QR)</span>
                  </button>

                  {/* Notifikasi Permintaan Isi Saldo Sedang Menunggu Verifikasi */}
                  {topUpRequests
                    .filter(
                      (r) =>
                        r.studentId === currentStudent.id &&
                        r.status === 'menunggu_konfirmasi'
                    )
                    .map((pendingReq) => (
                      <div
                        key={pendingReq.id}
                        className="p-3.5 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-slate-800 space-y-2 shadow-2xs"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 font-bold text-amber-900">
                            <Clock className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                            <span>Permintaan Isi Saldo Menunggu Kasir</span>
                          </div>
                          <span className="font-mono text-[10px] font-bold bg-white px-2 py-0.5 rounded border border-amber-200 text-amber-900">
                            {pendingReq.referenceCode}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-600">
                          <span>
                            Nominal: <strong className="text-blue-900 font-black">{formatRp(pendingReq.amount)}</strong> via{' '}
                            <strong className="capitalize">{pendingReq.method === 'kasir' ? 'Setor Kasir' : 'QRIS'}</strong>
                          </span>
                          <span className="text-[10px] text-amber-700 font-semibold">
                            Belum masuk saldo
                          </span>
                        </div>
                        <div className="pt-1 border-t border-amber-200/60 flex items-center justify-between">
                          <span className="text-[10px] text-slate-500">
                            Kasir akan memvalidasi bukti pembayaran
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTopUpRequest(pendingReq);
                              setIsTopUpModalOpen(true);
                            }}
                            className="px-2.5 py-1 bg-white hover:bg-amber-100 text-amber-900 font-bold text-[10px] rounded-lg border border-amber-300 transition-colors shadow-2xs flex items-center gap-1"
                          >
                            <QrCode className="w-3 h-3" />
                            <span>Lihat Tiket / QR</span>
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Riwayat Transaksi & Top-Up Siswa */}
              <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs">
                
                {/* Tabs Switcher for Wallet Activity */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setWalletTab('belanja')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        walletTab === 'belanja'
                          ? 'bg-blue-700 text-white shadow-2xs'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Riwayat Belanja ({studentOrders.length})
                    </button>
                    <button
                      onClick={() => setWalletTab('topup')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                        walletTab === 'topup'
                          ? 'bg-blue-700 text-white shadow-2xs'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <span>Riwayat Isi Saldo</span>
                      <span className="bg-white/20 text-[10px] px-1.5 rounded font-mono">
                        {topUpRequests.filter((r) => r.studentId === currentStudent.id).length}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Tab Content: Riwayat Belanja */}
                {walletTab === 'belanja' && (
                  <>
                    {studentOrders.length === 0 ? (
                      <p className="text-xs text-slate-400 py-8 text-center">Belum ada transaksi belanja.</p>
                    ) : (
                      <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto pr-1">
                        {studentOrders.map((ord) => (
                          <div key={ord.id} className="py-2.5 flex items-center justify-between text-xs">
                            <div>
                              <span className="font-semibold text-slate-800 block">
                                {ord.items.length} item ({ord.invoiceNumber})
                              </span>
                              <span className="text-[11px] text-slate-400">
                                {new Date(ord.createdAt).toLocaleDateString('id-ID')} · {ord.paymentMethod.toUpperCase()}
                              </span>
                            </div>
                            <span className="font-bold text-slate-900 tabular-nums">
                              {formatRp(ord.totalAmount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}

                {/* Tab Content: Riwayat Isi Saldo */}
                {walletTab === 'topup' && (
                  <>
                    {topUpRequests.filter((r) => r.studentId === currentStudent.id).length === 0 ? (
                      <div className="text-center py-8 text-slate-400 space-y-2">
                        <p className="text-xs">Belum ada riwayat pengisian saldo.</p>
                        <button
                          onClick={() => setIsTopUpModalOpen(true)}
                          className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl text-xs font-bold"
                        >
                          Isi Saldo Sekarang
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto pr-1">
                        {topUpRequests
                          .filter((r) => r.studentId === currentStudent.id)
                          .map((req) => (
                            <div key={req.id} className="py-2.5 flex items-center justify-between text-xs">
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-slate-800">
                                    {req.method === 'kasir' ? 'Setor Kasir' : 'QRIS'}
                                  </span>
                                  <span className="font-mono text-[10px] text-slate-400">
                                    {req.referenceCode}
                                  </span>
                                </div>
                                <span className="text-[10px] text-slate-400 block">
                                  {new Date(req.createdAt).toLocaleDateString('id-ID', {
                                    day: 'numeric',
                                    month: 'short',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>

                              <div className="text-right">
                                <span className="font-black text-emerald-700 tabular-nums block">
                                  +{formatRp(req.amount)}
                                </span>
                                <span
                                  className={`text-[10px] font-bold px-1.5 py-0.2 rounded inline-block ${
                                    req.status === 'disetujui'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : req.status === 'menunggu_konfirmasi'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-rose-100 text-rose-800'
                                  }`}
                                >
                                  {req.status === 'disetujui'
                                    ? '✓ Saldo Masuk'
                                    : req.status === 'menunggu_konfirmasi'
                                    ? '⏳ Menunggu Kasir'
                                    : '✕ Ditolak'}
                                </span>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </>
                )}
              </div>

            </div>
          </div>
        )}

        {/* ========================================================
            TAB 4: INFO KANTIN / KOPERASI SEKOLAH
            ======================================================== */}
        {activeTab === 'info' && (
          <div className="max-w-4xl mx-auto py-8">
            <div className="bg-white rounded-3xl border border-slate-200/90 p-8 shadow-xs space-y-6">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                  Informasi & Jadwal
                </span>
                <h1 className="text-xl font-bold text-slate-900 mt-1">
                  BizPoint — Business Center SMKN 46 Jakarta
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Layanan usaha sekolah untuk melayani kebutuhan belajar dan konsumsi harian siswa.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                  <strong className="block text-slate-900 mb-1">Lokasi Counter</strong>
                  <p className="text-slate-600">Gedung Utama Lt. 1 (Sebelah Laboratorium Komputer)</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                  <strong className="block text-slate-900 mb-1">Jam Layanan</strong>
                  <p className="text-slate-600">Senin - Jumat: 07.00 - 15.30 WIB (Buka saat jam istirahat)</p>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 text-xs text-slate-600 space-y-1.5 leading-relaxed">
                <strong className="block text-slate-900">Ketentuan Antar ke Ruang Kelas:</strong>
                <p>• Setiap 1 pesanan antar ke kelas dikenakan ongkos kirim Rp 1.000 untuk kurir pengantar.</p>
                <p>• Pesanan antar ke kelas wajib dibayar menggunakan QRIS atau BizPay (tidak diperbolehkan bayar tunai di kasir).</p>
                <p>• Setelah membayar via QRIS atau BizPay, pesanan menunggu konfirmasi kasir/admin lalu masuk keranjang kurir untuk diantar ke kelas.</p>
                <p>• Pembayaran tunai di kasir hanya berlaku untuk pengambilan langsung di counter Business Center.</p>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Top Up Modal with Kasir & QRIS Options */}
      <TopUpModal
        isOpen={isTopUpModalOpen}
        onClose={() => {
          setIsTopUpModalOpen(false);
          setSelectedTopUpRequest(null);
        }}
        initialRequest={selectedTopUpRequest}
      />

    </div>
  );
};
