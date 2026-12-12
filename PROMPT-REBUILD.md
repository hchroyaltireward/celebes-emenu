# Master Prompt — Rebuild Aplikasi Celebes Hotel E-Menu dari Nol (Latest)

Salin seluruh prompt di bawah ini jika suatu saat Anda ingin membuat ulang aplikasi ini dari awal:

```text
Buatkan aplikasi web Full-Stack "Hotel E-Menu Online" (Room Service, Drugstore, Laundry) yang responsif untuk PC dan Mobile, menggunakan arsitektur:
- Frontend: Single-file SPA (`public/index.html`) tanpa framework berat, dengan Client-Side In-Memory Cache & Optimistic UI agar perpindahan menu instan (0 ms) dan transaksi tidak terasa delay.
- Backend & Hosting: Cloudflare Workers + Static Assets (`wrangler.jsonc`, `src/worker.js`) dengan `nodejs_compat` (`node:crypto` scrypt + HMAC-SHA256) dan driver `@neondatabase/serverless` terhubung ke Neon PostgreSQL (region `aws-ap-southeast-1` Singapore). 0% kuota Vercel.
- SPA Routing: URL `/admin` (atau `/#admin`) langsung membuka halaman Login Staf. Halaman utama tamu 100% bersih tanpa tombol maupun tautan login staf di navbar maupun footer.

1. DESAIN UI/UX (Clean White, Soft Mint & Deep Emerald):
   - Palet warna: Latar `#F8FBFA`, kartu `#FFFFFF`, aksen lembut `#EAF5F0`, warna utama Deep Emerald `#0F5E44`, teks `#172420`, font `Plus Jakarta Sans`.
   - Navbar tunggal di atas: Logo (bisa upload) + Nama Hotel + Versi Aplikasi custom di kiri, tab layanan dengan label yang dapat di-custom dari halaman admin (`label_room`, `label_drugstore`, `label_laundry`) di tengah.
   - Hero banner bersih + Floating Quick Bar berisi kotak pencarian menu (input tidak boleh kehilangan fokus ketik setelah 1 huruf).
   - Kartu menu dikelompokkan di bawah judul kategori masing-masing (tanpa mengulang teks kategori di dalam kartu). Untuk semua layanan dan kategori, jika item belum memiliki foto maka hanya tampil teks saja tanpa kotak/placeholder kosong.
   - Ringkasan pesanan & checkout: Nomor Kamar input manual (`101–105`, `201–211`, `301–311`), Nama Tamu, WhatsApp (`8–16` digit), catatan per item, checkbox persetujuan tagihan kamar saat check-out (tombol kirim redup/terkunci sebelum dicentang, berubah Emerald aktif setelah dicentang), serta konfirmasi WA terstruktur.
   - Footer Terpadu Kapsul Mengambang (`position: fixed; bottom: 12px; border-radius: 20px`) yang selalu tampil saat di-scroll: baris atas putih berisi 4 poin keunggulan (*90+ Pilihan Menu, 3 Layanan, 24/7 Antar ke Kamar, Check-Out*), dan baris bawah Deep Emerald berisi Nama Hotel, Alamat, Email, dan WhatsApp (tanpa tautan login staf).

2. SKEMA DATABASE NEON POSTGRESQL:
   - `em_users(phone PK, name, role CHECK('plus','inventory','cashier'), hash, active, permissions jsonb, session_id, session_device, session_at)`
   - `em_items(id PK, service, category, name, price, stock, active, photo)`
   - `em_categories(id serial PK, service, name, UNIQUE(service,name))`
   - `em_settings(key PK, value)` -> menyimpan `hotel_name`, `app_version`, `hotel_tagline`, `hotel_wa`, `hotel_address`, `hotel_email`, `hotel_logo`, `show_image_services`, `label_room`, `label_drugstore`, `label_laundry`.
   - `em_orders(id uuid PK, room, guest, wa, service, items jsonb, total, status CHECK('pending','confirmed','cancelled'), bill UNIQUE, reason, created, actor, updated)`
   - `em_audit(id identity PK, actor, action, detail jsonb, created)`

3. KEAMANAN, SINGLE SESSION & PORTAL STAF (`/admin`):
   - Cookie `em_session` (HMAC-SHA256, HttpOnly, SameSite=Strict, Secure di HTTPS).
   - Persistent session: refresh atau pindah menu tidak logout otomatis.
   - Single Session Lock: 1 akun hanya bisa login di 1 perangkat; jika masih aktif di perangkat lain, tampilkan info perangkat & waktu login serta tombol "Kick & Masuk di Sini" (`force: true`) yang memutus sesi lama dan mencatat audit `kick_session`.
   - Password minimal 6 karakter dan setiap user bisa ganti password sendiri (`change_password`).
   - Navigasi staf multi-baris rapi (tanpa scroll horizontal) dengan tombol refresh ikon SVG:
     1) Dashboard dengan 4 kartu KPI yang bisa diklik menuju daftar transaksi terkait.
     2) Proses Pesanan: `Menunggu Konfirmasi` (Konfirmasi / Batalkan dengan alasan), `Siap Input POS` (Input Nota POS otomatis potong stok), `Sudah Input POS`, `Dibatalkan`, `Semua Transaksi`.
     3) Nota Digital Premium (header emerald, grid metadata, total highlight, tombol **Cetak** & **Kirim ke WA Tamu** dengan format pesan WA terstruktur, salam hangat, dan garis pemisah `━━━━━━━━━━`).
     4) Laporan Penjualan (Harian / Mingguan / Bulanan / Semua + Rekap Per User/Kasir).
     5) CRUD Menu Lengkap (+ upload & kompresi foto otomatis di browser).
     6) CRUD Kategori Custom yang **dikelompokkan per layanan utama** (*Room Service*, *Drugstore*, *Laundry*) beserta jumlah kategori & item di dalamnya.
     7) CRUD Stok Barang (+ koreksi stok dengan alasan wajib).
     8) Pengaturan Data Toko/Hotel (nama, versi aplikasi, logo, kontak, custom label 3 layanan, & checklist layanan yang menampilkan foto).
     9) Kelola Pengguna & Checklist Hak Akses Modul.
     10) Riwayat Aktivitas Staf (log audit mudah dibaca).
```
