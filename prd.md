# PRD & Master Context — Celebes Hotel E-Menu

---

## ZONA ATAS: SPESIFIKASI KEBUTUHAN PRODUK (BLUEPRINT)

1. **Nama Projek & Arsitektur:**
   - **Celebes Hotel E-Menu** — Aplikasi pemesanan layanan kamar (*Room Service*, *Drugstore*, *Laundry*) + Portal Manajemen Staf.
   - **Hosting & Runtime:** **Cloudflare Workers + Static Assets** (`wrangler.jsonc`, `src/worker.js`, `public/index.html`) menggunakan `@neondatabase/serverless` ke Neon PostgreSQL (`aws-ap-southeast-1` Singapore). **0% kuota Vercel terpakai.**
   - **URL Live:** `https://celebes-emenu.next-tmp.workers.dev` (Akses Staf: `/admin` atau ikon gembok di footer).
2. **Peran, Keamanan & Fitur Utama:**
   - **Single Session Lock:** 1 akun staf hanya dapat aktif di 1 perangkat (`session_id`, `session_device`, `session_at`). Login pada perangkat baru menampilkan info perangkat aktif dan tombol **Kick & Masuk di Sini** (`kick_session`).
   - **Tamu:** Navigasi layanan bersih, pencarian cepat tanpa kehilangan fokus, kartu tanpa foto tampil teks saja (tanpa placeholder kosong), persetujuan check-out dengan tombol responsif, nomor kamar manual, konfirmasi WA terstruktur, dan footer kapsul mengambang yang terkunci di bawah.
   - **Staf (`plus`, `cashier`, `inventory` + checklist `permissions`):** Dashboard interaktif (KPI bisa diklik), proses pesanan *Menunggu Konfirmasi*, Input POS, **Nota Digital Premium (Cetak & Kirim ke WA Tamu)**, **Laporan Penjualan (Harian/Mingguan/Bulanan/Per User)**, CRUD Menu (+ upload foto), CRUD Kategori Custom, CRUD Stok Barang, Pengaturan Toko/Hotel (custom logo & versi `app_version`), Kelola Pengguna, Audit Log, dan Ganti Password (min. 6 karakter).

---

## ZONA BAWAH: MASTER CONTEXT & LOGIKA SISTEM TERKINI (LIVING CONTEXT)

- **UI/UX & Performa:**
  - Gaya *MRstudio* (`#FFFFFF`, `#EAF5F0`, `#0F5E44`), footer kapsul bulat mengambang tetap di bawah (`position: fixed`), navigasi staf multi-baris (tanpa scroll horizontal), tombol refresh ikon SVG, serta **Client-Side In-Memory Cache + Optimistic UI**.
  - Nama kategori hanya tampil pada judul grup; item tanpa foto tampil teks saja.
- **Dokumentasi Prompt:** Master prompt lengkap untuk rebuild tersedia di `PROMPT-REBUILD.md`.
