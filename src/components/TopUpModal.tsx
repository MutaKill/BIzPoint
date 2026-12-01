import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  X,
  Wallet,
  QrCode,
  Building,
  CheckCircle2,
  Clock,
  ArrowRight,
  ChevronLeft,
  Copy,
  Check,
  AlertCircle,
  Banknote,
  ShieldCheck,
  Sparkles,
  Download,
  Store,
  HelpCircle,
  Info,
  Smartphone,
  ExternalLink,
} from 'lucide-react';
import QRCode from 'qrcode';
import { TopUpMethod, TopUpRequest } from '../types';
import confetti from 'canvas-confetti';

interface TopUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (request: TopUpRequest) => void;
  initialRequest?: TopUpRequest | null;
}

export const TopUpModal: React.FC<TopUpModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialRequest,
}) => {
  const {
    currentStudent,
    requestTopUp,
    approveTopUp,
    topUpRequests,
    setCurrentRole,
    setAdminActiveTab,
  } = useApp();

  // Form State
  const [step, setStep] = useState<'input' | 'payment_detail' | 'submitted'>('input');
  const [amount, setAmount] = useState<number>(20000);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [method, setMethod] = useState<TopUpMethod>('kasir');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedRequest, setSubmittedRequest] = useState<TopUpRequest | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // QR Code Data URL
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [simulatedSuccess, setSimulatedSuccess] = useState<boolean>(false);

  // Quick preset amounts
  const presetAmounts = [
    { value: 10000, label: 'Rp 10.000' },
    { value: 20000, label: 'Rp 20.000', popular: true },
    { value: 50000, label: 'Rp 50.000', recommended: true },
    { value: 100000, label: 'Rp 100.000' },
    { value: 150000, label: 'Rp 150.000' },
    { value: 200000, label: 'Rp 200.000' },
  ];

  const effectiveAmount = customAmount ? parseInt(customAmount, 10) || 0 : amount;

  const formatRp = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  // If initialRequest is provided, open directly in submitted view
  useEffect(() => {
    if (initialRequest) {
      setSubmittedRequest(initialRequest);
      setMethod(initialRequest.method);
      setAmount(initialRequest.amount);
      setStep('submitted');
    }
  }, [initialRequest]);

  // Generate QR when in payment detail step with QRIS
  useEffect(() => {
    if ((step === 'payment_detail' || step === 'submitted') && method === 'qris') {
      const refCode = submittedRequest?.referenceCode || `BIZPOINT-TOPUP-${Date.now()}`;
      const payload = `BIZPOINT:TOPUP:REF=${refCode}:NIS=${currentStudent.nis}:AMOUNT=${effectiveAmount}:NMID=ID10202610099`;
      QRCode.toDataURL(payload, {
        width: 320,
        margin: 2,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      })
        .then((url) => setQrDataUrl(url))
        .catch((err) => console.error('Failed to generate QR', err));
    }
  }, [step, method, effectiveAmount, currentStudent.nis, submittedRequest]);

  // Reset modal when opened/closed (unless viewing an existing initialRequest)
  useEffect(() => {
    if (isOpen && !initialRequest) {
      setStep('input');
      setAmount(20000);
      setCustomAmount('');
      setMethod('kasir');
      setIsSubmitting(false);
      setSubmittedRequest(null);
      setErrorMessage('');
      setSimulatedSuccess(false);
    }
  }, [isOpen, initialRequest]);

  if (!isOpen) return null;

  const handleProceedToPayment = () => {
    setErrorMessage('');
    if (effectiveAmount < 5000) {
      setErrorMessage('Nominal pengisian saldo minimal adalah Rp 5.000.');
      return;
    }
    if (effectiveAmount > 1000000) {
      setErrorMessage('Maksimal pengisian saldo satu kali adalah Rp 1.000.000.');
      return;
    }
    setStep('payment_detail');
  };

  const handleConfirmSubmit = () => {
    setIsSubmitting(true);
    try {
      const newReq = requestTopUp({
        studentId: currentStudent.id,
        amount: effectiveAmount,
        method,
        notes:
          method === 'kasir'
            ? 'Setor tunai di meja kasir counter BizPoint Mart'
            : 'Transfer scan QRIS BCA / Mobile Banking / E-Wallet',
      });

      setSubmittedRequest(newReq);
      setStep('submitted');
      if (onSuccess) onSuccess(newReq);
    } catch (err) {
      console.error(err);
      setErrorMessage('Gagal memproses pengajuan. Silakan coba kembali.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `QRIS-BizPoint-Rp${effectiveAmount}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Instant simulation: simulate admin approving this top-up right now
  const handleSimulateAdminApproval = () => {
    if (!submittedRequest) return;
    approveTopUp(submittedRequest.id, 'Kasir Utama (Simulasi Cepat)');
    setSimulatedSuccess(true);
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10B981', '#1D4ED8', '#F59E0B'],
      });
    } catch {
      // ignore
    }
  };

  const handleSwitchToAdminToApprove = () => {
    setCurrentRole('admin');
    setAdminActiveTab('dashboard');
    onClose();
  };

  // Check if submitted request is now approved
  const liveRequest = submittedRequest
    ? topUpRequests.find((r) => r.id === submittedRequest.id) || submittedRequest
    : null;
  const isApproved = liveRequest?.status === 'disetujui' || simulatedSuccess;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden animate-fadeIn my-auto">
        
        {/* MODAL HEADER */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-700 text-white flex items-center justify-center shadow-xs">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-black text-slate-900">
                  Isi Saldo Dompet BizPay
                </h2>
                <span className="text-[10px] font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                  Siswa
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                {currentStudent.name} ({currentStudent.className}) · NIS {currentStudent.nis}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* STEP PROGRESS INDICATOR */}
        <div className="px-6 pt-3 pb-2 bg-white border-b border-slate-100 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                step === 'input'
                  ? 'bg-blue-700 text-white'
                  : 'bg-blue-100 text-blue-800'
              }`}
            >
              1
            </span>
            <span className={`text-[11px] font-bold ${step === 'input' ? 'text-slate-900' : 'text-slate-500'}`}>
              Pilih Metode & Nominal
            </span>
          </div>

          <div className="w-6 h-px bg-slate-200" />

          <div className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                step === 'payment_detail'
                  ? 'bg-blue-700 text-white'
                  : step === 'submitted'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-100 text-slate-400'
              }`}
            >
              2
            </span>
            <span
              className={`text-[11px] font-bold ${
                step === 'payment_detail'
                  ? 'text-slate-900'
                  : step === 'submitted'
                  ? 'text-emerald-700'
                  : 'text-slate-400'
              }`}
            >
              {method === 'kasir' ? 'Tiket Kasir' : 'Scan QRIS'}
            </span>
          </div>

          <div className="w-6 h-px bg-slate-200" />

          <div className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                step === 'submitted'
                  ? isApproved
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-500 text-white'
                  : 'bg-slate-100 text-slate-400'
              }`}
            >
              3
            </span>
            <span
              className={`text-[11px] font-bold ${
                step === 'submitted' ? 'text-slate-900' : 'text-slate-400'
              }`}
            >
              Validasi Kasir
            </span>
          </div>
        </div>

        {/* ========================================================
            STEP 1: PILIH METODE PEMBAYARAN & PILIH NOMINAL
            ======================================================== */}
        {step === 'input' && (
          <div className="p-6 space-y-5">
            
            {/* Current Balance Banner */}
            <div className="p-3.5 bg-gradient-to-r from-blue-50 to-indigo-50/60 rounded-2xl border border-blue-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-blue-600 tracking-wider block">
                  Saldo BizPay Saat Ini
                </span>
                <span className="text-xl font-black text-blue-950 tabular-nums">
                  {formatRp(currentStudent.balance)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] bg-white border border-blue-200 text-blue-700 px-3 py-1 rounded-xl font-semibold shadow-2xs inline-block">
                  Koperasi BizPoint
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">Bebas Biaya Admin</span>
              </div>
            </div>

            {/* 1. PILIH METODE: SETOR KASIR ATAU BAYAR LEWAT QR */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-blue-700 text-white flex items-center justify-center text-[10px]">
                    A
                  </span>
                  <span>Pilih Metode Pengisian Saldo</span>
                </label>
                <span className="text-[11px] text-slate-400">Pilih salah satu</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                
                {/* OPSI 1: SETOR DI KASIR */}
                <div
                  onClick={() => setMethod('kasir')}
                  role="button"
                  tabIndex={0}
                  className={`p-4 rounded-2xl border-2 text-left cursor-pointer transition-all relative ${
                    method === 'kasir'
                      ? 'border-amber-500 bg-amber-50/70 shadow-md ring-2 ring-amber-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {method === 'kasir' && (
                    <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-amber-600 text-white flex items-center justify-center shadow-xs">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                  )}

                  <div className="flex items-center gap-3 mb-2.5">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                        method === 'kasir'
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      <Banknote className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900 leading-tight">
                        Setor di Kasir
                      </h4>
                      <span className="text-[10px] text-amber-700 font-bold bg-amber-100/70 px-1.5 py-0.5 rounded border border-amber-200 inline-block mt-0.5">
                        Uang Tunai (Cash)
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Serahkan uang tunai langsung ke kasir Koperasi Siswa. Kasir akan mengecek kode tiket dan mengonfirmasi saldo Anda.
                  </p>
                  
                  <div className="mt-2.5 pt-2 border-t border-amber-200/50 flex items-center gap-1.5 text-[10px] text-amber-800 font-medium">
                    <Store className="w-3 h-3 shrink-0" />
                    <span>Lokasi: Gedung Bisnis Center Lt. 1</span>
                  </div>
                </div>

                {/* OPSI 2: BAYAR LEWAT QR (QRIS) */}
                <div
                  onClick={() => setMethod('qris')}
                  role="button"
                  tabIndex={0}
                  className={`p-4 rounded-2xl border-2 text-left cursor-pointer transition-all relative ${
                    method === 'qris'
                      ? 'border-blue-600 bg-blue-50/70 shadow-md ring-2 ring-blue-600/20'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {method === 'qris' && (
                    <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-blue-700 text-white flex items-center justify-center shadow-xs">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                  )}

                  <div className="flex items-center gap-3 mb-2.5">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                        method === 'qris'
                          ? 'bg-blue-700 text-white shadow-xs'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      <QrCode className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900 leading-tight">
                        Bayar Lewat QR
                      </h4>
                      <span className="text-[10px] text-blue-700 font-bold bg-blue-100/70 px-1.5 py-0.5 rounded border border-blue-200 inline-block mt-0.5">
                        QRIS Dinamis
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Scan kode QRIS langsung lewat BCA Mobile, Mandiri, GoPay, OVO, DANA, atau ShopeePay. Tanpa biaya admin.
                  </p>

                  <div className="mt-2.5 pt-2 border-t border-blue-200/50 flex items-center gap-1.5 text-[10px] text-blue-800 font-medium">
                    <Smartphone className="w-3 h-3 shrink-0" />
                    <span>Dukungan semua m-Banking & E-Wallet</span>
                  </div>
                </div>

              </div>
            </div>

            {/* 2. PILIH NOMINAL */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-blue-700 text-white flex items-center justify-center text-[10px]">
                    B
                  </span>
                  <span>Pilih Nominal Isi Saldo</span>
                </label>
                <span className="text-[11px] font-bold text-blue-700">
                  {formatRp(effectiveAmount)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {presetAmounts.map((preset) => {
                  const isSelected = !customAmount && amount === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => {
                        setAmount(preset.value);
                        setCustomAmount('');
                        setErrorMessage('');
                      }}
                      className={`py-2.5 px-2 rounded-xl border text-center transition-all relative ${
                        isSelected
                          ? 'bg-blue-700 text-white border-blue-700 shadow-sm font-black'
                          : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50 font-bold'
                      }`}
                    >
                      <span className="text-xs block tabular-nums">
                        {preset.label}
                      </span>
                      {preset.popular && (
                        <span className={`text-[9px] block ${isSelected ? 'text-blue-100' : 'text-amber-600 font-bold'}`}>
                          ★ Populer
                        </span>
                      )}
                      {preset.recommended && (
                        <span className={`text-[9px] block ${isSelected ? 'text-blue-100' : 'text-blue-600 font-bold'}`}>
                          Rekomendasi
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Custom Amount Input */}
              <div className="mt-2.5">
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-xs font-black text-slate-400">
                    Rp
                  </span>
                  <input
                    type="number"
                    min={5000}
                    step={1000}
                    value={customAmount}
                    onChange={(e) => {
                      setCustomAmount(e.target.value);
                      setErrorMessage('');
                    }}
                    placeholder="Atau ketik nominal lain (Contoh: 35000, Min. 5.000)..."
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              {errorMessage && (
                <div className="mt-2 p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-700">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>

            {/* Note Kebijakan Konfirmasi Admin */}
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
              <p className="text-[11px] leading-relaxed">
                <strong>Alur Resmi BizPoint:</strong> Saldo belum akan masuk otomatis saat pengajuan dibuat. Petugas kasir/admin akan memvalidasi bukti pembayaran terlebih dahulu sebelum saldo dikreditkan ke kartu Anda.
              </p>
            </div>

            {/* Submit Step 1 Button */}
            <button
              onClick={handleProceedToPayment}
              className="w-full py-3.5 px-4 bg-blue-700 hover:bg-blue-800 active:scale-98 text-white font-bold text-xs rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2"
            >
              <span>Lanjutkan ke Instruksi Pembayaran ({formatRp(effectiveAmount)})</span>
              <ArrowRight className="w-4 h-4" />
            </button>

          </div>
        )}

        {/* ========================================================
            STEP 2: INSTRUKSI PEMBAYARAN (QRIS ATAU SETOR KASIR)
            ======================================================== */}
        {step === 'payment_detail' && (
          <div className="p-6 space-y-5 animate-fadeIn">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <button
                onClick={() => setStep('input')}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Ubah Nominal / Metode</span>
              </button>

              <span className="text-xs font-bold text-blue-900 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-xl">
                Nominal: {formatRp(effectiveAmount)}
              </span>
            </div>

            {/* ----------------- IF METHOD === QRIS ----------------- */}
            {method === 'qris' && (
              <div className="text-center space-y-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                    Scan Kode QRIS Dinamis
                  </span>
                  <h3 className="text-base font-black text-slate-900 mt-1">
                    Scan Barcode QRIS di Bawah Ini
                  </h3>
                  <p className="text-xs text-slate-500">
                    Gunakan aplikasi BCA Mobile, Mandiri Livin, GoPay, OVO, Dana, atau ShopeePay
                  </p>
                </div>

                {/* QR Code Container */}
                <div className="p-4 bg-white border-2 border-slate-200 rounded-3xl inline-block shadow-sm">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="QRIS Top-up"
                      className="w-56 h-56 mx-auto rounded-xl"
                    />
                  ) : (
                    <div className="w-56 h-56 flex items-center justify-center bg-slate-50 rounded-xl text-xs text-slate-400">
                      Membuat Barcode QRIS...
                    </div>
                  )}
                  
                  <div className="mt-2 text-center border-t border-slate-100 pt-2">
                    <span className="text-[11px] font-black text-slate-800 block">
                      BIZPOINT SCHOOL MART
                    </span>
                    <span className="text-[10px] text-slate-400">
                      NMID: ID10202610099 · Biaya Admin Rp 0
                    </span>
                  </div>

                  <button
                    onClick={handleDownloadQr}
                    type="button"
                    className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl border border-blue-200 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh Gambar QR</span>
                  </button>
                </div>

                {/* Details Breakdown */}
                <div className="bg-blue-50/70 p-3.5 rounded-2xl border border-blue-100 text-left text-xs text-slate-700 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Penerima Saldo:</span>
                    <strong className="text-slate-900">{currentStudent.name} ({currentStudent.className})</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Nominal Transfer:</span>
                    <strong className="text-blue-900 font-black">{formatRp(effectiveAmount)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Biaya Layanan:</span>
                    <strong className="text-emerald-700 font-bold">GRATIS (Rp 0)</strong>
                  </div>
                </div>

                <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-left text-xs text-amber-900 flex items-start gap-2">
                  <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-relaxed">
                    Setelah Anda berhasil transfer di aplikasi bank/e-wallet, klik tombol <strong>"Saya Sudah Bayar Lewat QR"</strong> di bawah agar kasir/admin memvalidasi mutasi dan saldo Anda aktif.
                  </p>
                </div>

                <button
                  disabled={isSubmitting}
                  onClick={handleConfirmSubmit}
                  className="w-full py-3.5 px-4 bg-blue-700 hover:bg-blue-800 active:scale-98 text-white font-bold text-xs rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Saya Sudah Bayar Lewat QR (Kirim ke Kasir)</span>
                </button>
              </div>
            )}

            {/* ----------------- IF METHOD === KASIR ----------------- */}
            {method === 'kasir' && (
              <div className="text-center space-y-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                    Tiket Setor Kasir
                  </span>
                  <h3 className="text-base font-black text-slate-900 mt-1">
                    Setor Tunai di Counter BizPoint
                  </h3>
                  <p className="text-xs text-slate-500">
                    Kunjungi kasir koperasi sekolah untuk menyerahkan uang tunai
                  </p>
                </div>

                {/* Ticket Card */}
                <div className="p-5 bg-gradient-to-br from-amber-50/80 via-white to-slate-50 rounded-3xl border-2 border-dashed border-amber-300 text-left space-y-3.5 shadow-xs">
                  <div className="flex items-center justify-between pb-3 border-b border-amber-200/60">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-amber-700 block">
                        Uang Tunai Yang Harus Disetor
                      </span>
                      <span className="text-2xl font-black text-slate-900 tabular-nums">
                        {formatRp(effectiveAmount)}
                      </span>
                    </div>
                    <div className="w-11 h-11 rounded-2xl bg-amber-400 text-amber-950 font-black flex items-center justify-center text-base shadow-xs">
                      💵
                    </div>
                  </div>

                  <div className="text-xs space-y-2 text-slate-700">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Nama Siswa:</span>
                      <strong className="text-slate-900">{currentStudent.name}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Kelas:</span>
                      <strong className="text-slate-900">{currentStudent.className}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">NIS Siswa:</span>
                      <strong className="font-mono text-slate-900">{currentStudent.nis}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Lokasi Kasir:</span>
                      <strong className="text-blue-900">Gedung Bisnis Center Lt. 1 (Koperasi)</strong>
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-600 flex items-center gap-2 text-left">
                  <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="text-[11px]">
                    Kasir melayani setoran tunai saat jam istirahat dan jam pulang sekolah.
                  </span>
                </div>

                <button
                  disabled={isSubmitting}
                  onClick={handleConfirmSubmit}
                  className="w-full py-3.5 px-4 bg-amber-500 hover:bg-amber-600 active:scale-98 text-amber-950 font-bold text-xs rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2"
                >
                  <Banknote className="w-4 h-4" />
                  <span>Kirim Tiket Setoran ke Meja Kasir</span>
                </button>
              </div>
            )}

          </div>
        )}

        {/* ========================================================
            STEP 3: STATUS TERKIRIM (MENUNGGU KONFIRMASI ADMIN / KASIR)
            ======================================================== */}
        {step === 'submitted' && submittedRequest && (
          <div className="p-7 text-center space-y-5 animate-fadeIn">
            
            {/* Status Icon */}
            {isApproved ? (
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-xs animate-bounceOnce">
                <CheckCircle2 className="w-9 h-9" />
              </div>
            ) : (
              <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-xs">
                <Clock className="w-8 h-8 animate-pulse" />
              </div>
            )}

            <div>
              {isApproved ? (
                <>
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                    ✓ Berhasil Dikonfirmasi Admin
                  </span>
                  <h3 className="text-lg font-black text-slate-900 mt-2">
                    Saldo Berhasil Masuk!
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Pembayaran telah divalidasi oleh kasir. Saldo BizPay Anda kini bertambah <strong>+{formatRp(submittedRequest.amount)}</strong>.
                  </p>
                </>
              ) : (
                <>
                  <span className="bg-amber-100 text-amber-800 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                    ⏳ Menunggu Konfirmasi Kasir
                  </span>
                  <h3 className="text-lg font-black text-slate-900 mt-2">
                    Permintaan Isi Saldo Terkirim!
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Data telah masuk ke antrean kasir. <strong>Saldo belum masuk ke akun Anda</strong> sampai petugas kasir/admin memvalidasi pembayaran Anda.
                  </p>
                </>
              )}
            </div>

            {/* Reference Card */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-xs text-slate-500 font-medium">Kode Referensi:</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs font-black text-blue-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {submittedRequest.referenceCode}
                  </span>
                  <button
                    onClick={() => handleCopyCode(submittedRequest.referenceCode)}
                    className="p-1 text-slate-400 hover:text-slate-700"
                    title="Salin Kode"
                  >
                    {isCopied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Nominal:</span>
                <span className="font-black text-blue-900 tabular-nums">
                  {formatRp(submittedRequest.amount)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Metode Bayar:</span>
                <span className="font-bold text-slate-800 capitalize">
                  {submittedRequest.method === 'kasir' ? 'Setor Tunai di Kasir' : 'QRIS Dinamis'}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Status Saldo:</span>
                {isApproved ? (
                  <span className="font-bold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Lunas & Saldo Masuk</span>
                  </span>
                ) : (
                  <span className="font-bold text-amber-700 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 animate-pulse" />
                    <span>Menunggu Validasi Kasir</span>
                  </span>
                )}
              </div>
            </div>

            {/* Quick Testing / Simulation Action for Evaluation */}
            {!isApproved && (
              <div className="p-3 bg-blue-50/70 rounded-2xl border border-blue-200 text-left space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span>Uji Coba Alur Admin (Simulasi Cepat):</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Ingin melihat langsung bagaimana saldo masuk setelah kasir menyetujui? Klik tombol di bawah:
                </p>
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <button
                    onClick={handleSimulateAdminApproval}
                    className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold shadow-2xs flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Simulasi Kasir Setujui</span>
                  </button>
                  <button
                    onClick={handleSwitchToAdminToApprove}
                    className="flex-1 py-2 px-3 bg-white hover:bg-slate-100 text-blue-700 border border-blue-200 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Buka Dashboard Kasir</span>
                  </button>
                </div>
              </div>
            )}

            <button
              onClick={onClose}
              className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-2xl shadow-xs transition-all"
            >
              {isApproved ? 'Selesai & Cek Dompet Saya' : 'Tutup (Pantau di Dompet / Beranda)'}
            </button>

          </div>
        )}

      </div>
    </div>
  );
};
