import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Users,
  Plus,
  Search,
  Wallet,
  ArrowUpRight,
  Edit2,
  Trash2,
  Phone,
  GraduationCap,
  X,
  Check,
  CheckCircle2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Student } from '../types';

export const AdminStudentManagement: React.FC = () => {
  const {
    students,
    addStudent,
    updateStudent,
    deleteStudent,
    topUpStudentBalance,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>('all');

  // Modal State for Add / Edit Student
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  // Form State
  const [formNis, setFormNis] = useState('');
  const [formName, setFormName] = useState('');
  const [formClass, setFormClass] = useState('XII RPL 1');
  const [formPhone, setFormPhone] = useState('081234567890');
  const [formBalance, setFormBalance] = useState(25000);

  // Top Up Modal State
  const [topUpTarget, setTopUpTarget] = useState<Student | null>(null);
  const [topUpAmount, setTopUpAmount] = useState(20000);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const formatRp = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  const classesList = Array.from(new Set(students.map((s) => s.className)));

  const filteredStudents = students.filter((std) => {
    const matchesSearch =
      std.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      std.nis.toLowerCase().includes(searchQuery.toLowerCase()) ||
      std.className.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesClass =
      selectedClass === 'all' || std.className === selectedClass;

    return matchesSearch && matchesClass;
  });

  const handleOpenAddModal = () => {
    setEditingStudent(null);
    setFormNis(`2024${Math.floor(1000 + Math.random() * 9000)}`);
    setFormName('');
    setFormClass('XII RPL 1');
    setFormPhone('08');
    setFormBalance(20000);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (student: Student) => {
    setEditingStudent(student);
    setFormNis(student.nis);
    setFormName(student.name);
    setFormClass(student.className);
    setFormPhone(student.phone);
    setFormBalance(student.balance);
    setIsModalOpen(true);
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formNis.trim()) return;

    if (editingStudent) {
      updateStudent(editingStudent.id, {
        nis: formNis,
        name: formName,
        className: formClass,
        phone: formPhone,
        balance: Number(formBalance),
      });
    } else {
      addStudent({
        nis: formNis,
        name: formName,
        className: formClass,
        phone: formPhone,
        balance: Number(formBalance),
      });
    }

    setIsModalOpen(false);
  };

  const handleExecuteTopUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topUpTarget || topUpAmount <= 0) return;
    topUpStudentBalance(topUpTarget.id, topUpAmount);
    setToastMessage(`Top-up berhasil! Saldo ${topUpTarget.name} bertambah +${formatRp(topUpAmount)}.`);
    try {
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#10B981', '#1D4ED8', '#F59E0B'],
      });
    } catch {
      // ignore
    }
    setTopUpTarget(null);
    setTimeout(() => setToastMessage(null), 3500);
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      
      {/* Top Bar */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Kelola Data Siswa & Saldo BizPay
            </h2>
            <p className="text-xs text-slate-500">
              Database siswa terdaftar, riwayat pengeluaran, dan fasilitas top-up saldo tunai
            </p>
          </div>

          <button
            onClick={handleOpenAddModal}
            className="py-2.5 px-4 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Siswa Baru</span>
          </button>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari NIS, nama siswa, atau kelas..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />
          </div>

          <div>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
            >
              <option value="all">Semua Kelas</option>
              {classesList.map((cls) => (
                <option key={cls} value={cls}>
                  Kelas {cls}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                <th className="py-3 px-4">NIS & Nama Siswa</th>
                <th className="py-3 px-4">Kelas</th>
                <th className="py-3 px-4">Kontak / WhatsApp</th>
                <th className="py-3 px-4 text-right">Saldo BizPay</th>
                <th className="py-3 px-4 text-right">Total Belanja</th>
                <th className="py-3 px-4 text-center">Jumlah Order</th>
                <th className="py-3 px-4 text-center">Top Up & Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredStudents.map((std) => (
                <tr key={std.id} className="hover:bg-slate-50/70 transition-colors">
                  {/* NIS and Name */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center text-xs shrink-0">
                        {std.name.charAt(0)}
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block">
                          {std.name}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          NIS: {std.nis}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Class */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="font-semibold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                      {std.className}
                    </span>
                  </td>

                  {/* Phone */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <a
                      href={`https://wa.me/${std.phone.replace(/^0/, '62')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-600 hover:text-emerald-600 flex items-center gap-1 transition-colors"
                      title="Kirim Pesan WhatsApp"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{std.phone}</span>
                    </a>
                  </td>

                  {/* Balance */}
                  <td className="py-3.5 px-4 text-right whitespace-nowrap tabular-nums">
                    <span className="font-extrabold text-blue-900 text-sm">
                      {formatRp(std.balance)}
                    </span>
                  </td>

                  {/* Total Spent */}
                  <td className="py-3.5 px-4 text-right whitespace-nowrap tabular-nums font-semibold text-slate-700">
                    {formatRp(std.totalSpent)}
                  </td>

                  {/* Order Count */}
                  <td className="py-3.5 px-4 text-center tabular-nums text-slate-600 font-bold">
                    {std.orderCount} transaksi
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      {/* Top Up Shortcut */}
                      <button
                        onClick={() => {
                          setTopUpTarget(std);
                          setTopUpAmount(20000);
                        }}
                        className="py-1 px-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-[11px] rounded-lg border border-emerald-200 flex items-center gap-1 transition-colors"
                        title="Isi Saldo Siswa"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Isi Saldo</span>
                      </button>

                      <button
                        onClick={() => handleOpenEditModal(std)}
                        className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
                        title="Edit Siswa"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => {
                          if (confirm(`Yakin ingin menghapus data siswa ${std.name}?`)) {
                            deleteStudent(std.id);
                          }
                        }}
                        className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition-colors"
                        title="Hapus Siswa"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top Up Modal */}
      {topUpTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden border border-slate-200 p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Top-Up Saldo Tunai Siswa
              </h3>
              <button
                onClick={() => setTopUpTarget(null)}
                className="w-7 h-7 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleExecuteTopUp} className="py-4 space-y-4">
              <div>
                <span className="text-xs text-slate-500 block">Nama Siswa:</span>
                <span className="text-sm font-bold text-slate-900 block">
                  {topUpTarget.name} ({topUpTarget.className})
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  NIS: {topUpTarget.nis}
                </span>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Pilih Nominal Top-Up:
                </label>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  {[10000, 20000, 50000, 100000].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setTopUpAmount(val)}
                      className={`py-2 px-2 text-xs font-bold rounded-xl border transition-all ${
                        topUpAmount === val
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {formatRp(val)}
                    </button>
                  ))}
                </div>

                <input
                  type="number"
                  min="1000"
                  step="1000"
                  value={topUpAmount}
                  onChange={(e) => setTopUpAmount(Number(e.target.value))}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none font-bold tabular-nums"
                  placeholder="Atau ketik nominal custom..."
                />
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-900">
                <span className="text-[11px] text-emerald-700 block">
                  Saldo Baru Setelah Top-Up:
                </span>
                <span className="text-base font-extrabold tabular-nums">
                  {formatRp(topUpTarget.balance + topUpAmount)}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTopUpTarget(null)}
                  className="flex-1 py-2.5 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow transition-colors"
                >
                  Konfirmasi Top-Up
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Student Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border border-slate-200">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingStudent ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Nomor Induk Siswa (NIS)
                  </label>
                  <input
                    type="text"
                    required
                    value={formNis}
                    onChange={(e) => setFormNis(e.target.value)}
                    className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Kelas
                  </label>
                  <input
                    type="text"
                    required
                    value={formClass}
                    onChange={(e) => setFormClass(e.target.value)}
                    placeholder="Contoh: XII RPL 1"
                    className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Nama Lengkap Siswa
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Nama lengkap siswa..."
                  className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Nomor Telepon / WhatsApp
                </label>
                <input
                  type="text"
                  required
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  placeholder="0812..."
                  className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Saldo BizPay Awal (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  required
                  value={formBalance}
                  onChange={(e) => setFormBalance(Number(e.target.value))}
                  className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="py-2 px-4 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 text-xs font-bold text-white bg-blue-700 rounded-xl hover:bg-blue-800 shadow"
                >
                  Simpan Siswa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOAST FEEDBACK */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounceOnce max-w-sm">
          <div className="p-4 rounded-2xl shadow-xl border bg-emerald-950 text-white border-emerald-800 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="flex-1">
              <h4 className="text-xs font-black">Top-Up Saldo Berhasil</h4>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                {toastMessage}
              </p>
            </div>
            <button
              onClick={() => setToastMessage(null)}
              className="text-slate-400 hover:text-white p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
