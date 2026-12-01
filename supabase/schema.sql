-- =========================================================
-- BIZPOINT - SUPABASE POSTGRESQL SCHEMA & SEED DATA
-- Jalankan seluruh skrip ini di Supabase Dashboard -> SQL Editor -> New Query
-- =========================================================

-- Enable pgcrypto for secure password hashing & session token generation
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- 1. Table: Categories
CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Table: Students
CREATE TABLE IF NOT EXISTS students (
    id VARCHAR(50) PRIMARY KEY,
    nis VARCHAR(80) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    class_name VARCHAR(50) NOT NULL,
    balance NUMERIC(12, 2) DEFAULT 0.00,
    phone VARCHAR(30),
    total_spent NUMERIC(12, 2) DEFAULT 0.00,
    order_count INT DEFAULT 0,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Table: Products
CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(50) PRIMARY KEY,
    code VARCHAR(30) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    category_id VARCHAR(50) REFERENCES categories(id) ON DELETE SET NULL,
    cost_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    selling_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    stock INT NOT NULL DEFAULT 0,
    min_stock INT NOT NULL DEFAULT 5,
    unit VARCHAR(30) NOT NULL DEFAULT 'pcs',
    image_url TEXT,
    description TEXT,
    sold_count INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Table: Orders
CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(50) PRIMARY KEY,
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    student_id VARCHAR(50) REFERENCES students(id) ON DELETE SET NULL,
    student_name VARCHAR(150) NOT NULL,
    student_class VARCHAR(50) NOT NULL,
    student_phone VARCHAR(30),
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_cost NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_profit NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    fulfillment_type VARCHAR(20) NOT NULL,
    delivery_location VARCHAR(255),
    delivery_notes TEXT,
    delivery_fee NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    courier_basket VARCHAR(100),
    courier_name VARCHAR(100),
    order_source VARCHAR(20) NOT NULL DEFAULT 'online',
    payment_method VARCHAR(30) NOT NULL,
    payment_status VARCHAR(30) NOT NULL,
    order_status VARCHAR(30) NOT NULL,
    confirmed_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Table: Order Items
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

-- 6. Table: Top-Up Requests (Isi Saldo BizPay)
CREATE TABLE IF NOT EXISTS topup_requests (
    id VARCHAR(50) PRIMARY KEY,
    reference_code VARCHAR(50) UNIQUE NOT NULL,
    student_id VARCHAR(50) REFERENCES students(id) ON DELETE SET NULL,
    student_name VARCHAR(150) NOT NULL,
    student_class VARCHAR(50) NOT NULL,
    student_nis VARCHAR(20) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    method VARCHAR(20) NOT NULL,
    status VARCHAR(30) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMP WITH TIME ZONE,
    confirmed_by VARCHAR(100),
    notes TEXT
);

-- 7. Table: User Accounts (Tabel Login - hanya dikelola oleh Admin)
CREATE TABLE IF NOT EXISTS user_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE,
    username VARCHAR(80) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL DEFAULT '',
    full_name VARCHAR(150) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'siswa' CHECK (role IN ('siswa', 'guru', 'kasir', 'kurir', 'admin')),
    student_id VARCHAR(50) REFERENCES students(id) ON DELETE SET NULL,
    class_name VARCHAR(50),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Safe migrations if previous schema version was already executed
ALTER TABLE user_accounts DROP CONSTRAINT IF EXISTS user_accounts_id_fkey;
ALTER TABLE user_accounts DROP CONSTRAINT IF EXISTS user_accounts_role_check;
ALTER TABLE user_accounts ADD CONSTRAINT user_accounts_role_check CHECK (role IN ('siswa', 'guru', 'kasir', 'kurir', 'admin'));
ALTER TABLE user_accounts ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE user_accounts ALTER COLUMN email DROP NOT NULL;
ALTER TABLE user_accounts ADD COLUMN IF NOT EXISTS password_hash TEXT NOT NULL DEFAULT '';
ALTER TABLE students ALTER COLUMN nis TYPE VARCHAR(80);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC(12, 2) NOT NULL DEFAULT 0.00;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS courier_basket VARCHAR(100);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS courier_name VARCHAR(100);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_source VARCHAR(20) NOT NULL DEFAULT 'online';

-- Backfill password hashes for any existing accounts created via legacy Supabase Auth
DO $$
BEGIN
  UPDATE public.user_accounts ua
  SET password_hash = au.encrypted_password,
      updated_at = CURRENT_TIMESTAMP
  FROM auth.users au
  WHERE (ua.id = au.id OR (ua.email IS NOT NULL AND LOWER(ua.email) = LOWER(au.email)))
    AND (ua.password_hash IS NULL OR ua.password_hash = '')
    AND au.encrypted_password IS NOT NULL
    AND au.encrypted_password <> '';
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

-- 8. Table: User Sessions (Token sesi terverifikasi server)
CREATE TABLE IF NOT EXISTS user_sessions (
    token TEXT PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES user_accounts(id) ON DELETE CASCADE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 9. Table: Feedbacks (Kritik & Saran Siswa)
CREATE TABLE IF NOT EXISTS feedbacks (
    id VARCHAR(50) PRIMARY KEY,
    order_id VARCHAR(50) REFERENCES orders(id) ON DELETE SET NULL,
    invoice_number VARCHAR(50),
    student_id VARCHAR(50) REFERENCES students(id) ON DELETE SET NULL,
    student_name VARCHAR(150) NOT NULL,
    student_class VARCHAR(50) NOT NULL,
    category VARCHAR(20) NOT NULL DEFAULT 'saran',
    message TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_stock ON products(stock);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_topup_status ON topup_requests(status);
CREATE INDEX IF NOT EXISTS idx_students_nis ON students(nis);
CREATE INDEX IF NOT EXISTS idx_user_accounts_username ON user_accounts(username);
CREATE INDEX IF NOT EXISTS idx_user_accounts_role ON user_accounts(role);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_feedbacks_created_at ON feedbacks(created_at);

-- =========================================================
-- CLEANUP OLD SELF-REGISTRATION TRIGGER, POLICIES & FUNCTIONS
-- =========================================================
DROP POLICY IF EXISTS "Users can view own account" ON user_accounts;
DROP POLICY IF EXISTS "Users can update own login timestamp" ON user_accounts;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_auth_user() CASCADE;
DROP FUNCTION IF EXISTS public.claim_first_admin_role() CASCADE;
DROP FUNCTION IF EXISTS public.has_admin_account() CASCADE;
DROP FUNCTION IF EXISTS public.resolve_login_email(TEXT) CASCADE;
DROP FUNCTION IF EXISTS public.is_admin_user() CASCADE;
DROP FUNCTION IF EXISTS public.get_my_account_role() CASCADE;
DROP FUNCTION IF EXISTS public.get_my_account_active() CASCADE;
DROP FUNCTION IF EXISTS public.get_my_student_id() CASCADE;

-- =========================================================
-- AUTHENTICATION & ADMIN ACCOUNT MANAGEMENT RPCs
-- =========================================================
CREATE OR REPLACE FUNCTION public.require_admin_session(p_token TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_uid UUID;
BEGIN
  SELECT s.user_id INTO v_uid
  FROM public.user_sessions s
  JOIN public.user_accounts u ON u.id = s.user_id
  WHERE s.token = p_token
    AND s.expires_at > CURRENT_TIMESTAMP
    AND u.role = 'admin'
    AND u.is_active = TRUE
  LIMIT 1;

  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak. Sesi admin tidak valid atau sudah berakhir.';
  END IF;

  RETURN v_uid;
END;
$$;

CREATE OR REPLACE FUNCTION public.login_with_password(p_identifier TEXT, p_password TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_acc public.user_accounts;
  v_token TEXT;
BEGIN
  SELECT * INTO v_acc
  FROM public.user_accounts
  WHERE LOWER(username) = LOWER(TRIM(p_identifier))
     OR (email IS NOT NULL AND LOWER(email) = LOWER(TRIM(p_identifier)))
  LIMIT 1;

  IF v_acc.id IS NULL THEN
    RAISE EXCEPTION 'Username atau kata sandi salah.';
  END IF;

  IF v_acc.is_active = FALSE THEN
    RAISE EXCEPTION 'Akun Anda sedang dinonaktifkan oleh Admin.';
  END IF;

  IF v_acc.password_hash IS NULL OR v_acc.password_hash = '' OR v_acc.password_hash <> crypt(p_password, v_acc.password_hash) THEN
    RAISE EXCEPTION 'Username atau kata sandi salah.';
  END IF;

  UPDATE public.user_accounts
  SET last_login_at = CURRENT_TIMESTAMP,
      updated_at = CURRENT_TIMESTAMP
  WHERE id = v_acc.id
  RETURNING * INTO v_acc;

  DELETE FROM public.user_sessions WHERE expires_at <= CURRENT_TIMESTAMP;
  v_token := encode(gen_random_bytes(32), 'hex');

  INSERT INTO public.user_sessions (token, user_id, expires_at)
  VALUES (v_token, v_acc.id, CURRENT_TIMESTAMP + INTERVAL '7 days');

  RETURN jsonb_build_object(
    'token', v_token,
    'account', jsonb_build_object(
      'id', v_acc.id,
      'email', COALESCE(v_acc.email, ''),
      'username', v_acc.username,
      'full_name', v_acc.full_name,
      'role', v_acc.role,
      'student_id', v_acc.student_id,
      'class_name', v_acc.class_name,
      'is_active', v_acc.is_active,
      'last_login_at', v_acc.last_login_at,
      'created_at', v_acc.created_at
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.logout_session(p_token TEXT)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  DELETE FROM public.user_sessions WHERE token = p_token;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_user_accounts(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  PERFORM public.require_admin_session(p_token);

  RETURN COALESCE(
    (
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', u.id,
          'email', COALESCE(u.email, ''),
          'username', u.username,
          'full_name', u.full_name,
          'role', u.role,
          'student_id', u.student_id,
          'class_name', u.class_name,
          'is_active', u.is_active,
          'last_login_at', u.last_login_at,
          'created_at', u.created_at
        )
        ORDER BY u.created_at DESC
      )
      FROM public.user_accounts u
    ),
    '[]'::jsonb
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_create_user_account(
  p_token TEXT,
  p_username TEXT,
  p_password TEXT,
  p_full_name TEXT,
  p_role TEXT,
  p_class_name TEXT DEFAULT NULL,
  p_email TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_username TEXT := TRIM(p_username);
  v_full_name TEXT := TRIM(p_full_name);
  v_role TEXT := LOWER(TRIM(p_role));
  v_class_name TEXT := NULLIF(TRIM(COALESCE(p_class_name, '')), '');
  v_email TEXT := NULLIF(LOWER(TRIM(COALESCE(p_email, ''))), '');
  v_student_id TEXT := NULL;
  v_row public.user_accounts;
BEGIN
  PERFORM public.require_admin_session(p_token);

  IF v_username = '' OR v_full_name = '' OR COALESCE(p_password, '') = '' THEN
    RAISE EXCEPTION 'Username, nama lengkap, dan kata sandi wajib diisi.';
  END IF;

  IF v_role NOT IN ('siswa', 'guru', 'kasir', 'kurir', 'admin') THEN
    RAISE EXCEPTION 'Peran tidak valid.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.user_accounts WHERE LOWER(username) = LOWER(v_username)) THEN
    RAISE EXCEPTION 'Username sudah digunakan.';
  END IF;

  IF v_email IS NOT NULL AND EXISTS (SELECT 1 FROM public.user_accounts WHERE LOWER(email) = v_email) THEN
    RAISE EXCEPTION 'Email sudah digunakan.';
  END IF;

  IF v_role IN ('siswa', 'guru') THEN
    SELECT id INTO v_student_id FROM public.students WHERE LOWER(nis) = LOWER(v_username) LIMIT 1;
    IF v_student_id IS NULL THEN
      v_student_id := 'std-' || substring(gen_random_uuid()::text from 1 for 8);
      INSERT INTO public.students (id, nis, name, class_name, balance, phone, total_spent, order_count)
      VALUES (
        v_student_id,
        v_username,
        v_full_name,
        COALESCE(v_class_name, CASE WHEN v_role = 'guru' THEN 'Guru SMKN 46' ELSE 'Siswa' END),
        0.00,
        '',
        0.00,
        0
      );
    END IF;
  END IF;

  INSERT INTO public.user_accounts (username, email, password_hash, full_name, role, student_id, class_name, is_active)
  VALUES (
    v_username,
    v_email,
    crypt(p_password, gen_salt('bf')),
    v_full_name,
    v_role,
    v_student_id,
    v_class_name,
    TRUE
  )
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'id', v_row.id,
    'email', COALESCE(v_row.email, ''),
    'username', v_row.username,
    'full_name', v_row.full_name,
    'role', v_row.role,
    'student_id', v_row.student_id,
    'class_name', v_row.class_name,
    'is_active', v_row.is_active,
    'last_login_at', v_row.last_login_at,
    'created_at', v_row.created_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_update_user_account(
  p_token TEXT,
  p_user_id UUID,
  p_role TEXT DEFAULT NULL,
  p_is_active BOOLEAN DEFAULT NULL,
  p_new_password TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_admin_id UUID;
  v_row public.user_accounts;
BEGIN
  v_admin_id := public.require_admin_session(p_token);

  IF p_user_id = v_admin_id AND (p_is_active = FALSE OR (p_role IS NOT NULL AND p_role <> 'admin')) THEN
    RAISE EXCEPTION 'Tidak dapat menonaktifkan atau menurunkan peran akun Anda sendiri.';
  END IF;

  IF p_role IS NOT NULL AND p_role NOT IN ('siswa', 'guru', 'kasir', 'kurir', 'admin') THEN
    RAISE EXCEPTION 'Peran tidak valid.';
  END IF;

  UPDATE public.user_accounts
  SET role = COALESCE(p_role, role),
      is_active = COALESCE(p_is_active, is_active),
      password_hash = CASE
        WHEN p_new_password IS NOT NULL AND TRIM(p_new_password) <> ''
          THEN crypt(p_new_password, gen_salt('bf'))
        ELSE password_hash
      END,
      updated_at = CURRENT_TIMESTAMP
  WHERE id = p_user_id
  RETURNING * INTO v_row;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Akun tidak ditemukan.';
  END IF;

  IF v_row.is_active = FALSE THEN
    DELETE FROM public.user_sessions WHERE user_id = v_row.id;
  END IF;

  RETURN jsonb_build_object(
    'id', v_row.id,
    'email', COALESCE(v_row.email, ''),
    'username', v_row.username,
    'full_name', v_row.full_name,
    'role', v_row.role,
    'student_id', v_row.student_id,
    'class_name', v_row.class_name,
    'is_active', v_row.is_active,
    'last_login_at', v_row.last_login_at,
    'created_at', v_row.created_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_delete_user_account(p_token TEXT, p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_admin_id UUID;
BEGIN
  v_admin_id := public.require_admin_session(p_token);

  IF p_user_id = v_admin_id THEN
    RAISE EXCEPTION 'Tidak dapat menghapus akun Anda sendiri yang sedang digunakan.';
  END IF;

  DELETE FROM public.user_accounts WHERE id = p_user_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.login_with_password(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.logout_session(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_user_accounts(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_create_user_account(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_user_account(TEXT, UUID, TEXT, BOOLEAN, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_user_account(TEXT, UUID) TO anon, authenticated;

-- =========================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =========================================================
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE topup_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;

-- Lock user_accounts and user_sessions from direct table access (RPC only)
DROP POLICY IF EXISTS "Users can view own account" ON user_accounts;
DROP POLICY IF EXISTS "Users can update own login timestamp" ON user_accounts;
REVOKE ALL ON TABLE user_accounts FROM anon, authenticated;
REVOKE ALL ON TABLE user_sessions FROM anon, authenticated;

-- App data policies
DROP POLICY IF EXISTS "Authenticated access categories" ON categories;
DROP POLICY IF EXISTS "Public access categories" ON categories;
CREATE POLICY "Public access categories" ON categories FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated access students" ON students;
DROP POLICY IF EXISTS "Public access students" ON students;
CREATE POLICY "Public access students" ON students FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated access products" ON products;
DROP POLICY IF EXISTS "Public access products" ON products;
CREATE POLICY "Public access products" ON products FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated access orders" ON orders;
DROP POLICY IF EXISTS "Public access orders" ON orders;
CREATE POLICY "Public access orders" ON orders FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated access order_items" ON order_items;
DROP POLICY IF EXISTS "Public access order_items" ON order_items;
CREATE POLICY "Public access order_items" ON order_items FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated access topup_requests" ON topup_requests;
DROP POLICY IF EXISTS "Public access topup_requests" ON topup_requests;
CREATE POLICY "Public access topup_requests" ON topup_requests FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

ALTER TABLE feedbacks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public access feedbacks" ON feedbacks;
CREATE POLICY "Public access feedbacks" ON feedbacks FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- =========================================================
-- SEED AKUN ADMIN UTAMA & GURU (admin, RReni, Marsela - password: 123)
-- =========================================================
INSERT INTO public.students (id, nis, name, class_name, balance, phone, total_spent, order_count) VALUES
('std-rreni', 'RReni', 'Bu Reni', 'Guru SMKN 46', 50000.00, '', 0.00, 0),
('std-marsela', 'Marsela', 'Marsela', 'Guru SMKN 46', 50000.00, '', 0.00, 0)
ON CONFLICT DO NOTHING;

DO $$
DECLARE
  v_rreni_std TEXT;
  v_marsela_std TEXT;
BEGIN
  PERFORM set_config('search_path', 'public, extensions', true);

  SELECT id INTO v_rreni_std FROM public.students WHERE LOWER(nis) = 'rreni' LIMIT 1;
  SELECT id INTO v_marsela_std FROM public.students WHERE LOWER(nis) = 'marsela' LIMIT 1;

  INSERT INTO public.user_accounts (username, email, password_hash, full_name, role, is_active)
  VALUES (
    'admin',
    NULL,
    crypt('123', gen_salt('bf')),
    'Admin BizPoint',
    'admin',
    TRUE
  )
  ON CONFLICT (username) DO UPDATE
  SET password_hash = EXCLUDED.password_hash,
      role = 'admin',
      is_active = TRUE,
      updated_at = CURRENT_TIMESTAMP;

  INSERT INTO public.user_accounts (username, email, password_hash, full_name, role, student_id, class_name, is_active)
  VALUES (
    'RReni',
    NULL,
    crypt('123', gen_salt('bf')),
    'Bu Reni',
    'guru',
    COALESCE(v_rreni_std, 'std-rreni'),
    'Guru SMKN 46',
    TRUE
  )
  ON CONFLICT (username) DO UPDATE
  SET password_hash = EXCLUDED.password_hash,
      role = 'guru',
      student_id = COALESCE(v_rreni_std, 'std-rreni'),
      class_name = 'Guru SMKN 46',
      is_active = TRUE,
      updated_at = CURRENT_TIMESTAMP;

  INSERT INTO public.user_accounts (username, email, password_hash, full_name, role, student_id, class_name, is_active)
  VALUES (
    'Marsela',
    NULL,
    crypt('123', gen_salt('bf')),
    'Marsela',
    'guru',
    COALESCE(v_marsela_std, 'std-marsela'),
    'Guru SMKN 46',
    TRUE
  )
  ON CONFLICT (username) DO UPDATE
  SET password_hash = EXCLUDED.password_hash,
      role = 'guru',
      student_id = COALESCE(v_marsela_std, 'std-marsela'),
      class_name = 'Guru SMKN 46',
      is_active = TRUE,
      updated_at = CURRENT_TIMESTAMP;
END $$;

-- =========================================================
-- SEED DATA AWAL
-- =========================================================
INSERT INTO categories (id, name, description) VALUES
('makanan', 'Makanan & Snack', 'Makanan ringan, roti bakar, kue basah buatan siswa & mitra'),
('minuman', 'Minuman Segar', 'Es teh jumbo, susu, kopi gula aren, air mineral'),
('atk', 'Alat Tulis & Buku', 'Buku tulis, pulpen ujian, tipe-x, pensil 2B'),
('seragam', 'Seragam & Atribut', 'Badge nama bordir, dasi, ikat pinggang, kaos kaki resmi'),
('merchandise', 'Merchandise Sekolah', 'Tote bag kanvas, lanyard ID card, tumbler sekolah'),
('jasa', 'Cetak & Fotokopi', 'Jasa print tugas makalah warna dan fotokopi lembar materi')
ON CONFLICT (id) DO NOTHING;

INSERT INTO students (id, nis, name, class_name, balance, phone, total_spent, order_count) VALUES
('std-1', '20241001', 'Budi Santoso', 'XII RPL 1', 45000.00, '081234567890', 168000.00, 14),
('std-2', '20241002', 'Siti Rahmawati', 'XI AKL 2', 75000.00, '082198765432', 215000.00, 19),
('std-3', '20241003', 'Rizky Pratama', 'X TKJ 3', 20000.00, '085712344321', 92000.00, 8),
('std-4', '20241004', 'Maya Indira Sari', 'XII OTKP 2', 60000.00, '087855566677', 185000.00, 16),
('std-5', '20241005', 'Ahmad Fauzan', 'XI TBSM 1', 15000.00, '089611223344', 74000.00, 6),
('std-6', '20241006', 'Dinda Ayu Lestari', 'X DKV 1', 52000.00, '081399887766', 134000.00, 11)
ON CONFLICT (id) DO NOTHING;

INSERT INTO products (id, code, name, category_id, cost_price, selling_price, stock, min_stock, unit, image_url, description, sold_count) VALUES
('prod-0', 'MKN-000', 'Nasi Ayam Crispy Sambal Bawang', 'makanan', 8000.00, 15000.00, 35, 10, 'porsi', '/assets/images/canteen_crispy_chicken_1791098537276.jpg', 'Ayam krispi renyah dengan nasi hangat dan sambal bawang ulek segar khas kantin.', 210),
('prod-1', 'MKN-001', 'Roti Bakar Keju Cokelat', 'makanan', 4000.00, 7000.00, 18, 8, 'porsi', '/assets/images/bizpoint_promo_snack_1790729544287.jpg', 'Roti bakar hangat dengan lelehan cokelat premium dan keju cheddar melimpah.', 84),
('prod-2', 'MKN-002', 'Risol Mayo Telur Keju (Krispi)', 'makanan', 2500.00, 4500.00, 24, 10, 'pcs', 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=600&q=80', 'Risol renyah dengan isian smoked beef, telur rebus, dan mayo gurih manis.', 112),
('prod-3', 'MKN-003', 'Donat Gula Halus Klasik', 'makanan', 2000.00, 3500.00, 4, 10, 'pcs', 'https://images.unsplash.com/photo-1527515545081-5db817172677?auto=format&fit=crop&w=600&q=80', 'Donat kentang lembut dengan taburan gula halus salju khas BizPoint.', 96),
('prod-4', 'MKN-004', 'Keripik Singkong Balado Daun Jeruk', 'makanan', 3500.00, 6000.00, 15, 6, 'bungkus', 'https://images.unsplash.com/photo-1599490659213-e2b9527bd087?auto=format&fit=crop&w=600&q=80', 'Camilan keripik singkong renyah pedas manis dengan wangi daun jeruk segar.', 65),
('prod-5', 'MNM-001', 'Es Teh Manis Melati Jumbo', 'minuman', 1500.00, 4000.00, 45, 15, 'cup', '/assets/images/canteen_ice_tea_1791098548877.jpg', 'Es teh racikan daun teh melati asli dengan gula pasir murni, segar dan melegakan.', 180),
('prod-6', 'MNM-002', 'Kopi Susu Gula Aren BizPoint', 'minuman', 4500.00, 9000.00, 3, 10, 'cup', 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?auto=format&fit=crop&w=600&q=80', 'Espresso robusta lokal berpadu susu segar dan sirup gula aren legit.', 92),
('prod-7', 'MNM-003', 'Susu UHT Cokelat 250ml', 'minuman', 5000.00, 7000.00, 12, 8, 'kotak', 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=600&q=80', 'Susu cair steril rasa cokelat bergizi tinggi untuk stamina belajar.', 54),
('prod-8', 'MNM-004', 'Air Mineral Botol 600ml Dingin', 'minuman', 2000.00, 3500.00, 28, 15, 'botol', 'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?auto=format&fit=crop&w=600&q=80', 'Air mineral pegunungan segar kemasan botol higienis.', 140),
('prod-9', 'ATK-001', 'Buku Tulis Bergaris 38 Lembar', 'atk', 2800.00, 4500.00, 35, 15, 'buku', '/assets/images/bizpoint_cat_stationery_1790729556476.jpg', 'Buku tulis kertas tebal putih halus tidak mudah tembus tinta.', 125),
('prod-10', 'ATK-002', 'Pulpen Standard AE7 0.5mm Hitam', 'atk', 2000.00, 3500.00, 48, 20, 'pcs', '/assets/images/bizpoint_cat_stationery_1790729556476.jpg', 'Pulpen andalan siswa dengan tinta gel lancar anti macet.', 160),
('prod-11', 'ATK-003', 'Tipe-X Kertas Joyko 12m', 'atk', 5000.00, 8000.00, 2, 8, 'pcs', '/assets/images/bizpoint_cat_stationery_1790729556476.jpg', 'Correction tape pita koreksi rapi dan langsung dapat ditulisi kembali.', 48),
('prod-12', 'ATK-004', 'Pensil Ujian 2B Faber-Castell', 'atk', 3000.00, 5000.00, 22, 10, 'pcs', '/assets/images/bizpoint_cat_stationery_1790729556476.jpg', 'Pensil grafit standar komputer untuk ujian nasional dan penilaian harian.', 75),
('prod-13', 'SRG-001', 'Badge Nama Bordir Sekolah', 'seragam', 3000.00, 6000.00, 50, 20, 'pcs', '/assets/images/bizpoint_cat_uniform_1790729566760.jpg', 'Bordiran nama rapi dan logo OSIS resmi untuk seragam harian.', 95),
('prod-14', 'SRG-002', 'Kaos Kaki Logo Sekolah (Putih)', 'seragam', 7000.00, 12000.00, 4, 15, 'pasang', '/assets/images/bizpoint_cat_uniform_1790729566760.jpg', 'Kaos kaki rajut tebal menyerap keringat dengan logo resmi sekolah.', 68),
('prod-15', 'SRG-003', 'Ikat Pinggang Logo Logam Sekolah', 'seragam', 10000.00, 18000.00, 8, 5, 'pcs', '/assets/images/bizpoint_cat_uniform_1790729566760.jpg', 'Sabuk nilon kuat dengan kepala gesper kuningan timbul.', 42),
('prod-16', 'SRG-004', 'Dasi Formal Seragam Sekolah', 'seragam', 5000.00, 10000.00, 2, 10, 'pcs', '/assets/images/bizpoint_cat_uniform_1790729566760.jpg', 'Dasi kain licin rapi dengan perekat instan praktis.', 38),
('prod-17', 'MRC-001', 'Tote Bag Kanvas BizPoint Original', 'merchandise', 18000.00, 32000.00, 12, 5, 'pcs', '/assets/images/bizpoint_hero_banner_1790729533702.jpg', 'Tas jinjing kanvas kuat berdesain minimalis untuk buku dan laptop.', 31),
('prod-18', 'MRC-002', 'Lanyard ID Card Siswa + Holder', 'merchandise', 6000.00, 12000.00, 19, 8, 'set', '/assets/images/bizpoint_cat_uniform_1790729566760.jpg', 'Tali gantungan kartu pelajar bahan satin premium lengkap dengan mika bening.', 88),
('prod-19', 'MRC-003', 'Tumbler Stainless BizPoint 500ml', 'merchandise', 25000.00, 45000.00, 5, 6, 'pcs', '/assets/images/bizpoint_hero_banner_1790729533702.jpg', 'Botol minum tahan panas & dingin 8 jam ramah lingkungan.', 22),
('prod-20', 'JSA-001', 'Print Dokumen Warna A4 (Tugas Siswa)', 'jasa', 500.00, 1500.00, 500, 50, 'lembar', '/assets/images/bizpoint_cat_stationery_1790729556476.jpg', 'Cetak tugas makalah, laporan PKL, gambar materi dengan printer laser tajam.', 310),
('prod-21', 'JSA-002', 'Fotokopi Kertas F4/A4', 'jasa', 150.00, 400.00, 800, 100, 'lembar', '/assets/images/bizpoint_cat_stationery_1790729556476.jpg', 'Fotokopi modul soal, catatan, dan berkas administrasi sekolah.', 520)
ON CONFLICT (id) DO NOTHING;

INSERT INTO orders (id, invoice_number, student_id, student_name, student_class, student_phone, total_amount, total_cost, total_profit, fulfillment_type, delivery_location, delivery_notes, payment_method, payment_status, order_status, created_at, confirmed_at, completed_at) VALUES
('ord-101', 'BP-20260929-001', 'std-1', 'Budi Santoso', 'XII RPL 1', '081234567890', 15000.00, 7000.00, 8000.00, 'antar', 'Ruang Lab Komputer 2 (Meja 14)', 'Tolong diantar sebelum bel istirahat habis ya kak', 'qris', 'menunggu_konfirmasi', 'diproses', '2026-09-29T10:15:00Z', NULL, NULL),
('ord-102', 'BP-20260929-002', 'std-2', 'Siti Rahmawati', 'XI AKL 2', '082198765432', 20500.00, 12600.00, 7900.00, 'ambil', 'Counter BizPoint', NULL, 'cash', 'belum_bayar', 'pending', '2026-09-29T10:30:00Z', NULL, NULL),
('ord-103', 'BP-20260929-003', 'std-4', 'Maya Indira Sari', 'XII OTKP 2', '087855566677', 21000.00, 11000.00, 10000.00, 'antar', 'Kelas XII OTKP 2 (Baris ke-2 dekat jendela)', 'Titip ke ketua kelas jika sedang sholat dhuha', 'qris', 'lunas', 'siap_diambil', '2026-09-29T09:45:00Z', '2026-09-29T09:50:00Z', NULL),
('ord-104', 'BP-20260929-004', 'std-3', 'Rizky Pratama', 'X TKJ 3', '085712344321', 19000.00, 6500.00, 12500.00, 'ambil', 'Counter BizPoint', NULL, 'cash', 'lunas', 'selesai', '2026-09-29T08:30:00Z', '2026-09-29T08:32:00Z', '2026-09-29T08:45:00Z')
ON CONFLICT (id) DO NOTHING;

INSERT INTO order_items (id, order_id, product_id, product_name, quantity, unit_price, cost_price, subtotal) VALUES
('item-101-1', 'ord-101', 'prod-1', 'Roti Bakar Keju Cokelat', 1, 7000.00, 4000.00, 7000.00),
('item-101-2', 'ord-101', 'prod-5', 'Es Teh Manis Melati Jumbo', 2, 4000.00, 1500.00, 8000.00),
('item-102-1', 'ord-102', 'prod-9', 'Buku Tulis Bergaris 38 Lembar', 2, 4500.00, 2800.00, 9000.00),
('item-102-2', 'ord-102', 'prod-10', 'Pulpen Standard AE7 0.5mm Hitam', 1, 3500.00, 2000.00, 3500.00),
('item-102-3', 'ord-102', 'prod-11', 'Tipe-X Kertas Joyko 12m', 1, 8000.00, 5000.00, 8000.00),
('item-103-1', 'ord-103', 'prod-18', 'Lanyard ID Card Siswa + Holder', 1, 12000.00, 6000.00, 12000.00),
('item-103-2', 'ord-103', 'prod-2', 'Risol Mayo Telur Keju (Krispi)', 2, 4500.00, 2500.00, 9000.00),
('item-104-1', 'ord-104', 'prod-20', 'Print Dokumen Warna A4 (Tugas Siswa)', 10, 1500.00, 500.00, 15000.00),
('item-104-2', 'ord-104', 'prod-5', 'Es Teh Manis Melati Jumbo', 1, 4000.00, 1500.00, 4000.00)
ON CONFLICT (id) DO NOTHING;

INSERT INTO topup_requests (id, reference_code, student_id, student_name, student_class, student_nis, amount, method, status, created_at, confirmed_at, confirmed_by, notes) VALUES
('topup-1', 'TOPUP-2610-001', 'std-2', 'Siti Rahmawati', 'XI AKL 2', '20241002', 50000.00, 'qris', 'menunggu_konfirmasi', '2026-10-03T20:15:00Z', NULL, NULL, 'Scan via QRIS BCA Mobile'),
('topup-2', 'TOPUP-2610-002', 'std-1', 'Budi Santoso', 'XII RPL 1', '20241001', 20000.00, 'kasir', 'menunggu_konfirmasi', '2026-10-03T21:40:00Z', NULL, NULL, 'Setor uang tunai di meja kasir'),
('topup-3', 'TOPUP-2610-003', 'std-3', 'Rizky Pratama', 'X TKJ 3', '20241003', 50000.00, 'qris', 'disetujui', '2026-10-02T14:10:00Z', '2026-10-02T14:12:00Z', 'Kasir Utama', 'QRIS terverifikasi')
ON CONFLICT (id) DO NOTHING;
