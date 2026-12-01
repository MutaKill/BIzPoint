import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';
import {
  Search,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserX,
  KeyRound,
  Plus,
  X,
  Trash2,
  Lock,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';

export const AdminUserManagement: React.FC = () => {
  const {
    userAccounts,
    authUser,
    refreshUserAccounts,
    createUserAccountByAdmin,
    updateUserAccountRole,
    toggleUserAccountStatus,
    resetUserPassword,
    deleteUserAccount,
  } = useApp();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Create Account Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newFullName, setNewFullName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('siswa');
  const [newClassName, setNewClassName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset Password inline state
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [resetPassValue, setResetPassValue] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  useEffect(() => {
    void refreshUserAccounts();
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshUserAccounts();
    setIsRefreshing(false);
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    setIsSubmitting(true);

    const res = await createUserAccountByAdmin({
      fullName: newFullName,
      username: newUsername,
      password: newPassword,
      role: newRole,
      className:
        newRole === 'siswa'
          ? newClassName
          : newRole === 'guru'
          ? newClassName.trim() || 'Guru SMKN 46'
          : undefined,
      email: newEmail || undefined,
    });

    setIsSubmitting(false);

    if (!res.ok) {
      setFormError(res.error || 'Gagal membuat akun.');
      return;
    }

    setFormSuccess(`Akun "${newUsername.trim()}" berhasil dibuat.`);
    setNewFullName('');
    setNewUsername('');
    setNewPassword('');
    setNewClassName('');
    setNewEmail('');
    setIsCreateOpen(false);
  };

  const handleResetPasswordSubmit = async (userId: string) => {
    if (!resetPassValue.trim()) return;
    const res = await resetUserPassword(userId, resetPassValue);
    if (res.ok) {
      setResetTargetId(null);
      setResetPassValue('');
      setFormSuccess('Kata sandi akun berhasil diperbarui.');
    } else {
      setFormError(res.error || 'Gagal memperbarui kata sandi.');
    }
  };

  const filtered = userAccounts.filter((acc) => {
    const matchRole = roleFilter === 'all' || acc.role === roleFilter;
    const q = search.toLowerCase();
    const matchSearch =
      acc.fullName.toLowerCase().includes(q) ||
      acc.username.toLowerCase().includes(q) ||
      acc.email.toLowerCase().includes(q) ||
      (acc.className || '').toLowerCase().includes(q);
    return matchRole && matchSearch;
  });

  const formatDate = (iso?: string) => {
    if (!iso) return 'Belum pernah login';
    try {
      return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center border border-blue-100">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900 tracking-tight">
              Tabel Akun Login (<code className="text-blue-700 font-mono text-base">user_accounts</code>)
            </h2>
            <p className="text-xs text-slate-500">
              Buat dan kelola akun login untuk Siswa, Guru, Kasir, Kurir, dan Admin dari dashboard pengelola
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={handleRefresh}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Muat Ulang</span>
          </button>

          <button
            onClick={() => {
              setFormError(null);
              setFormSuccess(null);
              setIsCreateOpen(true);
            }}
            className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Akun Baru</span>
          </button>
        </div>
      </div>

      {/* Feedback banners */}
      {formSuccess && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs text-emerald-800 font-semibold">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{formSuccess}</span>
          </div>
          <button onClick={() => setFormSuccess(null)} className="text-emerald-600 hover:text-emerald-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {formError && !isCreateOpen && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between text-xs text-rose-800 font-semibold">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{formError}</span>
          </div>
          <button onClick={() => setFormError(null)} className="text-rose-600 hover:text-rose-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, username, atau email..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:bg-white focus:border-blue-600"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(['all', 'siswa', 'guru', 'kasir', 'kurir', 'admin'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                roleFilter === r
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {r === 'all' ? 'Semua' : r}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4">Pengguna</th>
                <th className="py-3.5 px-4">Username</th>
                <th className="py-3.5 px-4">Email</th>
                <th className="py-3.5 px-4">Peran (Role)</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Login Terakhir</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Belum ada data akun login yang ditemukan di tabel <code>user_accounts</code>.
                  </td>
                </tr>
              ) : (
                filtered.map((acc) => {
                  const isSelf = authUser?.id === acc.id;
                  return (
                    <tr key={acc.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-blue-700 text-white flex items-center justify-center font-bold text-xs uppercase shrink-0">
                            {acc.fullName.charAt(0)}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{acc.fullName}</span>
                              {isSelf && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100">
                                  Anda
                                </span>
                              )}
                            </div>
                            {acc.className && (
                              <span className="text-[11px] text-slate-400">{acc.className}</span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono font-semibold text-slate-700">
                        {acc.username}
                      </td>

                      <td className="py-3.5 px-4 text-slate-500">
                        {acc.email || '-'}
                      </td>

                      <td className="py-3.5 px-4">
                        <select
                          value={acc.role}
                          disabled={isSelf}
                          onChange={(e) => void updateUserAccountRole(acc.id, e.target.value as UserRole)}
                          className={`text-xs font-bold py-1 px-2.5 rounded-lg border cursor-pointer focus:outline-none ${
                            acc.role === 'admin'
                              ? 'bg-purple-50 text-purple-800 border-purple-200'
                              : acc.role === 'kasir'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : acc.role === 'kurir'
                              ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                              : acc.role === 'guru'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-blue-50 text-blue-800 border-blue-200'
                          } disabled:opacity-70`}
                        >
                          <option value="siswa">Siswa</option>
                          <option value="guru">Guru</option>
                          <option value="kasir">Kasir</option>
                          <option value="kurir">Kurir</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>

                      <td className="py-3.5 px-4">
                        {acc.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <UserCheck className="w-3 h-3" />
                            Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <UserX className="w-3 h-3" />
                            Nonaktif
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-slate-500">
                        {formatDate(acc.lastLoginAt)}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {resetTargetId === acc.id ? (
                            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                              <input
                                type="password"
                                value={resetPassValue}
                                onChange={(e) => setResetPassValue(e.target.value)}
                                placeholder="Sandi baru"
                                className="w-24 px-2 py-1 text-[11px] bg-white border border-slate-200 rounded-lg focus:outline-none"
                              />
                              <button
                                onClick={() => void handleResetPasswordSubmit(acc.id)}
                                className="px-2 py-1 bg-blue-700 text-white text-[10px] font-bold rounded-lg cursor-pointer"
                              >
                                Simpan
                              </button>
                              <button
                                onClick={() => {
                                  setResetTargetId(null);
                                  setResetPassValue('');
                                }}
                                className="px-1.5 py-1 text-slate-500 text-[10px] font-bold cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setResetTargetId(acc.id);
                                setResetPassValue('');
                              }}
                              className="px-2.5 py-1.5 rounded-xl font-bold text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 transition-colors cursor-pointer"
                              title="Ganti Kata Sandi"
                            >
                              <Lock className="w-3 h-3" />
                              <span>Sandi</span>
                            </button>
                          )}

                          {!isSelf ? (
                            <>
                              <button
                                onClick={() => void toggleUserAccountStatus(acc.id, !acc.isActive)}
                                className={`px-2.5 py-1.5 rounded-xl font-bold text-[11px] border transition-colors cursor-pointer ${
                                  acc.isActive
                                    ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200'
                                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                                }`}
                              >
                                {acc.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                              </button>

                              {deleteConfirmId === acc.id ? (
                                <button
                                  onClick={async () => {
                                    await deleteUserAccount(acc.id);
                                    setDeleteConfirmId(null);
                                  }}
                                  className="px-2.5 py-1.5 rounded-xl font-bold text-[11px] bg-rose-600 text-white cursor-pointer"
                                >
                                  Hapus?
                                </button>
                              ) : (
                                <button
                                  onClick={() => setDeleteConfirmId(acc.id)}
                                  className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                                  title="Hapus Akun"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 pl-1">
                              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                              Aktif
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create New Account Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-base font-black text-slate-900">Buat Akun Pengguna Baru</h3>
                <p className="text-xs text-slate-500">Hanya Admin / Pengelola yang dapat menambahkan akun</p>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-800 font-medium">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateAccount} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Peran Akun</label>
                <div className="grid grid-cols-5 gap-1.5 bg-slate-100 p-1 rounded-xl">
                  {(['siswa', 'guru', 'kasir', 'kurir', 'admin'] as UserRole[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setNewRole(r)}
                      className={`py-2 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer ${
                        newRole === r
                          ? 'bg-white text-blue-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder={newRole === 'guru' ? 'Contoh: Bu Reni' : 'Contoh: Raka Pratama'}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:bg-white focus:border-blue-600"
                />
              </div>

              <div className={newRole === 'siswa' || newRole === 'guru' ? 'grid grid-cols-2 gap-3' : ''}>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Username</label>
                  <input
                    type="text"
                    required
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder={newRole === 'guru' ? 'Contoh: RReni' : 'Contoh: raka'}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:bg-white focus:border-blue-600"
                  />
                </div>

                {(newRole === 'siswa' || newRole === 'guru') && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {newRole === 'guru' ? 'Jabatan / Ruang (Opsional)' : 'Kelas'}
                    </label>
                    <input
                      type="text"
                      required={newRole === 'siswa'}
                      value={newClassName}
                      onChange={(e) => setNewClassName(e.target.value)}
                      placeholder={newRole === 'guru' ? 'Guru SMKN 46' : 'Contoh: XII PPLG 1'}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:bg-white focus:border-blue-600"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Kata Sandi</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:bg-white focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email (Opsional)</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="nama@sekolah.sch.id"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:bg-white focus:border-blue-600"
                />
              </div>

              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                >
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Simpan Akun</span>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
