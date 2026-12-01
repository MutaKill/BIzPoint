import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AdminLayout } from './components/AdminLayout';
import { GojekMobileView } from './components/GojekMobileView';
import { DesktopSiswaView } from './components/DesktopSiswaView';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminTransactionReport } from './components/AdminTransactionReport';
import { AdminStockManagement } from './components/AdminStockManagement';
import { AdminStudentManagement } from './components/AdminStudentManagement';
import { CheckoutModal } from './components/CheckoutModal';
import { QrisModal } from './components/QrisModal';
import { ReceiptModal } from './components/ReceiptModal';
import { LowStockNotificationModal } from './components/LowStockNotificationModal';
import { LoginView } from './components/LoginView';
import { AdminUserManagement } from './components/AdminUserManagement';
import { CourierDashboard } from './components/CourierDashboard';
import { KasirPosView } from './components/KasirPosView';
import { Order } from './types';
import {
  Smartphone,
  Loader2,
} from 'lucide-react';

const BizPointApp: React.FC = () => {
  const {
    authUser,
    authLoading,
    currentRole,
    setCurrentRole,
    adminActiveTab,
    setAdminActiveTab,
    viewMode,
    setViewMode,
  } = useApp();

  // Modals state
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [activeQrisOrder, setActiveQrisOrder] = useState<Order | null>(null);
  const [activeReceiptOrder, setActiveReceiptOrder] = useState<Order | null>(null);
  const [isLowStockModalOpen, setIsLowStockModalOpen] = useState(false);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 font-sans">
        <Loader2 className="w-8 h-8 text-blue-700 animate-spin" />
        <span className="text-xs font-bold text-slate-500">Memeriksa sesi login...</span>
      </div>
    );
  }

  if (!authUser) {
    return <LoginView />;
  }

  return (
    <div className={`min-h-screen ${currentRole === 'siswa' || currentRole === 'guru' ? 'bg-white' : 'bg-slate-50'} flex flex-col font-sans`}>
      {/* If Current Role is Siswa or Guru (Pembeli) */}
      {(currentRole === 'siswa' || currentRole === 'guru') && (
        <main className="flex-1 w-full">
          {/* 1. Mobile Phone Screens (< 768px): Dedicated Mobile App UI */}
          <div className="block md:hidden">
            <GojekMobileView
              onOpenCheckout={() => setIsCheckoutOpen(true)}
              onOpenReceipt={(order) => setActiveReceiptOrder(order)}
              onOpenQris={(order) => setActiveQrisOrder(order)}
              onOpenLowStock={() => setIsLowStockModalOpen(true)}
            />
          </div>

          {/* 2. PC / Desktop Screens (>= 768px): Dedicated Expansive Desktop Web Portal */}
          <div className="hidden md:block">
            {viewMode === 'mobile_preview' ? (
              <div className="py-8 px-4 flex flex-col items-center justify-center bg-slate-900/5 min-h-[calc(100vh-4rem)]">
                <div className="mb-4 flex items-center gap-3 text-xs font-semibold text-slate-700 bg-white px-4 py-2 rounded-2xl shadow-sm border border-slate-200">
                  <Smartphone className="w-4 h-4 text-blue-700" />
                  <span>Mode Simulasi Tampilan HP</span>
                  <button
                    onClick={() => setViewMode('responsive')}
                    className="ml-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 px-3 py-1 rounded-xl shadow-xs transition-all"
                  >
                    Beralih ke Tampilan Layar PC
                  </button>
                </div>
                <GojekMobileView
                  onOpenCheckout={() => setIsCheckoutOpen(true)}
                  onOpenReceipt={(order) => setActiveReceiptOrder(order)}
                  onOpenQris={(order) => setActiveQrisOrder(order)}
                  onOpenLowStock={() => setIsLowStockModalOpen(true)}
                />
              </div>
            ) : (
              <DesktopSiswaView
                onOpenReceipt={(order) => setActiveReceiptOrder(order)}
                onOpenQris={(order) => setActiveQrisOrder(order)}
              />
            )}
          </div>
        </main>
      )}

      {/* Dedicated Courier Dashboard for Kurir Role */}
      {currentRole === 'kurir' && (
        <CourierDashboard onOpenReceipt={(order) => setActiveReceiptOrder(order)} />
      )}

      {/* Admin / Kasir Workspace with Sidebar Layout */}
      {(currentRole === 'admin' || currentRole === 'kasir') && (
        <AdminLayout onOpenLowStock={() => setIsLowStockModalOpen(true)}>
          {adminActiveTab === 'dashboard' && (
            <AdminDashboard
              onNavigateTab={(tab) => setAdminActiveTab(tab)}
              onOpenLowStock={() => setIsLowStockModalOpen(true)}
              onOpenReceipt={(order) => setActiveReceiptOrder(order)}
            />
          )}

          {adminActiveTab === 'kasir' && (
            <KasirPosView onOpenReceipt={(order) => setActiveReceiptOrder(order)} />
          )}

          {adminActiveTab === 'kurir' && (
            <CourierDashboard
              embedded
              onOpenReceipt={(order) => setActiveReceiptOrder(order)}
            />
          )}

          {adminActiveTab === 'transaksi' && (
            <AdminTransactionReport
              onOpenReceipt={(order) => setActiveReceiptOrder(order)}
              onOpenQris={(order) => setActiveQrisOrder(order)}
            />
          )}

          {adminActiveTab === 'stok' && <AdminStockManagement />}

          {adminActiveTab === 'siswa' && <AdminStudentManagement />}

          {adminActiveTab === 'akun' && authUser.role === 'admin' && <AdminUserManagement />}
        </AdminLayout>
      )}

      {/* MODALS */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onOrderCompleted={(order) => {
          if (order.paymentMethod === 'qris') {
            setActiveQrisOrder(order);
          } else {
            setActiveReceiptOrder(order);
          }
        }}
      />

      <QrisModal
        order={activeQrisOrder}
        isOpen={!!activeQrisOrder}
        onClose={() => setActiveQrisOrder(null)}
      />

      <ReceiptModal
        order={activeReceiptOrder}
        isOpen={!!activeReceiptOrder}
        onClose={() => setActiveReceiptOrder(null)}
      />

      <LowStockNotificationModal
        isOpen={isLowStockModalOpen}
        onClose={() => setIsLowStockModalOpen(false)}
        onNavigateToStock={() => {
          setCurrentRole('admin');
          setAdminActiveTab('stok');
        }}
      />

    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <BizPointApp />
    </AppProvider>
  );
}
