# Sakuin — Catatan Keuangan Pribadi

Aplikasi pencatat keuangan pribadi bergaya **neo-fintech high-contrast minimalism** dengan tata letak **Bento Grid**, dibangun menggunakan **Next.js App Router (JavaScript)**, **Tailwind CSS**, dan **MySQL** (`mysql2/promise`).

## Fitur Utama
- **Autentikasi Aman:** Register & Login dengan `bcryptjs` + JWT cookie `HttpOnly` (`jose`).
- **Dashboard Real-time:** Total saldo bersih, pemasukan & pengeluaran bulanan, rasio tabungan, grafik tren 6 bulan, distribusi pengeluaran, dan transaksi terbaru.
- **Transaksi Lengkap & Transfer Antar Dompet:** Pemasukan, pengeluaran, dan transfer atomik (`BEGIN`/`COMMIT`/`ROLLBACK`) dengan format Rupiah (`id-ID`).
- **Riwayat & Filter:** Pencarian catatan/kategori/dompet, filter tipe, dompet, kategori, bulan, dan pagination.
- **Analitik Interaktif:** Grafik area, batang, dan donat menggunakan `recharts`.
- **Anggaran Bulanan:** Batas pengeluaran per kategori dengan progress bar & indikator peringatan.
- **Multi-Dompet:** Kelola Tunai, Rekening Bank, E-Wallet, dan Investasi dengan perhitungan saldo otomatis.
- **Backup & Reset:** Export JSON & CSV, Import JSON atomik, Muat Data Contoh, dan Reset Semua Data.
- **Dark & Light Mode:** Default Dark Mode (`#09090B` & `#C6FF3D`) dengan toggle tema tersimpan di `localStorage`.

## Setup Lokal

### 1. Install Dependensi
```bash
npm install
```

### 2. Konfigurasi Environment
Salin `.env.example` menjadi `.env.local`, lalu isi kredensial MySQL dan `AUTH_SECRET`:
```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=sakuin
DB_SSL=false

AUTH_SECRET=string_acak_minimal_32_karakter
```
Untuk generate `AUTH_SECRET` acak:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Inisialisasi Skema Database MySQL
Jalankan skrip berikut untuk membuat database dan seluruh tabel (`users`, `wallets`, `categories`, `transactions`, `budgets`):
```bash
npm run db:init
```
*(Atau jalankan isi [`database/schema.sql`](database/schema.sql) secara manual di klien MySQL Anda.)*

### 4. Jalankan Server Pengembangan
```bash
npm run dev
```
Buka `http://localhost:3000`.

## Deploy ke Vercel (Gratis)
1. Siapkan database **MySQL Cloud** gratis yang mendukung SSL (misalnya TiDB Cloud Serverless atau Aiven for MySQL — cek ketersediaan *free tier* aktif saat mendaftar).
2. Jalankan `npm run db:init` dengan kredensial MySQL Cloud di `.env.local` (atau jalankan `database/schema.sql` di SQL Editor penyedia cloud) agar seluruh tabel terbentuk.
3. Push repository ini ke GitHub.
4. Import repository ke **Vercel Dashboard** (Framework Preset: **Next.js**, tanpa override Build Command atau Output Directory).
5. Tambahkan seluruh Environment Variables di Vercel Project Settings:
   - `DB_HOST`
   - `DB_PORT`
   - `DB_USER`
   - `DB_PASSWORD`
   - `DB_NAME`
   - `DB_SSL=true`
   - `AUTH_SECRET`
6. Klik **Deploy** dan verifikasi aplikasi di URL `*.vercel.app`.
