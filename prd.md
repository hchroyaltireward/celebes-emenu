# PRD & Master Context — Celebes Hotel E-Menu

---

## ZONA ATAS: SPESIFIKASI KEBUTUHAN PRODUK (BLUEPRINT)

1. **Nama Projek & Arsitektur:**
   - **Celebes Hotel E-Menu** — Aplikasi pemesanan layanan kamar (*Room Service*, *Drugstore*, *Laundry*) + Portal Manajemen Staf.
   - **Hosting & Runtime:** **Cloudflare Workers + Static Assets** (`wrangler.jsonc`, `src/worker.js`, `public/index.html`) menggunakan `@neondatabase/serverless` ke Neon PostgreSQL (`aws-ap-southeast-1` Singapore). **0% kuota Vercel terpakai.**
   - **URL Live:** `https://celebes-emenu.next-tmp.workers.dev` (Akses Staf: `/admin` atau ikon gembok di footer).
2. **Peran & Hak Akses:**
   - **Tamu:** Navigasi layanan bersih, pencarian cepat tanpa kehilangan fokus, toggle gambar per layanan, persetujuan check-out dengan tombol responsif, nomor kamar manual, dan konfirmasi WA terstruktur.
   - **Staf (`plus`, `cashier`, `inventory` + checklist `permissions`):** Dashboard interaktif (KPI bisa diklik), proses pesanan *Menunggu Konfirmasi*, Input POS, **Nota Digital + Kirim ke WA Tamu**, **Laporan Penjualan (Harian/Mingguan/Bulanan/Per User)**, CRUD Menu (+ upload foto), CRUD Kategori Custom, CRUD Stok Barang, Pengaturan Toko/Hotel (termasuk custom logo & versi `app_version`), Kelola Pengguna, Audit Log, dan Ganti Password (min. 6 karakter).

---

## ZONA BAWAH: MASTER CONTEXT & LOGIKA SISTEM TERKINI (LIVING CONTEXT)

- **UI/UX & Performa:**
  - Gaya *MRstudio* (`#FFFFFF`, `#EAF5F0`, `#0F5E44`), footer terikat di bawah (`position: fixed`), navigasi staf multi-baris (tanpa scroll horizontal), tombol refresh ikon SVG, serta **Client-Side In-Memory Cache + Optimistic UI** (perpindahan menu instan 0 ms).
  - Nama kategori hanya tampil pada judul grup (tidak diulang di dalam kartu menu).
- **Aturan & Validasi:**
  - Password minimal **6 karakter** (`change_password`, `user`, `login`).
  - Pengaturan `em_settings`: `hotel_name`, `app_version`, `hotel_tagline`, `hotel_wa`, `hotel_address`, `hotel_email`, `hotel_logo`, `show_image_services`.
