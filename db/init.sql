-- =========================================================
-- BIZPOINT - SCHOOL BUSINESS CENTER DATABASE SCHEMA
-- Target Database: PostgreSQL 14+ / 15
-- =========================================================

-- Enable UUID extension if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Table: Categories (Kategori Barang)
CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Table: Students (Data Siswa)
CREATE TABLE IF NOT EXISTS students (
    id VARCHAR(50) PRIMARY KEY,
    nis VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    class_name VARCHAR(50) NOT NULL,
    balance NUMERIC(12, 2) DEFAULT 0.00,
    phone VARCHAR(30),
    total_spent NUMERIC(12, 2) DEFAULT 0.00,
    order_count INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Table: Products (Inventaris & Stok Barang)
CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(50) PRIMARY KEY,
    code VARCHAR(30) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    category_id VARCHAR(50) REFERENCES categories(id) ON DELETE SET NULL,
    cost_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,    -- Harga Pokok / Modal
    selling_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00, -- Harga Jual ke Siswa/Guru
    stock INT NOT NULL DEFAULT 0,                       -- Stok saat ini
    min_stock INT NOT NULL DEFAULT 5,                   -- Ambang batas notifikasi stok menipis
    unit VARCHAR(30) NOT NULL DEFAULT 'pcs',            -- Satuan (pcs, porsi, cup, buku)
    image_url TEXT,
    description TEXT,
    sold_count INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Table: Orders (Transaksi & Pemesanan)
CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(50) PRIMARY KEY,
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    student_id VARCHAR(50) REFERENCES students(id) ON DELETE SET NULL,
    student_name VARCHAR(150) NOT NULL,
    student_class VARCHAR(50) NOT NULL,
    student_phone VARCHAR(30),
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_cost NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_profit NUMERIC(12, 2) NOT NULL DEFAULT 0.00, -- Laba Kotor = Total Jual - Total Modal
    fulfillment_type VARCHAR(20) NOT NULL,            -- 'ambil' (Ambil di Tempat) OR 'antar' (Diantar ke Kelas)
    delivery_location VARCHAR(255),                   -- Ruang kelas / laboratorium / ruang guru
    delivery_notes TEXT,
    payment_method VARCHAR(30) NOT NULL,              -- 'cash', 'qris', 'saldo'
    payment_status VARCHAR(30) NOT NULL,              -- 'belum_bayar', 'menunggu_konfirmasi', 'lunas'
    order_status VARCHAR(30) NOT NULL,                -- 'pending', 'diproses', 'siap_diambil', 'diantar', 'selesai', 'dibatalkan'
    confirmed_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Table: Order Items (Detail Item Transaksi)
CREATE TABLE IF NOT EXISTS order_items (
    id VARCHAR(50) PRIMARY KEY,
    order_id VARCHAR(50) REFERENCES orders(id) ON DELETE CASCADE,
    product_id VARCHAR(50) REFERENCES products(id) ON DELETE SET NULL,
    product_name VARCHAR(200) NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    cost_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0.00
);

-- 6. Table: Stock Logs (Pencatatan Audit Stok)
CREATE TABLE IF NOT EXISTS stock_logs (
    id VARCHAR(50) PRIMARY KEY,
    product_id VARCHAR(50) REFERENCES products(id) ON DELETE CASCADE,
    change_type VARCHAR(30) NOT NULL, -- 'sale', 'restock', 'adjustment', 'initial'
    quantity INT NOT NULL,
    previous_stock INT NOT NULL,
    new_stock INT NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- =========================================================
-- INDEXES FOR HIGH-SPEED LOOKUP
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_stock ON products(stock);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_students_nis ON students(nis);

-- =========================================================
-- SEED INITIAL DATA
-- =========================================================

-- Categories
INSERT INTO categories (id, name, description) VALUES
('makanan', 'Makanan & Snack', 'Makanan ringan, roti bakar, kue basah buatan siswa & mitra'),
('minuman', 'Minuman Segar', 'Es teh jumbo, susu, kopi gula aren, air mineral'),
('atk', 'Alat Tulis & Buku', 'Buku tulis, pulpen ujian, tipe-x, pensil 2B'),
('seragam', 'Seragam & Atribut', 'Badge nama bordir, dasi, ikat pinggang, kaos kaki resmi'),
('merchandise', 'Merchandise Sekolah', 'Tote bag kanvas, lanyard ID card, tumbler sekolah'),
('jasa', 'Cetak & Fotokopi', 'Jasa print tugas makalah warna dan fotokopi lembar materi')
ON CONFLICT (id) DO NOTHING;

-- Students
INSERT INTO students (id, nis, name, class_name, balance, phone, total_spent, order_count) VALUES
('std-1', '20241001', 'Budi Santoso', 'XII RPL 1', 45000.00, '081234567890', 168000.00, 14),
('std-2', '20241002', 'Siti Rahmawati', 'XI AKL 2', 75000.00, '082198765432', 215000.00, 19),
('std-3', '20241003', 'Rizky Pratama', 'X TKJ 3', 20000.00, '085712344321', 92000.00, 8),
('std-4', '20241004', 'Maya Indira Sari', 'XII OTKP 2', 60000.00, '087855566677', 185000.00, 16),
('std-5', '20241005', 'Ahmad Fauzan', 'XI TBSM 1', 15000.00, '089611223344', 74000.00, 6)
ON CONFLICT (id) DO NOTHING;

-- Products (with Low Stock examples for notification trigger)
INSERT INTO products (id, code, name, category_id, cost_price, selling_price, stock, min_stock, unit, sold_count) VALUES
('prod-1', 'MKN-001', 'Roti Bakar Keju Cokelat', 'makanan', 4000.00, 7000.00, 18, 8, 'porsi', 84),
('prod-2', 'MKN-002', 'Risol Mayo Telur Keju (Krispi)', 'makanan', 2500.00, 4500.00, 24, 10, 'pcs', 112),
('prod-3', 'MKN-003', 'Donat Gula Halus Klasik', 'makanan', 2000.00, 3500.00, 4, 10, 'pcs', 96), -- STOK MENIPIS
('prod-4', 'MKN-004', 'Keripik Singkong Balado', 'makanan', 3500.00, 6000.00, 15, 6, 'bungkus', 65),

('prod-5', 'MNM-001', 'Es Teh Manis Melati Jumbo', 'minuman', 1500.00, 4000.00, 45, 15, 'cup', 180),
('prod-6', 'MNM-002', 'Kopi Susu Gula Aren BizPoint', 'minuman', 4500.00, 9000.00, 3, 10, 'cup', 92), -- STOK MENIPIS
('prod-7', 'MNM-003', 'Susu UHT Cokelat 250ml', 'minuman', 5000.00, 7000.00, 12, 8, 'kotak', 54),
('prod-8', 'MNM-004', 'Air Mineral Botol 600ml Dingin', 'minuman', 2000.00, 3500.00, 28, 15, 'botol', 140),

('prod-9', 'ATK-001', 'Buku Tulis Bergaris 38 Lembar', 'atk', 2800.00, 4500.00, 35, 15, 'buku', 125),
('prod-10', 'ATK-002', 'Pulpen Standard AE7 0.5mm Hitam', 'atk', 2000.00, 3500.00, 48, 20, 'pcs', 160),
('prod-11', 'ATK-003', 'Tipe-X Kertas Joyko 12m', 'atk', 5000.00, 8000.00, 2, 8, 'pcs', 48), -- STOK MENIPIS
('prod-12', 'ATK-004', 'Pensil Ujian 2B Faber-Castell', 'atk', 3000.00, 5000.00, 22, 10, 'pcs', 75),

('prod-13', 'SRG-001', 'Badge Nama Bordir Sekolah', 'seragam', 3000.00, 6000.00, 50, 20, 'pcs', 95),
('prod-14', 'SRG-002', 'Kaos Kaki Logo Sekolah (Putih)', 'seragam', 7000.00, 12000.00, 4, 15, 'pasang', 68), -- STOK MENIPIS
('prod-15', 'SRG-003', 'Ikat Pinggang Logam Logo Sekolah', 'seragam', 10000.00, 18000.00, 8, 5, 'pcs', 42),
('prod-16', 'SRG-004', 'Dasi Formal Seragam Sekolah', 'seragam', 5000.00, 10000.00, 2, 10, 'pcs', 38), -- STOK MENIPIS

('prod-17', 'MRC-001', 'Tote Bag Kanvas BizPoint', 'merchandise', 18000.00, 32000.00, 12, 5, 'pcs', 31),
('prod-18', 'MRC-002', 'Lanyard ID Card Siswa + Holder', 'merchandise', 6000.00, 12000.00, 19, 8, 'set', 88),
('prod-19', 'MRC-003', 'Tumbler Stainless BizPoint 500ml', 'merchandise', 25000.00, 45000.00, 5, 6, 'pcs', 22),

('prod-20', 'JSA-001', 'Print Dokumen Warna A4 (Tugas)', 'jasa', 500.00, 1500.00, 500, 50, 'lembar', 310),
('prod-21', 'JSA-002', 'Fotokopi Kertas F4/A4', 'jasa', 150.00, 400.00, 800, 100, 'lembar', 520)
ON CONFLICT (id) DO NOTHING;

-- Initial Orders
INSERT INTO orders (id, invoice_number, student_id, student_name, student_class, student_phone, total_amount, total_cost, total_profit, fulfillment_type, delivery_location, payment_method, payment_status, order_status, created_at) VALUES
('ord-101', 'BP-20260929-001', 'std-1', 'Budi Santoso', 'XII RPL 1', '081234567890', 15000.00, 7000.00, 8000.00, 'antar', 'Ruang Lab Komputer 2 (Meja 14)', 'qris', 'menunggu_konfirmasi', 'diproses', CURRENT_TIMESTAMP - INTERVAL '2 hours'),
('ord-102', 'BP-20260929-002', 'std-2', 'Siti Rahmawati', 'XI AKL 2', '082198765432', 20500.00, 12600.00, 7900.00, 'ambil', 'Counter BizPoint', 'cash', 'belum_bayar', 'pending', CURRENT_TIMESTAMP - INTERVAL '1 hour'),
('ord-103', 'BP-20260929-003', 'std-4', 'Maya Indira Sari', 'XII OTKP 2', '087855566677', 21000.00, 11000.00, 10000.00, 'antar', 'Kelas XII OTKP 2', 'qris', 'lunas', 'siap_diambil', CURRENT_TIMESTAMP - INTERVAL '4 hours'),
('ord-104', 'BP-20260929-004', 'std-3', 'Rizky Pratama', 'X TKJ 3', '085712344321', 19000.00, 6500.00, 12500.00, 'ambil', 'Counter BizPoint', 'cash', 'lunas', 'selesai', CURRENT_TIMESTAMP - INTERVAL '6 hours')
ON CONFLICT (id) DO NOTHING;
