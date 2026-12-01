export type ProductCategory = 'makanan' | 'minuman' | 'atk' | 'seragam' | 'merchandise' | 'jasa';

export interface Product {
  id: string;
  code: string;
  name: string;
  category: ProductCategory;
  costPrice: number;    // Harga Modal / Beli
  sellingPrice: number; // Harga Jual
  stock: number;        // Stok Saat Ini
  minStock: number;     // Batas Kritis / Minimal Stok
  unit: string;         // pcs, bungkus, botol, lembar, dll
  imageUrl: string;
  description: string;
  soldCount: number;    // Untuk kalkulasi produk paling laku
}

export interface Student {
  id: string;
  nis: string;
  name: string;
  className: string;
  balance: number;
  phone: string;
  totalSpent: number;
  orderCount: number;
  avatarUrl?: string;
}

export type FulfillmentType = 'ambil' | 'antar';
export type PaymentMethod = 'cash' | 'qris' | 'saldo';
export type PaymentStatus = 'belum_bayar' | 'menunggu_konfirmasi' | 'lunas';
export type OrderStatus = 'pending' | 'diproses' | 'siap_diambil' | 'diantar' | 'selesai' | 'dibatalkan';

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  subtotal: number;
}

export interface Order {
  id: string;
  invoiceNumber: string;
  studentId: string;
  studentName: string;
  studentClass: string;
  studentPhone: string;
  items: OrderItem[];
  deliveryFee?: number;      // Ongkir Rp 1.000 untuk kurir saat fulfillmentType === 'antar'
  totalAmount: number;
  totalCost: number;
  totalProfit: number;
  fulfillmentType: FulfillmentType;
  deliveryLocation?: string; // Ruang kelas / laboratorium / ruang guru
  deliveryNotes?: string;
  courierBasket?: string;    // Label keranjang pengantaran dari kasir (mis. Keranjang 1)
  courierName?: string;      // Nama kurir yang mengantar
  orderSource?: 'online' | 'offline'; // Pesanan online siswa vs kasir offline
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  createdAt: string;
  confirmedAt?: string;
  completedAt?: string;
}

export type UserRole = 'admin' | 'kasir' | 'kurir' | 'guru' | 'siswa';

export interface UserSession {
  role: UserRole;
  name: string;
  title: string;
  studentId?: string;
}

export type TopUpMethod = 'kasir' | 'qris';
export type TopUpStatus = 'menunggu_konfirmasi' | 'disetujui' | 'ditolak';

export interface TopUpRequest {
  id: string;
  referenceCode: string;
  studentId: string;
  studentName: string;
  studentClass: string;
  studentNis: string;
  amount: number;
  method: TopUpMethod;
  status: TopUpStatus;
  createdAt: string;
  confirmedAt?: string;
  confirmedBy?: string;
  notes?: string;
}

export interface UserAccount {
  id: string;
  email: string;
  username: string;
  fullName: string;
  role: UserRole;
  studentId?: string;
  className?: string;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export interface FeedbackEntry {
  id: string;
  orderId?: string;
  invoiceNumber?: string;
  studentId: string;
  studentName: string;
  studentClass: string;
  category: 'kritik' | 'saran' | 'pujian';
  message: string;
  createdAt: string;
}
