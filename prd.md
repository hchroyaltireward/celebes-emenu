# PRD & Master Context — Celebes Hotel E-Menu

---

## ZONA ATAS: SPESIFIKASI KEBUTUHAN PRODUK (BLUEPRINT)

1. **Nama Projek & Arsitektur:**
   - **Celebes Hotel E-Menu** — Aplikasi pemesanan layanan kamar (*Room Service*, *Drugstore*, *Laundry*) + Portal Manajemen Staf.
   - **Hosting & Runtime:** **Cloudflare Workers + Static Assets** (`wrangler.jsonc`, `src/worker.js`, `public/index.html`) menggunakan `@neondatabase/serverless` ke Neon PostgreSQL (`aws-ap-southeast-1` Singapore). **0% kuota Vercel terpakai.**
   - **URL Live:** `https://celebes-emenu.next-tmp.workers.dev` (Akses Staf eksklusif via `/admin` atau `#admin`; tidak ada link login di halaman tamu/footer).
   - **Monitoring & Kuota Cloudflare:** Dashboard `https://dash.cloudflare.com` (akun `salala.tayiban@gmail.com`) → *Workers & Pages* → `celebes-emenu` (Free Plan: 100.000 API requests/hari, Static Assets gratis & unlimited).
2. **Fitur Utama:**
   - **Single Session Lock:** 1 akun staf hanya aktif di 1 perangkat; login baru bisa **Kick & Masuk di Sini**.
   - **Tamu:** Navigasi layanan berlabel custom, pencarian tanpa kehilangan fokus, kartu tanpa foto tampil teks saja, persetujuan check-out dengan tombol responsif, nomor kamar manual, konfirmasi WA rapi, serta **footer kapsul terpadu** (Trust Strip + Bar Emerald Hotel) yang selalu tampil di bawah.
   - **Staf (`/admin`):** Dashboard KPI klik-aktif, proses *Menunggu Konfirmasi*, Input POS, **Nota Digital Premium + WA Format Rapi + Cetak**, **Laporan Penjualan**, CRUD Menu (+ upload foto), **CRUD Kategori dikelompokkan per layanan**, CRUD Stok, Pengaturan Hotel (+ custom label 3 layanan, logo, versi, checklist gambar), Kelola Pengguna (+ checklist hak akses), Audit Log, dan Ganti Password (min. 6 karakter).

---

## ZONA BAWAH: MASTER CONTEXT & LOGIKA SISTEM TERKINI (LIVING CONTEXT)

- **Settings (`em_settings`):** `hotel_name`, `app_version`, `hotel_tagline`, `hotel_wa`, `hotel_address`, `hotel_email`, `hotel_logo`, `show_image_services`, `label_room`, `label_drugstore`, `label_laundry`.
- **Master Prompt Rebuild:** Tersedia di `PROMPT-REBUILD.md`.
