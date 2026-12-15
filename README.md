# Dompetku

Aplikasi pencatatan keuangan pribadi: pemasukan, pengeluaran, hutang, dan
piutang. Login hanya dengan Google. Bisa dipasang sebagai aplikasi (PWA) di HP
maupun desktop.

Stack: Next.js 16 (App Router) · Supabase (Auth + Postgres) · Tailwind CSS ·
deploy ke Vercel.

## Fitur

- Login Google lewat Supabase Auth (tanpa password).
- Dashboard: saldo, pemasukan/pengeluaran bulan ini, sisa hutang & piutang.
- Transaksi: tambah, edit, hapus, filter masuk/keluar, kategori.
- Hutang & Piutang: catat pihak, jumlah, jatuh tempo, cicilan pembayaran dengan
  riwayat, progress bar, status lunas otomatis.
- PWA: bisa di-install, ada halaman offline.

## Yang perlu kamu siapkan

1. **Akun Supabase** (gratis): buat project baru di https://supabase.com.
2. **Kredensial**: buka Project Settings > API, catat:
   - `Project URL` (NEXT_PUBLIC_SUPABASE_URL)
   - `anon public key` (NEXT_PUBLIC_SUPABASE_ANON_KEY)
3. **Schema database**: buka SQL Editor di Supabase, tempel isi
   `supabase/schema.sql`, lalu Run. Untuk fitur kategori custom, anggaran,
   transaksi berulang, dan multi-dompet, jalankan juga
   `supabase/migrations/002_features.sql` dan
   `supabase/migrations/003_accounts.sql`.
4. **Google OAuth**: aktifkan di Supabase
   - Authentication > Providers > Google: aktifkan, isi Client ID & Secret dari
     Google Cloud Console (https://console.cloud.google.com/apis/credentials).
   - Buat OAuth Client ID tipe "Web application". Authorized redirect URI:
     `https://<PROJECT-REF>.supabase.co/auth/v1/callback`
   - Di Supabase, Authentication > URL Configuration:
     - Site URL: `http://localhost:3000` (nanti ganti ke domain Vercel)
     - Redirect URLs: tambahkan `http://localhost:3000/auth/callback` dan
       `https://<domain-vercel>/auth/callback`
5. **Environment variables** (lokal di `.env.local`, di Vercel di Project
   Settings > Environment Variables):
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=xxxx
   ```

## Jalankan lokal

```bash
cp .env.example .env.local   # lalu isi nilainya
npm install
npm run dev                  # http://localhost:3000
```

## Deploy ke Vercel

1. Push repo ini ke GitHub.
2. Import di https://vercel.com/new.
3. Tambahkan dua environment variable di atas.
4. Deploy. Setelah dapat domain, update Site URL & Redirect URL di Supabase
   (langkah 4) dengan domain tersebut.

## Catatan

- Semua tabel dilindungi Row Level Security; user hanya bisa melihat/mengubah
  datanya sendiri.
- Jumlah uang disimpan sebagai bilangan bulat (Rupiah, tanpa desimal).
- `paid_amount` pada hutang/piutang otomatis dihitung dari `debt_payments` lewat
  trigger database.
