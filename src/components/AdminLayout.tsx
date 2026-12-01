import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  LayoutDashboard,
  Receipt,
  Package,
  Users,
  KeyRound,
  Bell,
  LogOut,
  RotateCcw,
  Menu,
  X,
  ShoppingCart,
  Truck,
} from 'lucide-react';

interface AdminLayoutProps {
  onOpenLowStock: () => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  onOpenLowStock,
  children,
}) => {
  const {
    authUser,
    adminActiveTab,
    setAdminActiveTab,
    getLowStockProducts,
    pendingTopUpCount,
    orders,
    logout,
    resetToDefaults,
  } = useApp();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const lowStockCount = getLowStockProducts().length;
  const activeDeliveryCount = orders.filter(
    (o) =>
      o.fulfillmentType === 'antar' &&
      o.orderStatus !== 'selesai' &&
      o.orderStatus !== 'dibatalkan'
  ).length;

  const navItems: {
    key: 'dashboard' | 'kasir' | 'kurir' | 'transaksi' | 'stok' | 'siswa' | 'akun';
    label: string;
    icon: React.ReactNode;
    badge?: string;
    adminOnly?: boolean;
  }[] = [
    {
      key: 'dashboard',
      label: 'Dashboard & Laba',
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
      badge: pendingTopUpCount > 0 ? `${pendingTopUpCount}` : undefined,
    },
    {
      key: 'kasir',
      label: 'Kasir & Keranjang',
      icon: <ShoppingCart className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'kurir',
      label: 'Dashboard Kurir',
      icon: <Truck className="w-4 h-4 shrink-0" />,
      badge: activeDeliveryCount > 0 ? `${activeDeliveryCount}` : undefined,
    },
    {
      key: 'transaksi',
      label: 'Laporan Transaksi',
      icon: <Receipt className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'stok',
      label: 'Stok Barang',
      icon: <Package className="w-4 h-4 shrink-0" />,
      badge: lowStockCount > 0 ? `${lowStockCount}` : undefined,
    },
    {
      key: 'siswa',
      label: 'Data Siswa',
      icon: <Users className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'akun',
      label: 'Akun Login',
      icon: <KeyRound className="w-4 h-4 shrink-0" />,
      adminOnly: true,
    },
  ];

  const visibleNavItems = navItems.filter(
    (item) => !item.adminOnly || authUser?.role === 'admin'
  );

  const activeNavLabel =
    visibleNavItems.find((i) => i.key === adminActiveTab)?.label ||
    'Dashboard & Laba';

  const handleSelectTab = (
    tab: 'dashboard' | 'kasir' | 'kurir' | 'transaksi' | 'stok' | 'siswa' | 'akun'
  ) => {
    setAdminActiveTab(tab);
    setMobileDrawerOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand Header (Text wordmark only, no blue store icon) */}
      <div className="px-6 py-5 border-b border-slate-200/80">
        <div className="text-2xl font-black tracking-tight text-slate-900 font-sans leading-none">
          <span className="text-blue-700">Biz</span>Point
        </div>
        <p className="text-xs text-slate-500 mt-1.5 font-medium leading-snug">
          Business Center SMKN 46 Jakarta
        </p>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3.5 py-5 space-y-1 overflow-y-auto">
        {visibleNavItems.map((item) => {
          const isActive = adminActiveTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleSelectTab(item.key)}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && (
                <span
                  className={`text-[11px] font-bold font-mono tabular-nums px-1.5 py-0.5 rounded-md shrink-0 ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Account & Logout */}
      <div className="p-4 border-t border-slate-200/80 space-y-3 bg-slate-50/70">
        <div className="px-1">
          <div className="text-sm font-bold text-slate-900 truncate">
            {authUser?.fullName || 'Pengelola'}
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5 truncate">
            <span>@{authUser?.username || 'admin'}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">
              {authUser?.role === 'admin'
                ? 'Admin'
                : authUser?.role === 'kurir'
                ? 'Kurir'
                : 'Kasir'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void logout()}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/90 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>Keluar Akun</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50/70 flex font-sans text-slate-900">
      {/* Desktop Sticky Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white border-r border-slate-200">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 shadow-2xl z-10 flex flex-col">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Tutup menu"
            >
              <X className="w-4 h-4" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Clean Top Header Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Left: Mobile drawer trigger + Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl cursor-pointer"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 font-medium whitespace-nowrap">
                Business Center SMKN 46 Jakarta
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="font-bold text-slate-900 truncate">
                {activeNavLabel}
              </h1>
            </div>
          </div>

          {/* Right: Low-stock bell & Reset utility */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenLowStock}
              className="relative flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-blue-700 bg-white hover:bg-blue-50 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Notifikasi Stok Menipis"
            >
              <Bell className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Stok Menipis</span>
              {lowStockCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold font-mono tabular-nums text-amber-900 bg-amber-100 rounded-md">
                  {lowStockCount}
                </span>
              )}
            </button>

            {confirmReset ? (
              <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-xl text-xs whitespace-nowrap">
                <span className="font-semibold text-rose-800">Reset lokal?</span>
                <button
                  type="button"
                  onClick={() => {
                    resetToDefaults();
                    setConfirmReset(false);
                  }}
                  className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg cursor-pointer"
                >
                  Ya
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-0.5 bg-white text-slate-600 hover:bg-slate-100 font-bold rounded-lg border border-slate-200 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 border border-transparent hover:border-slate-200 rounded-xl transition-colors cursor-pointer"
                title="Reset Data Lokal"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        {/* Main Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-[1400px] mx-auto">
            {children}
          </div>
        </main>

        {/* Minimalist Footer */}
        <footer className="border-t border-slate-200/80 py-4 px-4 sm:px-6 lg:px-8 text-xs text-slate-400 bg-white mt-auto">
          <div className="max-w-[1400px] mx-auto flex items-center justify-between">
            <span className="font-semibold text-slate-600">BizPoint</span>
            <span>Business Center SMKN 46 Jakarta</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
