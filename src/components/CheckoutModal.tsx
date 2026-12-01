import React, { useState } from 'react';
import { useApp, DELIVERY_FEE } from '../context/AppContext';
import {
  X,
  MapPin,
  Store,
  Banknote,
  QrCode,
  Wallet,
  Check,
  AlertTriangle,
  Send,
} from 'lucide-react';
import { FulfillmentType, PaymentMethod, Order } from '../types';
import confetti from 'canvas-confetti';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOrderCompleted: (order: Order) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  onOrderCompleted,
}) => {
  const {
    cart,
    cartTotalAmount,
    currentStudent,
    createOrder,
    updateCartQuantity,
    removeFromCart,
  } = useApp();

  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('antar');
  const [deliveryLocation, setDeliveryLocation] = useState(
    `Kelas ${currentStudent.className} (Meja Depan)`
  );
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qris');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const formatRp = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  const deliveryFee = fulfillmentType === 'antar' ? DELIVERY_FEE : 0;
  const finalTotalAmount = cartTotalAmount + deliveryFee;
  const hasEnoughBalance = currentStudent.balance >= finalTotalAmount;

  const handleSelectFulfillment = (nextType: FulfillmentType) => {
    setFulfillmentType(nextType);
    if (nextType === 'antar' && paymentMethod === 'cash') {
      setPaymentMethod('qris');
    }
    setErrorMessage(null);
  };

  const handleSubmitOrder = () => {
    if (cart.length === 0) return;
    if (fulfillmentType === 'antar' && paymentMethod === 'cash') {
      setErrorMessage('Pesanan diantar ke kelas tidak diperbolehkan bayar di kasir. Pilih QRIS atau BizPay.');
      return;
    }
    if (paymentMethod === 'saldo' && !hasEnoughBalance) {
      setErrorMessage('Saldo BizPay Anda tidak mencukupi untuk pesanan ini. Silakan pilih QRIS atau lakukan isi saldo.');
      return;
    }
    setErrorMessage(null);

    setIsSubmitting(true);
    setTimeout(() => {
      try {
        const newOrder = createOrder({
          fulfillmentType,
          deliveryLocation: fulfillmentType === 'antar' ? deliveryLocation : 'Counter BizPoint SMKN 46 Jakarta',
          deliveryNotes,
          paymentMethod,
        });

        // Fire confetti celebration
        try {
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#1D4ED8', '#3B82F6', '#10B981', '#F59E0B'],
          });
        } catch (e) {
          // ignore
        }

        setIsSubmitting(false);
        onClose();
        onOrderCompleted(newOrder);
      } catch (err) {
        setIsSubmitting(false);
        setErrorMessage(err instanceof Error ? err.message : 'Gagal membuat pesanan.');
      }
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden animate-slideUp">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Konfirmasi Pemesanan BizPoint
            </h2>
            <p className="text-xs text-slate-500">
              Periksa item belanja dan tentukan cara penerimaan
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-slate-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Scrollable */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5">
          
          {/* Item List Preview */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              Daftar Belanja
            </span>
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {cart.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100"
                >
                  <div className="flex-1 pr-2">
                    <span className="font-semibold text-slate-900 block">
                      {product.name}
                    </span>
                    <span className="text-slate-500">
                      {formatRp(product.sellingPrice)} × {quantity}
                    </span>
                  </div>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {formatRp(product.sellingPrice * quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Section: Fulfillment Options (Ambil di tempat vs Diantar) */}
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
              Pilihan Penerimaan Barang
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              
              <button
                type="button"
                onClick={() => handleSelectFulfillment('antar')}
                className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                  fulfillmentType === 'antar'
                    ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                    <Send className="w-4 h-4" />
                  </div>
                  {fulfillmentType === 'antar' && (
                    <div className="w-5 h-5 rounded-full bg-blue-700 text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </div>
                  )}
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 block">
                    Diantar ke Kelas
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Oleh kurir (+Ongkir Rp 1.000)
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectFulfillment('ambil')}
                className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                  fulfillmentType === 'ambil'
                    ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                    <Store className="w-4 h-4" />
                  </div>
                  {fulfillmentType === 'ambil' && (
                    <div className="w-5 h-5 rounded-full bg-blue-700 text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </div>
                  )}
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 block">
                    Ambil di Tempat
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Counter Business Center
                  </span>
                </div>
              </button>

            </div>

            {/* Delivery Details when Diantar */}
            {fulfillmentType === 'antar' && (
              <div className="mt-3 p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5">
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Ruangan / Kelas Tujuan
                  </label>
                  <input
                    type="text"
                    value={deliveryLocation}
                    onChange={(e) => setDeliveryLocation(e.target.value)}
                    placeholder="Contoh: XII RPL 1, Lab Jaringan, atau Ruang Guru"
                    className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Catatan Pengantaran (Opsional)
                  </label>
                  <input
                    type="text"
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    placeholder="Contoh: Titip di meja guru / sebelum istirahat usai"
                    className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Section: Payment Method (Cash vs QRIS vs Saldo) */}
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
              Metode Pembayaran
            </span>
            <div className="grid grid-cols-3 gap-2">
              
              {/* QRIS */}
              <button
                type="button"
                onClick={() => setPaymentMethod('qris')}
                className={`p-3 rounded-2xl border text-center flex flex-col items-center justify-center transition-all ${
                  paymentMethod === 'qris'
                    ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-1.5">
                  <QrCode className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-900">QRIS</span>
                <span className="text-[10px] text-slate-500">Scan Instan</span>
              </button>

              {/* Cash / Tunai */}
              <button
                type="button"
                disabled={fulfillmentType === 'antar'}
                onClick={() => {
                  if (fulfillmentType === 'antar') return;
                  setPaymentMethod('cash');
                }}
                className={`p-3 rounded-2xl border text-center flex flex-col items-center justify-center transition-all ${
                  fulfillmentType === 'antar'
                    ? 'border-slate-200 bg-slate-100 opacity-45 cursor-not-allowed'
                    : paymentMethod === 'cash'
                    ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-1.5">
                  <Banknote className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-900">Tunai</span>
                <span className="text-[10px] text-slate-500">
                  {fulfillmentType === 'antar' ? 'Khusus Ambil' : 'Bayar di Kasir'}
                </span>
              </button>

              {/* Saldo Siswa */}
              <button
                type="button"
                onClick={() => setPaymentMethod('saldo')}
                className={`p-3 rounded-2xl border text-center flex flex-col items-center justify-center transition-all ${
                  paymentMethod === 'saldo'
                    ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-1.5">
                  <Wallet className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-900">BizPay</span>
                <span className="text-[10px] text-slate-500">
                  {formatRp(currentStudent.balance)}
                </span>
              </button>

            </div>

            {fulfillmentType === 'antar' && (
              <div className="mt-2 p-2.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2 text-amber-900 text-[11px] font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                <span>Pesanan diantar ke kelas tidak bisa bayar di kasir. Gunakan QRIS atau BizPay.</span>
              </div>
            )}

            {paymentMethod === 'saldo' && !hasEnoughBalance && (
              <div className="mt-2 p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-800 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>Saldo BizPay ({formatRp(currentStudent.balance)}) kurang untuk pembayaran {formatRp(finalTotalAmount)}.</span>
              </div>
            )}
          </div>

          {/* Pricing Total */}
          <div className="p-3.5 bg-blue-50 rounded-2xl border border-blue-100 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-blue-800">
              <span>Subtotal Barang</span>
              <span className="font-semibold tabular-nums">{formatRp(cartTotalAmount)}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-blue-800">
              <span>Ongkir Kurir ({fulfillmentType === 'antar' ? 'Diantar ke Kelas' : 'Ambil Kasir'})</span>
              <span className="font-semibold tabular-nums">
                {deliveryFee > 0 ? formatRp(deliveryFee) : 'Rp 0'}
              </span>
            </div>
            <div className="pt-1.5 border-t border-blue-200/70 flex items-center justify-between">
              <span className="text-xs text-blue-950 font-bold">Total Pembayaran</span>
              <span className="text-lg font-extrabold text-blue-900 tabular-nums">
                {formatRp(finalTotalAmount)}
              </span>
            </div>
          </div>

          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
              {errorMessage}
            </div>
          )}

        </div>

        {/* Footer CTA */}
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 px-4 text-xs font-bold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-100 transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={isSubmitting || (paymentMethod === 'saldo' && !hasEnoughBalance)}
            onClick={handleSubmitOrder}
            className="flex-2 py-3 px-6 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-xl shadow-md transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <span>Memproses Pesanan...</span>
            ) : (
              <span>Konfirmasi & Buat Pesanan</span>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};
