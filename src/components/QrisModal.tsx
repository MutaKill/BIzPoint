import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { X, CheckCircle, Download, Copy, Check, ShieldCheck, RefreshCw, Clock } from 'lucide-react';
import { Order } from '../types';
import QRCode from 'qrcode';

interface QrisModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
}

export const QrisModal: React.FC<QrisModalProps> = ({ order, isOpen, onClose }) => {
  const { updatePaymentStatus, setMobileActiveTab } = useApp();
  const [copied, setCopied] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [submittedForAdmin, setSubmittedForAdmin] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [isQrLoading, setIsQrLoading] = useState(true);

  useEffect(() => {
    setSubmittedForAdmin(false);
  }, [order?.id, isOpen]);

  // Generate genuine, high-res QR code data URI whenever order changes
  useEffect(() => {
    if (!order || !isOpen) {
      setQrDataUrl('');
      return;
    }

    let isMounted = true;
    setIsQrLoading(true);

    // Standard Indonesian QRIS National Payload representation
    const qrisPayload = `00020101021226670016ID.CO.BIZPOINT.MART01189360099900000000010215${order.invoiceNumber}520454115303360540${order.totalAmount}5802ID5917BIZPOINT SMK MART6007BANDUNG62070703A016304`;

    QRCode.toDataURL(qrisPayload, {
      width: 320,
      margin: 1,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (isMounted) {
          setQrDataUrl(url);
          setIsQrLoading(false);
        }
      })
      .catch((err) => {
        console.error('Failed to generate QR code', err);
        if (isMounted) {
          setIsQrLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [order, isOpen]);

  if (!isOpen || !order) return null;

  const formatRp = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  const handleConfirmSentToAdmin = () => {
    setIsVerifying(true);
    setTimeout(() => {
      updatePaymentStatus(order.id, 'menunggu_konfirmasi');
      setIsVerifying(false);
      setSubmittedForAdmin(true);
    }, 500);
  };

  const handleCopyInvoice = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(order.invoiceNumber);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-sm rounded-3xl shadow-xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        
        {/* QRIS Header */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-black text-xs tracking-wider text-rose-500 bg-white px-2 py-0.5 rounded">
              QRIS
            </span>
            <span className="text-xs text-slate-300 font-medium">
              Pembayaran Digital
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Merchant Info */}
        <div className="px-5 pt-4 pb-2 text-center border-b border-slate-100">
          <h3 className="font-bold text-slate-900 text-sm">
            BIZPOINT MART - SEKOLAH
          </h3>
          <p className="text-[11px] text-slate-400 font-mono mt-0.5">
            NMID: ID1020260929881
          </p>
          <div className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 bg-blue-50 text-blue-700 rounded-full text-[11px] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
            <span>Standar Bank Indonesia</span>
          </div>
        </div>

        {/* Dynamic QR Code Render */}
        <div className="p-5 flex flex-col items-center justify-center bg-slate-50/60">
          <div className="p-3 bg-white rounded-2xl shadow-xs border border-slate-200 text-center flex flex-col items-center justify-center min-w-[220px] min-h-[220px]">
            {isQrLoading ? (
              <div className="flex flex-col items-center justify-center py-10 text-slate-400">
                <RefreshCw className="w-8 h-8 animate-spin text-blue-600 mb-2" />
                <span className="text-xs font-medium">Membuat Kode QR...</span>
              </div>
            ) : qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QRIS ${order.invoiceNumber}`}
                className="w-52 h-52 object-contain rounded-lg"
              />
            ) : (
              <div className="text-xs text-rose-500 py-6">
                Gagal memuat QR Code. Silakan coba lagi.
              </div>
            )}

            <span className="text-[10px] text-slate-400 mt-2 block">
              Scan dengan aplikasi Mobile Banking atau e-Wallet
            </span>
          </div>

          {/* Amount to pay */}
          <div className="mt-3 text-center">
            <span className="text-[11px] text-slate-500">Total Tagihan</span>
            <div className="text-xl font-black text-blue-900 tabular-nums">
              {formatRp(order.totalAmount)}
            </div>

            <div className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5 mt-1">
              <span>Invoice:</span>
              <span className="font-mono font-bold text-slate-700">
                {order.invoiceNumber}
              </span>
              <button
                onClick={handleCopyInvoice}
                className="text-blue-700 hover:text-blue-900 transition-colors p-0.5"
                title="Salin No. Invoice"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-4 space-y-2">
          {order.paymentStatus === 'lunas' ? (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-center gap-2 text-emerald-800 text-xs font-bold">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <span>Pembayaran Sudah Dikonfirmasi Admin</span>
            </div>
          ) : submittedForAdmin ? (
            <div className="space-y-2">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Menunggu Konfirmasi Admin</span>
                </div>
                <p className="text-[11px] text-amber-800 leading-snug">
                  Bukti bayar QRIS sudah dikirim. Admin akan memverifikasi lalu pesanan segera diproses dan diantar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileActiveTab('dompet');
                  onClose();
                }}
                className="w-full py-2.5 px-4 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                Pantau Status Pesanan
              </button>
            </div>
          ) : (
            <button
              onClick={handleConfirmSentToAdmin}
              disabled={isVerifying}
              className="w-full py-2.5 px-4 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle className="w-4 h-4" />
              <span>
                {isVerifying ? 'Mengirim ke Admin...' : 'Saya Sudah Bayar (Tunggu Konfirmasi Admin)'}
              </span>
            </button>
          )}

          {qrDataUrl && (
            <a
              href={qrDataUrl}
              download={`QRIS-${order.invoiceNumber}.png`}
              className="w-full py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center justify-center gap-1.5 transition-colors rounded-lg hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh Gambar QRIS</span>
            </a>
          )}
        </div>

      </div>
    </div>
  );
};
