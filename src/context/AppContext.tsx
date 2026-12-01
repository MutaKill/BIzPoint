import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  Product,
  Student,
  Order,
  CartItem,
  UserRole,
  ProductCategory,
  PaymentStatus,
  OrderStatus,
  FulfillmentType,
  PaymentMethod,
  TopUpRequest,
  TopUpMethod,
  UserAccount,
  FeedbackEntry,
} from '../types';
import { INITIAL_PRODUCTS, INITIAL_STUDENTS, INITIAL_ORDERS, INITIAL_TOPUP_REQUESTS } from '../data/mockData';
import { supabase } from '../lib/supabase';

export const DELIVERY_FEE = 1000;

interface ProfitStats {
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  profitMarginPercent: number;
  totalOrders: number;
  paidOrdersCount: number;
  pendingPaymentCount: number;
  dailyTrend: {
    day: string;
    revenue: number;
    cost: number;
    profit: number;
  }[];
  categoryRevenue: {
    category: ProductCategory;
    label: string;
    amount: number;
    itemCount: number;
  }[];
  topSellingProducts: {
    product: Product;
    soldCount: number;
    revenue: number;
    profit: number;
  }[];
}

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  needsEmailConfirmation?: boolean;
}

interface AppContextType {
  // Authentication & Login Table State
  authUser: UserAccount | null;
  authLoading: boolean;
  userAccounts: UserAccount[];
  loginWithCredentials: (identifier: string, password: string) => Promise<AuthActionResult>;
  createUserAccountByAdmin: (params: {
    fullName: string;
    username: string;
    password: string;
    role: UserRole;
    className?: string;
    email?: string;
  }) => Promise<AuthActionResult>;
  logout: () => Promise<void>;
  refreshUserAccounts: () => Promise<void>;
  updateUserAccountRole: (userId: string, role: UserRole) => Promise<boolean>;
  toggleUserAccountStatus: (userId: string, isActive: boolean) => Promise<boolean>;
  resetUserPassword: (userId: string, newPassword: string) => Promise<AuthActionResult>;
  deleteUserAccount: (userId: string) => Promise<AuthActionResult>;

  products: Product[];
  students: Student[];
  orders: Order[];
  cart: CartItem[];
  currentRole: UserRole;
  currentStudent: Student;
  mobileActiveTab: 'beranda' | 'menu' | 'dompet' | 'pesanan' | 'notif' | 'profil';
  adminActiveTab: 'dashboard' | 'kasir' | 'kurir' | 'transaksi' | 'stok' | 'siswa' | 'akun';
  viewMode: 'responsive' | 'mobile_preview';

  // Setters & Actions
  setCurrentRole: (role: UserRole) => void;
  setCurrentStudent: (student: Student) => void;
  setMobileActiveTab: (tab: 'beranda' | 'menu' | 'dompet' | 'pesanan' | 'notif' | 'profil') => void;
  setAdminActiveTab: (tab: 'dashboard' | 'kasir' | 'kurir' | 'transaksi' | 'stok' | 'siswa' | 'akun') => void;
  setViewMode: (mode: 'responsive' | 'mobile_preview') => void;

  // Cart
  addToCart: (product: Product, qty?: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotalAmount: number;
  cartTotalItems: number;

  // Product Operations
  addProduct: (product: Omit<Product, 'id' | 'soldCount'>) => Promise<AuthActionResult>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<AuthActionResult>;
  deleteProduct: (id: string) => Promise<AuthActionResult>;
  adjustStock: (id: string, delta: number) => Promise<AuthActionResult>;
  refreshProducts: () => Promise<void>;
  getLowStockProducts: (categoryFilter?: ProductCategory | 'all') => Product[];

  // Student Operations
  addStudent: (student: Omit<Student, 'id' | 'totalSpent' | 'orderCount'>) => void;
  updateStudent: (id: string, updates: Partial<Student>) => void;
  deleteStudent: (id: string) => void;
  topUpStudentBalance: (id: string, amount: number) => void;

  // Order Operations
  createOrder: (params: {
    fulfillmentType: FulfillmentType;
    deliveryLocation?: string;
    deliveryNotes?: string;
    paymentMethod: PaymentMethod;
  }) => Order;
  createOfflineOrder: (params: {
    items: CartItem[];
    buyerName?: string;
    buyerClass?: string;
    studentId?: string;
    paymentMethod: 'cash' | 'qris';
  }) => Order;
  assignCourierBasket: (
    orderId: string,
    courierBasket: string,
    courierName?: string,
    markAsDiantar?: boolean
  ) => void;
  updatePaymentStatus: (orderId: string, status: PaymentStatus) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  refreshOrders: () => Promise<void>;

  // Feedback (Kritik & Saran)
  feedbacks: FeedbackEntry[];
  addFeedback: (params: {
    orderId?: string;
    invoiceNumber?: string;
    category: 'kritik' | 'saran' | 'pujian';
    message: string;
  }) => FeedbackEntry;

  // Top-Up Operations (Isi Saldo)
  topUpRequests: TopUpRequest[];
  pendingTopUpCount: number;
  requestTopUp: (params: {
    studentId: string;
    amount: number;
    method: TopUpMethod;
    notes?: string;
  }) => TopUpRequest;
  approveTopUp: (requestId: string, confirmedBy?: string) => void;
  rejectTopUp: (requestId: string, reason?: string) => void;

  // Profit & Analytics
  profitStats: ProfitStats;

  // Reset Data to Defaults
  resetToDefaults: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  PRODUCTS: 'bizpoint_products_v1',
  STUDENTS: 'bizpoint_students_v1',
  ORDERS: 'bizpoint_orders_v1',
  CURRENT_STUDENT_ID: 'bizpoint_current_student_id_v1',
  TOPUP_REQUESTS: 'bizpoint_topup_requests_v1',
  FEEDBACKS: 'bizpoint_feedbacks_v1',
};

const runDb = async (operation: PromiseLike<{ error: unknown }>) => {
  try {
    const { error } = await operation;
    if (error) {
      console.warn('Supabase sync error:', error);
    }
  } catch (err) {
    console.warn('Supabase request failed:', err);
  }
};

const mapRowToUserAccount = (row: Record<string, unknown>): UserAccount => ({
  id: String(row.id),
  email: String(row.email || ''),
  username: String(row.username || ''),
  fullName: String(row.full_name || ''),
  role: (row.role === 'admin' || row.role === 'kasir' || row.role === 'kurir' || row.role === 'guru' ? row.role : 'siswa') as UserRole,
  studentId: row.student_id ? String(row.student_id) : undefined,
  className: row.class_name ? String(row.class_name) : undefined,
  isActive: row.is_active !== false,
  lastLoginAt: row.last_login_at ? String(row.last_login_at) : undefined,
  createdAt: String(row.created_at || new Date().toISOString()),
});

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Authentication State (session token & user held strictly in React memory, never in localStorage)
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<UserAccount | null>(null);
  const authLoading = false;
  const [userAccounts, setUserAccounts] = useState<UserAccount[]>([]);

