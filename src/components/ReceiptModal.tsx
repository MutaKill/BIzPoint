import React from 'react';
import { X, Printer, CheckCircle, Clock } from 'lucide-react';
import { Order } from '../types';

interface ReceiptModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ order, isOpen, onClose }) => {
  if (!isOpen || !order) return null;

  const formatRp = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  const itemsSubtotal = order.items.reduce((sum, item) => sum + item.subtotal, 0);
  const deliveryFee =
    order.deliveryFee !== undefined
      ? order.deliveryFee
      : Math.max(0, order.totalAmount - itemsSubtotal);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden border border-slate-200">
        
        {/* Receipt Action Bar */}
        <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-200">
              Struk Resmi Transaksi
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors"
              title="Cetak Struk"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Thermal-style Receipt Body */}
        <div className="p-6 font-mono text-xs bg-amber-50/20 text-slate-800 space-y-4">
          
          {/* Header Store */}
          <div className="text-center border-b border-dashed border-slate-300 pb-3">
            <h2 className="font-extrabold text-sm tracking-wider text-slate-900">
              BIZPOINT SMKN 46 JAKARTA
            </h2>
            <p className="text-[11px] text-slate-500">
              Business Center SMKN 46 Jakarta
            </p>
          </div>

          {/* Meta Info */}
          <div className="space-y-1 text-[11px] border-b border-dashed border-slate-300 pb-3">
            <div className="flex justify-between">
              <span className="text-slate-500">No. Invoice:</span>
              <span className="font-bold text-slate-900">{order.invoiceNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Waktu:</span>
              <span>{new Date(order.createdAt).toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Nama Siswa:</span>
              <span className="font-bold">{order.studentName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Kelas:</span>
              <span>{order.studentClass}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Layanan:</span>
              <span className="font-semibold text-blue-700">
                {order.fulfillmentType === 'antar' ? 'Antar ke Kelas' : 'Ambil di Tempat'}
              </span>
            </div>
            {order.fulfillmentType === 'antar' && order.deliveryLocation && (
              <div className="flex justify-between text-[10px]">
                <span className="text-slate-500">Tujuan:</span>
                <span className="text-right truncate max-w-[180px]">{order.deliveryLocation}</span>
              </div>
            )}
            {order.courierBasket && (
              <div className="flex justify-between text-[10px]">
                <span className="text-slate-500">Keranjang Kurir:</span>
                <span className="font-bold text-indigo-700">{order.courierBasket}</span>
              </div>
            )}
            {order.orderSource === 'offline' && (
              <div className="flex justify-between text-[10px]">
                <span className="text-slate-500">Sumber:</span>
                <span className="font-bold text-emerald-700">Kasir Offline (POS)</span>
              </div>
            )}
          </div>

          {/* Items */}
          <div className="space-y-2 border-b border-dashed border-slate-300 pb-3">
            {order.items.map((item, idx) => (
              <div key={idx} className="flex justify-between text-xs">
                <div className="flex-1 pr-2">
                  <span>{item.productName}</span>
                  <div className="text-[10px] text-slate-400">
                    {item.quantity} × {formatRp(item.unitPrice)}
                  </div>
                </div>
                <span className="font-bold tabular-nums">
                  {formatRp(item.subtotal)}
                </span>
              </div>
            ))}
          </div>

          {/* Total & Payment */}
          <div className="space-y-1.5 border-b border-dashed border-slate-300 pb-3">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Subtotal Barang:</span>
              <span className="tabular-nums">{formatRp(itemsSubtotal)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Ongkir Kurir:</span>
              <span className="font-bold text-slate-800 tabular-nums">
                {deliveryFee > 0 ? formatRp(deliveryFee) : 'Rp 0'}
              </span>
            </div>
            <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-1 border-t border-slate-200">
              <span>TOTAL BAYAR:</span>
              <span className="tabular-nums">{formatRp(order.totalAmount)}</span>
            </div>
          </div>

          {/* Payment & Order Status badges */}
          <div className="space-y-1.5 pt-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Metode Bayar:</span>
              <span className="font-bold uppercase text-slate-800">
                {order.paymentMethod === 'saldo' ? 'BIZPAY' : order.paymentMethod}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Status Bayar:</span>
              <span
                className={`font-bold uppercase ${
                  order.paymentStatus === 'lunas'
                    ? 'text-emerald-700'
                    : 'text-amber-700'
                }`}
              >
                {order.paymentStatus === 'lunas'
                  ? 'LUNAS'
                  : order.paymentStatus === 'menunggu_konfirmasi'
                  ? 'MENUNGGU KONFIRMASI'
                  : 'BELUM BAYAR'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Status Pesanan:</span>
              <span
                className={`font-bold uppercase ${
                  order.orderStatus === 'selesai'
                    ? 'text-emerald-700'
                    : order.orderStatus === 'diantar'
                    ? 'text-indigo-700'
                    : order.orderStatus === 'diproses' || order.orderStatus === 'siap_diambil'
                    ? 'text-blue-700'
                    : 'text-amber-700'
                }`}
              >
                {order.orderStatus === 'pending'
                  ? 'MENUNGGU KONFIRMASI ADMIN'
                  : order.orderStatus === 'diproses'
                  ? 'DIPROSES ADMIN'
                  : order.orderStatus === 'diantar'
                  ? 'SEDANG DIANTAR'
                  : order.orderStatus === 'siap_diambil'
                  ? 'SIAP DIAMBIL'
                  : order.orderStatus === 'selesai'
                  ? 'PESANAN SAMPAI'
                  : 'DIBATALKAN'}
              </span>
            </div>
          </div>

          {/* Footer message */}
          <div className="text-center text-[10px] text-slate-400 pt-2 border-t border-dashed border-slate-300">
            <p>Terima Kasih Telah Berbelanja di BizPoint!</p>
            <p className="mt-0.5">Business Center SMKN 46 Jakarta</p>
          </div>

        </div>

        {/* Close Button */}
        <div className="p-3 bg-slate-50 border-t border-slate-200">
          <button
            onClick={onClose}
            className="w-full py-2.5 text-xs font-bold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-100"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
};
