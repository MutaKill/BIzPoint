# Panduan Menjalankan BizPoint dengan Docker & PostgreSQL

Aplikasi **BizPoint - School Business Center** dirancang untuk berjalan langsung dalam container Docker bersama database **PostgreSQL 15**.

---

## 🚀 Cara Menjalankan dengan Docker Compose (Satu Perintah)

Pastikan Docker & Docker Compose sudah terpasang di komputer/server Anda, lalu jalankan:

```bash
docker compose up --build -d
```

Atau jika menggunakan versi lawas:

```bash
docker-compose up --build -d
```

### 🌐 Akses Aplikasi:
- **Web BizPoint**: Buka browser di [http://localhost:3000](http://localhost:3000)
- **PostgreSQL Database**: Port `5432`
  - Host: `localhost` (atau `postgres` di dalam network docker)
  - Database: `bizpoint_db`
  - User: `bizpoint_user`
  - Password: `bizpoint_secret_password_2026`

---

## 🗄️ Inisialisasi Database Otomatis

File skema dan data awal sudah ada di `./db/init.sql`. Ketika container PostgreSQL pertama kali dibuat, Docker akan mengeksekusi file tersebut secara otomatis:
1. Tabel `students` (Data Siswa, NIS, Saldo, Kelas, No. Kontak)
2. Tabel `categories` & `products` (Inventaris Stok, Harga Pokok, Harga Jual, Ambang Stok Menipis)
3. Tabel `orders` & `order_items` (Laporan Transaksi Real-time, QRIS / Cash, Antar Kelas / Ambil Sendiri)
4. Tabel `stock_logs` (Pencatatan Audit Keluar Masuk Barang)

---

## 🛠️ Perintah Berguna

### Cek Status Container
```bash
docker compose ps
```

### Melihat Log Real-time
```bash
docker compose logs -f
```

### Akses Terminal PostgreSQL (psql)
```bash
docker exec -it bizpoint-postgres psql -U bizpoint_user -d bizpoint_db
```

Contoh query langsung di terminal:
```sql
SELECT name, stock, min_stock FROM products WHERE stock <= min_stock;
SELECT invoice_number, student_name, total_amount, payment_status FROM orders ORDER BY created_at DESC;
```

### Menghentikan Container
```bash
docker compose down
```

### Reset Database Ulang
```bash
docker compose down -v
docker compose up -d
```