  // Products State
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
      return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
    } catch {
      return INITIAL_PRODUCTS;
    }
  });

  // Students State
  const [students, setStudents] = useState<Student[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.STUDENTS);
      return saved ? JSON.parse(saved) : INITIAL_STUDENTS;
    } catch {
      return INITIAL_STUDENTS;
    }
  });

  // Orders State
  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ORDERS);
      return saved ? JSON.parse(saved) : INITIAL_ORDERS;
    } catch {
      return INITIAL_ORDERS;
    }
  });

  // Top-Up Requests State
  const [topUpRequests, setTopUpRequests] = useState<TopUpRequest[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TOPUP_REQUESTS);
      return saved ? JSON.parse(saved) : INITIAL_TOPUP_REQUESTS;
    } catch {
      return INITIAL_TOPUP_REQUESTS;
    }
  });

  // Feedbacks (Kritik & Saran) State
  const [feedbacks, setFeedbacks] = useState<FeedbackEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.FEEDBACKS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Current Role & Active User (verified from authUser, never from localStorage)
  const [currentRole, setCurrentRoleState] = useState<UserRole>('siswa');

  const [currentStudentId, setCurrentStudentId] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.CURRENT_STUDENT_ID) || 'std-1';
    } catch {
      return 'std-1';
    }
  });

  const [cart, setCart] = useState<CartItem[]>([]);
  const [mobileActiveTab, setMobileActiveTab] = useState<'beranda' | 'menu' | 'dompet' | 'pesanan' | 'notif' | 'profil'>('beranda');
  const [adminActiveTab, setAdminActiveTab] = useState<'dashboard' | 'kasir' | 'kurir' | 'transaksi' | 'stok' | 'siswa' | 'akun'>('dashboard');
  const [viewMode, setViewMode] = useState<'responsive' | 'mobile_preview'>('responsive');

  const loadUserAccounts = async (tokenOverride?: string | null) => {
    const client = supabase;
    const token = tokenOverride ?? sessionToken;
    if (!client || !token) return;
    try {
      const { data, error } = await client.rpc('admin_list_user_accounts', {
        p_token: token,
      });
      if (!error && Array.isArray(data)) {
        setUserAccounts(data.map((row) => mapRowToUserAccount(row as Record<string, unknown>)));
      }
    } catch {
      // ignore
    }
  };

  const applyAuthenticatedAccount = (account: UserAccount, token: string) => {
    setSessionToken(token);
    setAuthUser(account);
    setCurrentRoleState(account.role);
    if (account.role === 'kasir') {
      setAdminActiveTab('kasir');
    } else if (account.role === 'admin') {
      setAdminActiveTab('dashboard');
    }

    if (account.role === 'siswa' || account.role === 'guru') {
      setStudents((prev) => {
        const matched = prev.find(
          (s) =>
            (account.studentId && s.id === account.studentId) ||
            s.nis.toLowerCase() === account.username.toLowerCase()
        );
        if (matched) {
          setCurrentStudentId(matched.id);
          return prev;
        }
        const newStudent: Student = {
          id: account.studentId || `std-${account.id.slice(0, 8)}`,
          nis: account.username,
          name: account.fullName,
          className:
            account.className ||
            (account.role === 'guru' ? 'Guru SMKN 46' : 'Siswa'),
          balance: 0,
          phone: '',
          totalSpent: 0,
          orderCount: 0,
        };
        setCurrentStudentId(newStudent.id);
        return [...prev, newStudent];
      });
    }

    if (account.role === 'admin') {
      void loadUserAccounts(token);
    }
  };

  // Hydrate catalog, students, orders, and topup requests from Supabase when authenticated
  useEffect(() => {
    const client = supabase;
    if (!client || !authUser) return;
    let isMounted = true;

    const loadFromSupabase = async () => {
      try {
        const [prodRes, stdRes, ordRes, topupRes, fbRes] = await Promise.all([
          client.from('products').select('*').order('created_at', { ascending: false }).order('id', { ascending: true }),
          client.from('students').select('*').order('id', { ascending: true }),
          client.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }),
          client.from('topup_requests').select('*').order('created_at', { ascending: false }),
          client.from('feedbacks').select('*').order('created_at', { ascending: false }),
        ]);

        if (!isMounted) return;

        if (!prodRes.error && prodRes.data) {
          setProducts(
            prodRes.data.map((row) => ({
              id: row.id,
              code: row.code,
              name: row.name,
              category: (row.category_id || 'makanan') as ProductCategory,
              costPrice: Number(row.cost_price),
              sellingPrice: Number(row.selling_price),
              stock: Number(row.stock),
              minStock: Number(row.min_stock),
              unit: row.unit,
              imageUrl: row.image_url || '/assets/images/canteen_crispy_chicken_1791098537276.jpg',
              description: row.description || '',
              soldCount: Number(row.sold_count || 0),
            }))
          );
        }

        if (!stdRes.error && stdRes.data && stdRes.data.length > 0) {
          const loadedStudents = stdRes.data.map((row) => ({
            id: row.id,
            nis: row.nis,
            name: row.name,
            className: row.class_name,
            balance: Number(row.balance),
            phone: row.phone || '',
            totalSpent: Number(row.total_spent || 0),
            orderCount: Number(row.order_count || 0),
            avatarUrl: row.avatar_url || undefined,
          }));
          setStudents(loadedStudents);

          if (authUser.role === 'siswa' || authUser.role === 'guru') {
            const matched = loadedStudents.find(
              (s) =>
                (authUser.studentId && s.id === authUser.studentId) ||
                s.nis.toLowerCase() === authUser.username.toLowerCase()
            );
            if (matched) setCurrentStudentId(matched.id);
          }
        }

        if (!ordRes.error && ordRes.data && ordRes.data.length > 0) {
          setOrders(
            ordRes.data.map((row) => ({
              id: row.id,
              invoiceNumber: row.invoice_number,
              studentId: row.student_id || '',
              studentName: row.student_name,
              studentClass: row.student_class,
              studentPhone: row.student_phone || '',
              items: Array.isArray(row.order_items)
                ? row.order_items.map((it: Record<string, unknown>) => ({
                    productId: String(it.product_id || ''),
                    productName: String(it.product_name || ''),
                    quantity: Number(it.quantity || 1),
                    unitPrice: Number(it.unit_price || 0),
                    costPrice: Number(it.cost_price || 0),
                    subtotal: Number(it.subtotal || 0),
                  }))
                : [],
              totalAmount: Number(row.total_amount),
              totalCost: Number(row.total_cost),
              totalProfit: Number(row.total_profit),
              deliveryFee:
                row.delivery_fee !== undefined && row.delivery_fee !== null
                  ? Number(row.delivery_fee)
                  : row.fulfillment_type === 'antar'
                  ? DELIVERY_FEE
                  : 0,
              fulfillmentType: row.fulfillment_type as FulfillmentType,
              deliveryLocation: row.delivery_location || undefined,
              deliveryNotes: row.delivery_notes || undefined,
              courierBasket: row.courier_basket || undefined,
              courierName: row.courier_name || undefined,
              orderSource: (row.order_source === 'offline' ? 'offline' : 'online') as 'online' | 'offline',
              paymentMethod: row.payment_method as PaymentMethod,
              paymentStatus: row.payment_status as PaymentStatus,
              orderStatus: row.order_status as OrderStatus,
              createdAt: row.created_at,
              confirmedAt: row.confirmed_at || undefined,
              completedAt: row.completed_at || undefined,
            }))
          );
        }

        if (!topupRes.error && topupRes.data && topupRes.data.length > 0) {
          setTopUpRequests(
            topupRes.data.map((row) => ({
              id: row.id,
              referenceCode: row.reference_code,
              studentId: row.student_id || '',
              studentName: row.student_name,
              studentClass: row.student_class,
              studentNis: row.student_nis,
              amount: Number(row.amount),
              method: row.method as TopUpMethod,
              status: row.status,
              createdAt: row.created_at,
              confirmedAt: row.confirmed_at || undefined,
              confirmedBy: row.confirmed_by || undefined,
              notes: row.notes || undefined,
            }))
          );
        }
        if (!fbRes.error && fbRes.data) {
          setFeedbacks(
            fbRes.data.map((row) => ({
              id: row.id,
              orderId: row.order_id || undefined,
              invoiceNumber: row.invoice_number || undefined,
              studentId: row.student_id || '',
              studentName: row.student_name,
              studentClass: row.student_class,
              category: (row.category || 'saran') as 'kritik' | 'saran' | 'pujian',
              message: row.message,
              createdAt: row.created_at,
            }))
          );
        }
      } catch (err) {
        console.warn('Unable to load initial data from Supabase, using local cache:', err);
      }
    };

    loadFromSupabase();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void refreshProducts();
        void refreshOrders();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    const channel = client
      .channel('bizpoint-products-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products' },
        () => {
          void refreshProducts();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          void refreshOrders();
        }
      )
      .subscribe();

    return () => {
      isMounted = false;
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      void client.removeChannel(channel);
    };
  }, [authUser]);

  // Auth Actions (verified on PostgreSQL via pgcrypto + server session token)
  const loginWithCredentials = async (identifier: string, password: string): Promise<AuthActionResult> => {
    const client = supabase;
    if (!client) {
      return { ok: false, error: 'Konfigurasi Supabase belum tersedia.' };
    }

    const cleanIdentifier = identifier.trim();
    if (!cleanIdentifier || !password) {
      return { ok: false, error: 'Username dan kata sandi wajib diisi.' };
    }

    const { data, error } = await client.rpc('login_with_password', {
      p_identifier: cleanIdentifier,
      p_password: password,
    });

    if (error) {
      const msg = error.message || '';
      if (msg.includes('Could not find the function') || error.code === 'PGRST202') {
        return {
          ok: false,
          error: 'Skema login terbaru belum dijalankan di SQL Editor Supabase. Silakan jalankan skrip SQL terbaru terlebih dahulu.',
        };
      }
      return { ok: false, error: msg || 'Username atau kata sandi salah.' };
    }

    const payload = data as { token?: string; account?: Record<string, unknown> } | null;
    if (!payload?.token || !payload?.account) {
      return { ok: false, error: 'Respon login tidak valid.' };
    }

    const account = mapRowToUserAccount(payload.account);
    applyAuthenticatedAccount(account, payload.token);
    return { ok: true };
  };

  const createUserAccountByAdmin = async ({
    fullName,
    username,
    password,
    role,
    className,
    email,
  }: {
    fullName: string;
    username: string;
    password: string;
    role: UserRole;
    className?: string;
    email?: string;
  }): Promise<AuthActionResult> => {
    const client = supabase;
    if (!client || !sessionToken || authUser?.role !== 'admin') {
      return { ok: false, error: 'Hanya Admin yang dapat membuat akun baru.' };
    }

    const cleanName = fullName.trim();
    const cleanUsername = username.trim();
    const cleanClass = (className || '').trim();
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanName || !cleanUsername || !password) {
      return { ok: false, error: 'Nama lengkap, username, dan kata sandi wajib diisi.' };
    }
    if (role === 'siswa' && !cleanClass) {
      return { ok: false, error: 'Kelas wajib diisi untuk akun Siswa.' };
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Format email tidak valid.' };
    }

    const { data, error } = await client.rpc('admin_create_user_account', {
      p_token: sessionToken,
      p_username: cleanUsername,
      p_password: password,
      p_full_name: cleanName,
      p_role: role,
      p_class_name: cleanClass || null,
      p_email: cleanEmail || null,
    });

    if (error) {
      return { ok: false, error: error.message || 'Gagal membuat akun baru.' };
    }

    if (data && typeof data === 'object') {
      const created = mapRowToUserAccount(data as Record<string, unknown>);
      setUserAccounts((prev) => [created, ...prev]);

      if (created.role === 'siswa' || created.role === 'guru') {
        const newStudent: Student = {
          id: created.studentId || `std-${created.id.slice(0, 8)}`,
          nis: created.username,
          name: created.fullName,
          className:
            created.className ||
            (created.role === 'guru' ? 'Guru SMKN 46' : 'Siswa'),
          balance: 0,
          phone: '',
          totalSpent: 0,
          orderCount: 0,
        };
        setStudents((prev) => {
          if (prev.some((s) => s.id === newStudent.id || s.nis.toLowerCase() === newStudent.nis.toLowerCase())) {
            return prev;
          }
          return [...prev, newStudent];
        });
      }
    }

    return { ok: true };
  };

  const logout = async () => {
    const client = supabase;
    const token = sessionToken;
    setCart([]);
    setSessionToken(null);
    setAuthUser(null);
    setUserAccounts([]);
    setCurrentRoleState('siswa');
    if (client && token) {
      await client.rpc('logout_session', { p_token: token });
    }
  };

  const updateUserAccountRole = async (userId: string, role: UserRole): Promise<boolean> => {
    const client = supabase;
    if (!client || !sessionToken || authUser?.role !== 'admin') return false;
    const { data, error } = await client.rpc('admin_update_user_account', {
      p_token: sessionToken,
      p_user_id: userId,
      p_role: role,
    });
    if (error || !data) return false;
    const updated = mapRowToUserAccount(data as Record<string, unknown>);
    setUserAccounts((prev) => prev.map((acc) => (acc.id === userId ? updated : acc)));
    return true;
  };

  const toggleUserAccountStatus = async (userId: string, isActive: boolean): Promise<boolean> => {
    const client = supabase;
    if (!client || !sessionToken || authUser?.role !== 'admin' || authUser.id === userId) return false;
    const { data, error } = await client.rpc('admin_update_user_account', {
      p_token: sessionToken,
      p_user_id: userId,
      p_is_active: isActive,
    });
    if (error || !data) return false;
    const updated = mapRowToUserAccount(data as Record<string, unknown>);
    setUserAccounts((prev) => prev.map((acc) => (acc.id === userId ? updated : acc)));
    return true;
  };

  const resetUserPassword = async (userId: string, newPassword: string): Promise<AuthActionResult> => {
    const client = supabase;
    if (!client || !sessionToken || authUser?.role !== 'admin') {
      return { ok: false, error: 'Akses ditolak.' };
    }
    if (!newPassword.trim()) {
      return { ok: false, error: 'Kata sandi baru wajib diisi.' };
    }
    const { error } = await client.rpc('admin_update_user_account', {
      p_token: sessionToken,
      p_user_id: userId,
      p_new_password: newPassword,
    });
    if (error) return { ok: false, error: error.message || 'Gagal memperbarui kata sandi.' };
    return { ok: true };
  };

  const deleteUserAccount = async (userId: string): Promise<AuthActionResult> => {
    const client = supabase;
    if (!client || !sessionToken || authUser?.role !== 'admin') {
      return { ok: false, error: 'Akses ditolak.' };
    }
    const { error } = await client.rpc('admin_delete_user_account', {
      p_token: sessionToken,
      p_user_id: userId,
    });
    if (error) return { ok: false, error: error.message || 'Gagal menghapus akun.' };
    setUserAccounts((prev) => prev.filter((acc) => acc.id !== userId));
    return { ok: true };
  };

  // LocalStorage fallback persistence for non-sensitive catalog/cart state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
    } catch (e) {
      console.warn('LocalStorage save failed', e);
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
    } catch (e) {
      console.warn('LocalStorage save failed', e);
    }
  }, [students]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    } catch (e) {
      console.warn('LocalStorage save failed', e);
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.TOPUP_REQUESTS, JSON.stringify(topUpRequests));
    } catch (e) {
      console.warn('LocalStorage save failed', e);
    }
  }, [topUpRequests]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.FEEDBACKS, JSON.stringify(feedbacks));
    } catch (e) {
      console.warn('LocalStorage save failed', e);
    }
  }, [feedbacks]);

  // Only verified Admins can switch preview role; Siswa/Kasir remain locked to their verified role
  const setCurrentRole = (role: UserRole) => {
    if (!authUser) return;
    if (authUser.role !== 'admin') {
      setCurrentRoleState(authUser.role);
      return;
    }
    setCurrentRoleState(role);
  };

  const currentStudent = students.find((s) => s.id === currentStudentId) || students[0] || INITIAL_STUDENTS[0];

  const setCurrentStudent = (student: Student) => {
    if (authUser && authUser.role !== 'admin') return;
    setCurrentStudentId(student.id);
    try {
      localStorage.setItem(STORAGE_KEYS.CURRENT_STUDENT_ID, student.id);
    } catch {
      // ignore
    }
  };

  // Cart operations
  const addToCart = (product: Product, qty: number = 1) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(existing.quantity + qty, product.stock);
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: nextQty } : item
        );
      }
      return [...prev, { product, quantity: Math.min(qty, product.stock) }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => {
        if (item.product.id === productId) {
          const maxAvailable = item.product.stock;
          return { ...item, quantity: Math.min(quantity, maxAvailable) };
        }
        return item;
      })
    );
  };

  const clearCart = () => setCart([]);

  const cartTotalAmount = cart.reduce(
    (sum, item) => sum + item.product.sellingPrice * item.quantity,
    0
  );

  const cartTotalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Product Operations (synced with Supabase products table)
  const refreshProducts = async () => {
    const client = supabase;
    if (!client) return;
    try {
      const { data, error } = await client
        .from('products')
        .select('*')
        .order('created_at', { ascending: false })
        .order('id', { ascending: true });

      if (!error && data) {
        setProducts(
          data.map((row) => ({
            id: row.id,
            code: row.code,
            name: row.name,
            category: (row.category_id || 'makanan') as ProductCategory,
            costPrice: Number(row.cost_price),
            sellingPrice: Number(row.selling_price),
            stock: Number(row.stock),
            minStock: Number(row.min_stock),
            unit: row.unit,
            imageUrl: row.image_url || '/assets/images/canteen_crispy_chicken_1791098537276.jpg',
            description: row.description || '',
            soldCount: Number(row.sold_count || 0),
          }))
        );
      }
    } catch (err) {
      console.warn('Unable to refresh products from Supabase:', err);
    }
  };

  const addProduct = async (prodData: Omit<Product, 'id' | 'soldCount'>): Promise<AuthActionResult> => {
    const newProd: Product = {
      ...prodData,
      code: prodData.code.trim(),
      name: prodData.name.trim(),
      unit: prodData.unit.trim() || 'pcs',
      stock: Math.max(0, Number(prodData.stock) || 0),
      minStock: Math.max(0, Number(prodData.minStock) || 0),
      costPrice: Math.max(0, Number(prodData.costPrice) || 0),
      sellingPrice: Math.max(0, Number(prodData.sellingPrice) || 0),
      id: `prod-${Date.now()}`,
      soldCount: 0,
    };

    if (supabase) {
      const { error } = await supabase.from('products').insert({
        id: newProd.id,
        code: newProd.code,
        name: newProd.name,
        category_id: newProd.category,
        cost_price: newProd.costPrice,
        selling_price: newProd.sellingPrice,
        stock: newProd.stock,
        min_stock: newProd.minStock,
        unit: newProd.unit,
        image_url: newProd.imageUrl,
        description: newProd.description,
        sold_count: 0,
      });

      if (error) {
        const msg = error.code === '23505'
          ? `Kode SKU "${newProd.code}" sudah dipakai barang lain. Gunakan kode SKU berbeda.`
          : error.message || 'Gagal menambahkan barang ke database.';
        return { ok: false, error: msg };
      }
    }

    setProducts((prev) => [newProd, ...prev]);
    return { ok: true };
  };

  const updateProduct = async (id: string, updates: Partial<Product>): Promise<AuthActionResult> => {
    const cleanUpdates: Partial<Product> = {
      ...updates,
      ...(updates.code !== undefined ? { code: updates.code.trim() } : {}),
      ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
      ...(updates.unit !== undefined ? { unit: updates.unit.trim() || 'pcs' } : {}),
      ...(updates.stock !== undefined ? { stock: Math.max(0, Number(updates.stock) || 0) } : {}),
      ...(updates.minStock !== undefined ? { minStock: Math.max(0, Number(updates.minStock) || 0) } : {}),
      ...(updates.costPrice !== undefined ? { costPrice: Math.max(0, Number(updates.costPrice) || 0) } : {}),
      ...(updates.sellingPrice !== undefined ? { sellingPrice: Math.max(0, Number(updates.sellingPrice) || 0) } : {}),
    };

    if (supabase) {
      const dbUpdates: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };
      if (cleanUpdates.code !== undefined) dbUpdates.code = cleanUpdates.code;
      if (cleanUpdates.name !== undefined) dbUpdates.name = cleanUpdates.name;
      if (cleanUpdates.category !== undefined) dbUpdates.category_id = cleanUpdates.category;
      if (cleanUpdates.costPrice !== undefined) dbUpdates.cost_price = cleanUpdates.costPrice;
      if (cleanUpdates.sellingPrice !== undefined) dbUpdates.selling_price = cleanUpdates.sellingPrice;
      if (cleanUpdates.stock !== undefined) dbUpdates.stock = cleanUpdates.stock;
      if (cleanUpdates.minStock !== undefined) dbUpdates.min_stock = cleanUpdates.minStock;
      if (cleanUpdates.unit !== undefined) dbUpdates.unit = cleanUpdates.unit;
      if (cleanUpdates.imageUrl !== undefined) dbUpdates.image_url = cleanUpdates.imageUrl;
      if (cleanUpdates.description !== undefined) dbUpdates.description = cleanUpdates.description;
      if (cleanUpdates.soldCount !== undefined) dbUpdates.sold_count = cleanUpdates.soldCount;

      const { error } = await supabase.from('products').update(dbUpdates).eq('id', id);
      if (error) {
        const msg = error.code === '23505'
          ? `Kode SKU "${cleanUpdates.code}" sudah dipakai barang lain.`
          : error.message || 'Gagal memperbarui barang di database.';
        return { ok: false, error: msg };
      }
    }

    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...cleanUpdates } : p))
    );
    return { ok: true };
  };

  const deleteProduct = async (id: string): Promise<AuthActionResult> => {
    if (supabase) {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) {
        return { ok: false, error: error.message || 'Gagal menghapus barang dari database.' };
      }
    }

    setProducts((prev) => prev.filter((p) => p.id !== id));
    setCart((prev) => prev.filter((item) => item.product.id !== id));
    return { ok: true };
  };

  const adjustStock = async (id: string, delta: number): Promise<AuthActionResult> => {
    const target = products.find((p) => p.id === id);
    const nextStock = target ? Math.max(0, target.stock + delta) : 0;

    setProducts((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          return { ...p, stock: Math.max(0, p.stock + delta) };
        }
        return p;
      })
    );

    if (supabase && target) {
      const { error } = await supabase
        .from('products')
        .update({ stock: nextStock, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) {
        setProducts((prev) =>
          prev.map((p) => (p.id === id ? { ...p, stock: target.stock } : p))
        );
        return { ok: false, error: error.message || 'Gagal memperbarui stok di database.' };
      }
    }

    return { ok: true };
  };

  const getLowStockProducts = (categoryFilter: ProductCategory | 'all' = 'all') => {
    return products.filter((p) => {
      const isLow = p.stock <= p.minStock;
      if (categoryFilter === 'all') return isLow;
      return isLow && p.category === categoryFilter;
    });
  };

  // Student Operations
  const addStudent = (studentData: Omit<Student, 'id' | 'totalSpent' | 'orderCount'>) => {
    const newStudent: Student = {
      ...studentData,
      id: `std-${Date.now()}`,
      totalSpent: 0,
      orderCount: 0,
    };
    setStudents((prev) => [...prev, newStudent]);

    if (supabase) {
      void runDb(
        supabase.from('students').insert({
          id: newStudent.id,
          nis: newStudent.nis,
          name: newStudent.name,
          class_name: newStudent.className,
          balance: newStudent.balance,
          phone: newStudent.phone,
          total_spent: 0,
          order_count: 0,
        })
      );
    }
  };

  const updateStudent = (id: string, updates: Partial<Student>) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
    );

    if (supabase) {
      const dbUpdates: Record<string, unknown> = {};
      if (updates.nis !== undefined) dbUpdates.nis = updates.nis;
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.className !== undefined) dbUpdates.class_name = updates.className;
      if (updates.balance !== undefined) dbUpdates.balance = updates.balance;
      if (updates.phone !== undefined) dbUpdates.phone = updates.phone;
      if (updates.totalSpent !== undefined) dbUpdates.total_spent = updates.totalSpent;
      if (updates.orderCount !== undefined) dbUpdates.order_count = updates.orderCount;

      if (Object.keys(dbUpdates).length > 0) {
        void runDb(supabase.from('students').update(dbUpdates).eq('id', id));
      }
    }
  };

  const deleteStudent = (id: string) => {
    setStudents((prev) => prev.filter((s) => s.id !== id));

    if (supabase) {
      void runDb(supabase.from('students').delete().eq('id', id));
    }
  };

  const topUpStudentBalance = (id: string, amount: number) => {
    if (amount <= 0) return;
    const target = students.find((s) => s.id === id);
    const nextBalance = target ? target.balance + amount : amount;

    setStudents((prev) =>
      prev.map((s) => {
        if (s.id === id) {
          return { ...s, balance: s.balance + amount };
        }
        return s;
      })
    );

    if (supabase && target) {
      void runDb(supabase.from('students').update({ balance: nextBalance }).eq('id', id));
    }
  };

  // Top-Up Request & Approval Operations
  const requestTopUp = ({
    studentId,
    amount,
    method,
    notes,
  }: {
    studentId: string;
    amount: number;
    method: TopUpMethod;
    notes?: string;
  }): TopUpRequest => {
    const targetStudent = students.find((s) => s.id === studentId) || currentStudent;
    const now = new Date();
    const refCode = `TOPUP-${now.getFullYear().toString().slice(-2)}${(now.getMonth() + 1).toString().padStart(2, '0')}-${Math.floor(100 + Math.random() * 900)}`;

    const newRequest: TopUpRequest = {
      id: `topup-${Date.now()}`,
      referenceCode: refCode,
      studentId: targetStudent.id,
      studentName: targetStudent.name,
      studentClass: targetStudent.className,
      studentNis: targetStudent.nis,
      amount,
      method,
      status: 'menunggu_konfirmasi',
      createdAt: now.toISOString(),
      notes: notes || (method === 'kasir' ? 'Setor tunai di kasir' : 'Transfer QRIS'),
    };

    setTopUpRequests((prev) => [newRequest, ...prev]);

    if (supabase) {
      void runDb(
        supabase.from('topup_requests').insert({
          id: newRequest.id,
          reference_code: newRequest.referenceCode,
          student_id: newRequest.studentId,
          student_name: newRequest.studentName,
          student_class: newRequest.studentClass,
          student_nis: newRequest.studentNis,
          amount: newRequest.amount,
          method: newRequest.method,
          status: newRequest.status,
          created_at: newRequest.createdAt,
          notes: newRequest.notes,
        })
      );
    }

    return newRequest;
  };

  const approveTopUp = (requestId: string, confirmedBy?: string) => {
    const req = topUpRequests.find((r) => r.id === requestId);
    if (!req || req.status === 'disetujui') return;

    const confirmedAt = new Date().toISOString();
    const approver = confirmedBy || authUser?.fullName || 'Kasir BizPoint';

    topUpStudentBalance(req.studentId, req.amount);

    setTopUpRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'disetujui',
              confirmedAt,
              confirmedBy: approver,
            }
          : r
      )
    );

    if (supabase) {
      void runDb(
        supabase
          .from('topup_requests')
          .update({
            status: 'disetujui',
            confirmed_at: confirmedAt,
            confirmed_by: approver,
          })
          .eq('id', requestId)
      );
    }
  };

  const rejectTopUp = (requestId: string, reason?: string) => {
    const req = topUpRequests.find((r) => r.id === requestId);
    const confirmedAt = new Date().toISOString();
    const updatedNotes = req
      ? reason
        ? `${req.notes ? req.notes + ' · ' : ''}Ditolak: ${reason}`
        : req.notes
      : undefined;

    setTopUpRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'ditolak',
              notes: reason ? `${r.notes ? r.notes + ' · ' : ''}Ditolak: ${reason}` : r.notes,
              confirmedAt,
            }
          : r
      )
    );

    if (supabase) {
      void runDb(
        supabase
          .from('topup_requests')
          .update({
            status: 'ditolak',
            notes: updatedNotes,
            confirmed_at: confirmedAt,
          })
          .eq('id', requestId)
      );
    }
  };

  const pendingTopUpCount = topUpRequests.filter(
    (r) => r.status === 'menunggu_konfirmasi'
  ).length;

  const refreshOrders = async () => {
    const client = supabase;
    if (!client) return;
    try {
      const { data, error } = await client
        .from('orders')
        .select('*, order_items(*)')
        .order('created_at', { ascending: false });
      if (!error && data && data.length > 0) {
        setOrders(
          data.map((row) => ({
            id: row.id,
            invoiceNumber: row.invoice_number,
            studentId: row.student_id || '',
            studentName: row.student_name,
            studentClass: row.student_class,
            studentPhone: row.student_phone || '',
            items: Array.isArray(row.order_items)
              ? row.order_items.map((it: Record<string, unknown>) => ({
                  productId: String(it.product_id || ''),
                  productName: String(it.product_name || ''),
                  quantity: Number(it.quantity || 1),
                  unitPrice: Number(it.unit_price || 0),
                  costPrice: Number(it.cost_price || 0),
                  subtotal: Number(it.subtotal || 0),
                }))
              : [],
            totalAmount: Number(row.total_amount),
            totalCost: Number(row.total_cost),
            totalProfit: Number(row.total_profit),
            deliveryFee:
              row.delivery_fee !== undefined && row.delivery_fee !== null
                ? Number(row.delivery_fee)
                : row.fulfillment_type === 'antar'
                ? DELIVERY_FEE
                : 0,
            fulfillmentType: row.fulfillment_type as FulfillmentType,
            deliveryLocation: row.delivery_location || undefined,
            deliveryNotes: row.delivery_notes || undefined,
            courierBasket: row.courier_basket || undefined,
            courierName: row.courier_name || undefined,
            orderSource: (row.order_source === 'offline' ? 'offline' : 'online') as 'online' | 'offline',
            paymentMethod: row.payment_method as PaymentMethod,
            paymentStatus: row.payment_status as PaymentStatus,
            orderStatus: row.order_status as OrderStatus,
            createdAt: row.created_at,
            confirmedAt: row.confirmed_at || undefined,
            completedAt: row.completed_at || undefined,
          }))
        );
      }
    } catch (err) {
      console.warn('Unable to refresh orders from Supabase:', err);
    }
  };

  // Order Operations
  const createOrder = ({
    fulfillmentType,
    deliveryLocation,
    deliveryNotes,
    paymentMethod,
  }: {
    fulfillmentType: FulfillmentType;
    deliveryLocation?: string;
    deliveryNotes?: string;
    paymentMethod: PaymentMethod;
  }): Order => {
    if (fulfillmentType === 'antar' && paymentMethod === 'cash') {
      throw new Error('Pesanan diantar ke kelas tidak bisa bayar tunai di kasir. Gunakan QRIS atau BizPay.');
    }

    const timestamp = new Date();
    const dateStr = timestamp.toISOString().slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const invoiceNumber = `BP-${dateStr}-${randomSuffix}`;

    const orderItems = cart.map((item) => ({
      productId: item.product.id,
      productName: item.product.name,
      quantity: item.quantity,
      unitPrice: item.product.sellingPrice,
      costPrice: item.product.costPrice,
      subtotal: item.product.sellingPrice * item.quantity,
    }));

    const itemsSubtotal = orderItems.reduce((acc, it) => acc + it.subtotal, 0);
    const deliveryFee = fulfillmentType === 'antar' ? DELIVERY_FEE : 0;
    const totalAmount = itemsSubtotal + deliveryFee;
    const totalCost = orderItems.reduce((acc, it) => acc + it.costPrice * it.quantity, 0);
    const totalProfit = itemsSubtotal - totalCost;

    const cartSnapshot = [...cart];

    setProducts((prev) =>
      prev.map((prod) => {
        const cartMatch = cartSnapshot.find((c) => c.product.id === prod.id);
        if (cartMatch) {
          return {
            ...prod,
            stock: Math.max(0, prod.stock - cartMatch.quantity),
            soldCount: prod.soldCount + cartMatch.quantity,
          };
        }
        return prod;
      })
    );

    const nextStudentBalance =
      paymentMethod === 'saldo'
        ? Math.max(0, currentStudent.balance - totalAmount)
        : currentStudent.balance;
    const nextTotalSpent = currentStudent.totalSpent + totalAmount;
    const nextOrderCount = currentStudent.orderCount + 1;

    setStudents((prev) =>
      prev.map((s) => {
        if (s.id === currentStudent.id) {
          return {
            ...s,
            balance: nextStudentBalance,
            totalSpent: nextTotalSpent,
            orderCount: nextOrderCount,
          };
        }
        return s;
      })
    );

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      invoiceNumber,
      studentId: currentStudent.id,
      studentName: currentStudent.name,
      studentClass: currentStudent.className,
      studentPhone: currentStudent.phone,
      items: orderItems,
      deliveryFee,
      totalAmount,
      totalCost,
      totalProfit,
      fulfillmentType,
      deliveryLocation:
        fulfillmentType === 'antar'
          ? deliveryLocation || `Ruang Kelas ${currentStudent.className}`
          : 'Counter BizPoint SMKN 46 Jakarta',
      deliveryNotes,
      orderSource: 'online',
      paymentMethod,
      paymentStatus: paymentMethod === 'saldo' ? 'lunas' : paymentMethod === 'qris' ? 'menunggu_konfirmasi' : 'belum_bayar',
      orderStatus: 'pending',
      createdAt: timestamp.toISOString(),
    };

    setOrders((prev) => [newOrder, ...prev]);
    clearCart();

    if (supabase) {
      const dbClient = supabase;
      void (async () => {
        const basePayload = {
          id: newOrder.id,
          invoice_number: newOrder.invoiceNumber,
          student_id: newOrder.studentId,
          student_name: newOrder.studentName,
          student_class: newOrder.studentClass,
          student_phone: newOrder.studentPhone,
          total_amount: newOrder.totalAmount,
          total_cost: newOrder.totalCost,
          total_profit: newOrder.totalProfit,
          fulfillment_type: newOrder.fulfillmentType,
          delivery_location: newOrder.deliveryLocation,
          delivery_notes: newOrder.deliveryNotes || null,
          payment_method: newOrder.paymentMethod,
          payment_status: newOrder.paymentStatus,
          order_status: newOrder.orderStatus,
          created_at: newOrder.createdAt,
        };

        const { error: fullInsertErr } = await dbClient.from('orders').insert({
          ...basePayload,
          delivery_fee: deliveryFee,
          order_source: 'online',
        });

        if (fullInsertErr) {
          await runDb(dbClient.from('orders').insert(basePayload));
        }

        if (orderItems.length > 0) {
          await runDb(
            dbClient.from('order_items').insert(
              orderItems.map((it, idx) => ({
                id: `item-${newOrder.id}-${idx + 1}`,
                order_id: newOrder.id,
                product_id: it.productId,
                product_name: it.productName,
                quantity: it.quantity,
                unit_price: it.unitPrice,
                cost_price: it.costPrice,
                subtotal: it.subtotal,
              }))
            )
          );
        }

        for (const c of cartSnapshot) {
          await runDb(
            dbClient
              .from('products')
              .update({
                stock: Math.max(0, c.product.stock - c.quantity),
                sold_count: c.product.soldCount + c.quantity,
              })
              .eq('id', c.product.id)
          );
        }

        await runDb(
          dbClient
            .from('students')
            .update({
              balance: nextStudentBalance,
              total_spent: nextTotalSpent,
              order_count: nextOrderCount,
            })
            .eq('id', currentStudent.id)
        );
      })();
    }

    return newOrder;
  };

  const createOfflineOrder = ({
    items,
    buyerName,
    buyerClass,
    studentId,
    paymentMethod,
  }: {
    items: CartItem[];
    buyerName?: string;
    buyerClass?: string;
    studentId?: string;
    paymentMethod: 'cash' | 'qris';
  }): Order => {
    if (items.length === 0) {
      throw new Error('Pilih minimal 1 barang untuk transaksi offline.');
    }

    const timestamp = new Date();
    const dateStr = timestamp.toISOString().slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const invoiceNumber = `OFF-${dateStr}-${randomSuffix}`;

    const linkedStudent = studentId ? students.find((s) => s.id === studentId) : undefined;
    const finalName = linkedStudent?.name || buyerName?.trim() || 'Pembeli Offline (Kasir)';
    const finalClass = linkedStudent?.className || buyerClass?.trim() || 'Walk-in Counter';

    const orderItems = items.map((item) => ({
      productId: item.product.id,
      productName: item.product.name,
      quantity: item.quantity,
      unitPrice: item.product.sellingPrice,
      costPrice: item.product.costPrice,
      subtotal: item.product.sellingPrice * item.quantity,
    }));

    const totalAmount = orderItems.reduce((acc, it) => acc + it.subtotal, 0);
    const totalCost = orderItems.reduce((acc, it) => acc + it.costPrice * it.quantity, 0);
    const totalProfit = totalAmount - totalCost;
    const nowIso = timestamp.toISOString();

    setProducts((prev) =>
      prev.map((prod) => {
        const match = items.find((c) => c.product.id === prod.id);
        if (match) {
          return {
            ...prod,
            stock: Math.max(0, prod.stock - match.quantity),
            soldCount: prod.soldCount + match.quantity,
          };
        }
        return prod;
      })
    );

    if (linkedStudent) {
      setStudents((prev) =>
        prev.map((s) =>
          s.id === linkedStudent.id
            ? {
                ...s,
                totalSpent: s.totalSpent + totalAmount,
                orderCount: s.orderCount + 1,
              }
            : s
        )
      );
    }

    const newOrder: Order = {
      id: `ord-off-${Date.now()}`,
      invoiceNumber,
      studentId: linkedStudent?.id || '',
      studentName: finalName,
      studentClass: finalClass,
      studentPhone: linkedStudent?.phone || '-',
      items: orderItems,
      deliveryFee: 0,
      totalAmount,
      totalCost,
      totalProfit,
      fulfillmentType: 'ambil',
      deliveryLocation: 'Transaksi Langsung di Kasir (Offline)',
      orderSource: 'offline',
      paymentMethod,
      paymentStatus: 'lunas',
      orderStatus: 'selesai',
      createdAt: nowIso,
      confirmedAt: nowIso,
      completedAt: nowIso,
    };

    setOrders((prev) => [newOrder, ...prev]);

    if (supabase) {
      const dbClient = supabase;
      void (async () => {
        const basePayload = {
          id: newOrder.id,
          invoice_number: newOrder.invoiceNumber,
          student_id: linkedStudent?.id || null,
          student_name: newOrder.studentName,
          student_class: newOrder.studentClass,
          student_phone: newOrder.studentPhone,
          total_amount: newOrder.totalAmount,
          total_cost: newOrder.totalCost,
          total_profit: newOrder.totalProfit,
          fulfillment_type: newOrder.fulfillmentType,
          delivery_location: newOrder.deliveryLocation,
          delivery_notes: null,
          payment_method: newOrder.paymentMethod,
          payment_status: newOrder.paymentStatus,
          order_status: newOrder.orderStatus,
          confirmed_at: nowIso,
          completed_at: nowIso,
          created_at: nowIso,
        };

        const { error: fullInsertErr } = await dbClient.from('orders').insert({
          ...basePayload,
          delivery_fee: 0,
          order_source: 'offline',
        });

        if (fullInsertErr) {
          await runDb(dbClient.from('orders').insert(basePayload));
        }

        await runDb(
          dbClient.from('order_items').insert(
            orderItems.map((it, idx) => ({
              id: `item-${newOrder.id}-${idx + 1}`,
              order_id: newOrder.id,
              product_id: it.productId,
              product_name: it.productName,
              quantity: it.quantity,
              unit_price: it.unitPrice,
              cost_price: it.costPrice,
              subtotal: it.subtotal,
            }))
          )
        );

        for (const c of items) {
          await runDb(
            dbClient
              .from('products')
              .update({
                stock: Math.max(0, c.product.stock - c.quantity),
                sold_count: c.product.soldCount + c.quantity,
              })
              .eq('id', c.product.id)
          );
        }

        if (linkedStudent) {
          await runDb(
            dbClient
              .from('students')
              .update({
                total_spent: linkedStudent.totalSpent + totalAmount,
                order_count: linkedStudent.orderCount + 1,
              })
              .eq('id', linkedStudent.id)
          );
        }
      })();
    }

    return newOrder;
  };

  const assignCourierBasket = (
    orderId: string,
    courierBasket: string,
    courierName?: string,
    markAsDiantar: boolean = false
  ) => {
    const cleanBasket = courierBasket.trim();
    const cleanCourier = courierName?.trim() || undefined;
    const targetOrder = orders.find((o) => o.id === orderId);
    const nextOrderStatus: OrderStatus | undefined =
      markAsDiantar
        ? 'diantar'
        : targetOrder?.orderStatus === 'pending'
        ? 'diproses'
        : targetOrder?.orderStatus;

    setOrders((prev) =>
      prev.map((order) => {
        if (order.id === orderId) {
          return {
            ...order,
            courierBasket: cleanBasket || undefined,
            courierName: cleanCourier ?? order.courierName,
            orderStatus: nextOrderStatus || order.orderStatus,
          };
        }
        return order;
      })
    );

    if (supabase) {
      void (async () => {
        const updatePayload: Record<string, unknown> = {
          courier_basket: cleanBasket || null,
          ...(cleanCourier !== undefined ? { courier_name: cleanCourier } : {}),
          ...(nextOrderStatus ? { order_status: nextOrderStatus } : {}),
        };
        const { error } = await supabase.from('orders').update(updatePayload).eq('id', orderId);
        if (error && nextOrderStatus) {
          await runDb(
            supabase.from('orders').update({ order_status: nextOrderStatus }).eq('id', orderId)
          );
        }
      })();
    }
  };

  const updatePaymentStatus = (orderId: string, status: PaymentStatus) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    const isNowLunas = status === 'lunas';
    const nextConfirmedAt = isNowLunas ? new Date().toISOString() : targetOrder?.confirmedAt;
    const nextOrderStatus =
      targetOrder && isNowLunas && targetOrder.orderStatus === 'pending'
        ? 'diproses'
        : targetOrder?.orderStatus;

    setOrders((prev) =>
      prev.map((order) => {
        if (order.id === orderId) {
          return {
            ...order,
            paymentStatus: status,
            confirmedAt: isNowLunas ? nextConfirmedAt : order.confirmedAt,
            orderStatus:
              isNowLunas && order.orderStatus === 'pending' ? 'diproses' : order.orderStatus,
          };
        }
        return order;
      })
    );

    if (supabase) {
      void runDb(
        supabase
          .from('orders')
          .update({
            payment_status: status,
            confirmed_at: nextConfirmedAt || null,
            ...(nextOrderStatus ? { order_status: nextOrderStatus } : {}),
          })
          .eq('id', orderId)
      );
    }
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    const nextCompletedAt = status === 'selesai' ? new Date().toISOString() : targetOrder?.completedAt;

    setOrders((prev) =>
      prev.map((order) => {
        if (order.id === orderId) {
          return {
            ...order,
            orderStatus: status,
            completedAt: status === 'selesai' ? nextCompletedAt : order.completedAt,
          };
        }
        return order;
      })
    );

    if (supabase) {
      void runDb(
        supabase
          .from('orders')
          .update({
            order_status: status,
            completed_at: nextCompletedAt || null,
          })
          .eq('id', orderId)
      );
    }
  };

  const addFeedback = ({
    orderId,
    invoiceNumber,
    category,
    message,
  }: {
    orderId?: string;
    invoiceNumber?: string;
    category: 'kritik' | 'saran' | 'pujian';
    message: string;
  }): FeedbackEntry => {
    const entry: FeedbackEntry = {
      id: `fb-${Date.now()}`,
      orderId,
      invoiceNumber,
      studentId: currentStudent.id,
      studentName: currentStudent.name,
      studentClass: currentStudent.className,
      category,
      message: message.trim(),
      createdAt: new Date().toISOString(),
    };

    setFeedbacks((prev) => [entry, ...prev]);

    if (supabase) {
      void runDb(
        supabase.from('feedbacks').insert({
          id: entry.id,
          order_id: entry.orderId || null,
          invoice_number: entry.invoiceNumber || null,
          student_id: entry.studentId,
          student_name: entry.studentName,
          student_class: entry.studentClass,
          category: entry.category,
          message: entry.message,
          created_at: entry.createdAt,
        })
      );
    }

    return entry;
  };

  // Reset to initial mock data
  const resetToDefaults = () => {
    setProducts(INITIAL_PRODUCTS);
    setStudents(INITIAL_STUDENTS);
    setOrders(INITIAL_ORDERS);
    setTopUpRequests(INITIAL_TOPUP_REQUESTS);
    setFeedbacks([]);
    setCart([]);
    try {
      localStorage.removeItem(STORAGE_KEYS.PRODUCTS);
      localStorage.removeItem(STORAGE_KEYS.STUDENTS);
      localStorage.removeItem(STORAGE_KEYS.ORDERS);
      localStorage.removeItem(STORAGE_KEYS.TOPUP_REQUESTS);
      localStorage.removeItem(STORAGE_KEYS.FEEDBACKS);
    } catch {}
  };

  // Calculate profit and analytics
  const profitStats: ProfitStats = (() => {
    const paidOrders = orders.filter((o) => o.paymentStatus === 'lunas');
    const totalRevenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const totalCost = paidOrders.reduce((sum, o) => sum + o.totalCost, 0);
    const totalProfit = totalRevenue - totalCost;
    const profitMarginPercent = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

    const paidOrdersCount = paidOrders.length;
    const pendingPaymentCount = orders.filter((o) => o.paymentStatus !== 'lunas').length;

    const days = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Hari Ini'];
    const mockMultipliers = [0.65, 0.8, 1.1, 0.95, 1.3, 0.7, 1.0];
    const baseDailyRev = Math.max(120000, Math.round(totalRevenue / 3.5));

    const dailyTrend = days.map((day, idx) => {
      const mult = mockMultipliers[idx];
      const rev = idx === 6 ? totalRevenue : Math.round(baseDailyRev * mult);
      const cost = Math.round(rev * 0.55);
      const prof = rev - cost;
      return {
        day,
        revenue: rev,
        cost,
        profit: prof,
      };
    });

    const categoryLabels: Record<ProductCategory, string> = {
      makanan: 'Makanan & Snack',
      minuman: 'Minuman Segar',
      atk: 'Alat Tulis & Buku',
      seragam: 'Seragam & Atribut',
      merchandise: 'Merchandise',
      jasa: 'Cetak & Fotokopi',
    };

    const categoryRevenue = (Object.keys(categoryLabels) as ProductCategory[])
      .map((cat) => {
        const itemsInCat = products.filter((p) => p.category === cat);
        const amount = itemsInCat.reduce((sum, p) => sum + p.soldCount * p.sellingPrice, 0);
        const itemCount = itemsInCat.reduce((sum, p) => sum + p.soldCount, 0);
        return {
          category: cat,
          label: categoryLabels[cat],
          amount,
          itemCount,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    const topSellingProducts = [...products]
      .sort((a, b) => b.soldCount - a.soldCount)
      .slice(0, 6)
      .map((product) => {
        const revenue = product.soldCount * product.sellingPrice;
        const profit = product.soldCount * (product.sellingPrice - product.costPrice);
        return {
          product,
          soldCount: product.soldCount,
          revenue,
          profit,
        };
      });

    return {
      totalRevenue,
      totalCost,
      totalProfit,
      profitMarginPercent,
      totalOrders: orders.length,
      paidOrdersCount,
      pendingPaymentCount,
      dailyTrend,
      categoryRevenue,
      topSellingProducts,
    };
  })();

  return (
    <AppContext.Provider
      value={{
        authUser,
        authLoading,
        userAccounts,
        loginWithCredentials,
        createUserAccountByAdmin,
        logout,
        refreshUserAccounts: () => loadUserAccounts(),
        updateUserAccountRole,
        toggleUserAccountStatus,
        resetUserPassword,
        deleteUserAccount,
        products,
        students,
        orders,
        cart,
        currentRole,
        currentStudent,
        mobileActiveTab,
        adminActiveTab,
        viewMode,
        setCurrentRole,
        setCurrentStudent,
        setMobileActiveTab,
        setAdminActiveTab,
        setViewMode,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        cartTotalAmount,
        cartTotalItems,
        addProduct,
        updateProduct,
        deleteProduct,
        adjustStock,
        refreshProducts,
        getLowStockProducts,
        addStudent,
        updateStudent,
        deleteStudent,
        topUpStudentBalance,
        topUpRequests,
        pendingTopUpCount,
        requestTopUp,
        approveTopUp,
        rejectTopUp,
        createOrder,
        createOfflineOrder,
        assignCourierBasket,
        updatePaymentStatus,
        updateOrderStatus,
        refreshOrders,
        feedbacks,
        addFeedback,
        profitStats,
        resetToDefaults,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
