import React from 'react';
import { useApp } from '../context/AppContext';
import {
  Bell,
  Smartphone,
  Monitor,
  Wallet,
  LogOut,
} from 'lucide-react';

interface NavbarProps {
  onOpenLowStock: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenLowStock }) => {
  const {
    currentRole,
    currentStudent,
    getLowStockProducts,
    viewMode,
    setViewMode,
    logout,
  } = useApp();

  const lowStockCount = getLowStockProducts().length;

  const formatRp = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand Zone */}
        <div>
          <span className="text-xl font-black tracking-tight text-slate-900 font-sans">
            <span className="text-blue-700">Biz</span>Point
          </span>
          <p className="text-[11px] text-slate-500 hidden sm:block">
            Business Center SMKN 46 Jakarta
          </p>
        </div>

        {/* Action Controls & User Bar */}
        <div className="flex items-center gap-2 sm:gap-3">
          
          {/* Quick Balance pill on PC if in Siswa role */}
          {currentRole === 'siswa' && (
            <div className="hidden lg:flex items-center gap-2 bg-blue-50 border border-blue-200/80 px-3 py-1.5 rounded-xl">
              <Wallet className="w-4 h-4 text-blue-700" />
              <div className="text-xs">
                <span className="text-[10px] text-blue-600 block uppercase font-bold leading-none">
                  BizPay:
                </span>
                <span className="font-extrabold text-blue-950 tabular-nums">
                  {formatRp(currentStudent.balance)}
                </span>
              </div>
            </div>
          )}

          {/* Low Stock Notification Bell */}
          <button
            onClick={onOpenLowStock}
            className="relative p-2 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-xl transition-colors border border-transparent hover:border-blue-100"
            title="Notifikasi Stok Menipis"
          >
            <Bell className="w-5 h-5" />
            {lowStockCount > 0 && (
              <span className="absolute top-1 right-1 flex items-center justify-center min-w-4 h-4 px-1 text-[10px] font-bold text-white bg-rose-600 rounded-full animate-pulse">
                {lowStockCount}
              </span>
            )}
          </button>

          {/* Discreet Mobile View Simulator Toggle for Desktop users testing mobile mode */}
          <div className="hidden md:block">
            {viewMode === 'responsive' ? (
              <button
                onClick={() => setViewMode('mobile_preview')}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 hover:text-blue-700 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 rounded-xl transition-all"
                title="Tampilkan aplikasi dengan frame smartphone"
              >
                <Smartphone className="w-3.5 h-3.5 text-blue-700" />
                <span>Mode HP</span>
              </button>
            ) : (
              <button
                onClick={() => setViewMode('responsive')}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-xl shadow-xs transition-all"
                title="Tampilkan aplikasi di layar penuh PC"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Mode Layar PC</span>
              </button>
            )}
          </div>

          {/* Logout Button */}
          <button
            onClick={() => void logout()}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors cursor-pointer"
            title="Keluar dari Akun"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Keluar</span>
          </button>

        </div>
      </div>
    </header>
  );
};
