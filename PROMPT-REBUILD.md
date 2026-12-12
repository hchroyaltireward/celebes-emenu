# Master Prompt — Rebuild Aplikasi Celebes Hotel E-Menu dari Nol

Salin seluruh prompt di bawah ini jika suatu saat Anda ingin membuat ulang aplikasi ini dari awal:

```text
Buatkan aplikasi web Full-Stack "Hotel E-Menu Online" (Room Service, Drugstore, Laundry) yang responsif untuk PC dan Mobile, menggunakan arsitektur:
- Frontend: Single-file SPA (`public/index.html`) tanpa framework berat, dengan Client-Side In-Memory Cache & Optimistic UI agar perpindahan menu instan (0 ms) dan transaksi tidak terasa delay.
- Backend & Hosting: Cloudflare Workers + Static Assets (`wrangler.jsonc`, `src/worker.js`) dengan `nodejs_compat` (`node:crypto` scrypt + HMAC-SHA256) dan driver `@neondatabase/serverless` terhubung ke Neon PostgreSQL (region `aws-ap-southeast-1` Singapore).
- SPA Routing: URL `/admin` langsung membuka halaman Login Staf; halaman utama tamu menyembunyikan tombol login dari navbar dan hanya menyediakan ikon gembok kecil di footer.

1. DESAIN UI/UX (Clean White, Soft Mint & Deep Emerald):
   - Palet warna: Latar `#F8FBFA`, kartu `#FFFFFF`, aksen lembut `#EAF5F0`, warna utama Deep Emerald `#0F5E44`, teks `#172420`, font `Plus Jakarta Sans`.
   - Navbar tunggal di atas: Logo + Nama Hotel + Versi Aplikasi di kiri, tab layanan (`Room Service`, `Drugstore`, `Laundry`) di tengah.
   - Hero banner bersih + Floating Quick Bar berisi kotak pencarian menu (pencarian tidak boleh menghilangkan fokus ketik setelah 1 huruf).
   - Kartu menu dikelompokkan di bawah judul kategori masing-masing (jangan ulangi teks kategori di dalam kartu). Jika suatu layanan mengaktifkan foto DAN item memiliki foto, tampilkan foto; jika item belum memiliki foto, tampilkan teks saja tanpa kotak/placeholder kosong.
   - Ringkasan pesanan & checkout di sebelah kanan (PC) atau bawah dengan sticky mobile cart bar (HP): input Nomor Kamar manual (`101–105`, `201–211`, `301–311`), Nama Tamu, WhatsApp (`8–16` digit), catatan per item, checkbox persetujuan tagihan kamar saat check-out (tombol kirim redup/terkunci sebelum dicentang, berubah Emerald aktif setelah dicentang), serta tombol kirim konfirmasi WhatsApp dengan format pesan yang rapi dan lengkap.
   - Trust Strip horizontal minimalis dengan ikon SVG tipis.
   - Footer berbentuk kapsul mengambang bulat Deep Emerald (`border-radius: 20px`) yang dikunci (`position: fixed`) agar selalu tampil di bagian bawah saat di-scroll.

2. SKEMA DATABASE NEON POSTGRESQL:
   - `em_users(phone PK, name, role CHECK('plus','inventory','cashier'), hash, active, permissions jsonb, session_id, session_device, session_at)`
   - `em_items(id PK, service, category, name, price, stock, active, photo)`
   - `em_categories(id serial PK, service, name, UNIQUE(service,name))`
   - `em_settings(key PK, value)` -> menyimpan `hotel_name`, `app_version`, `hotel_tagline`, `hotel_wa`, `hotel_address`, `hotel_email`, `hotel_logo`, `show_image_services`.
   - `em_orders(id uuid PK, room, guest, wa, service, items jsonb, total, status CHECK('pending','confirmed','cancelled'), bill UNIQUE, reason, created, actor, updated)`
   - `em_audit(id identity PK, actor, action, detail jsonb, created)`

3. KEAMANAN, SINGLE SESSION & PORTAL STAF:
   - Session cookie `em_session` (HMAC-SHA256, HttpOnly, SameSite=Strict, Secure di HTTPS).
   - Persistent session: refresh atau pindah menu tidak logout otomatis (hanya logout saat klik tombol Keluar).
   - Single Session Lock: 1 akun hanya bisa login di 1 perangkat. Jika akun masih aktif di perangkat lain, tampilkan info perangkat & waktu login serta tombol "Kick & Masuk di Sini" (`force: true`) yang memutus sesi lama dan mencatat audit `kick_session`.
   - Password minimal 6 karakter dan setiap user bisa ganti password sendiri (`change_password`).
   - Portal Staf dengan navigasi multi-baris rapi (tanpa scroll horizontal) & tombol refresh ikon SVG:
     1) Dashboard dengan 4 kartu KPI yang bisa diklik menuju daftar transaksi terkait.
     2) Proses Pesanan: `Menunggu Konfirmasi` (Konfirmasi / Batalkan dengan alasan), `Siap Input POS` (Input Nota POS otomatis potong stok), `Sudah Input POS`, `Dibatalkan`, `Semua Transaksi`.
     3) Nota Digital Premium (header emerald, metadata grid, total, tombol **Cetak** & **Kirim ke WA Tamu**).
     4) Laporan Penjualan (Harian / Mingguan / Bulanan / Semua + Rekap Per User/Kasir).
     5) CRUD Menu Lengkap (+ upload & kompresi foto otomatis di browser).
     6) CRUD Kategori Custom per layanan.
     7) CRUD Stok Barang (+ koreksi stok dengan alasan wajib).
     8) Pengaturan Data Toko/Hotel (ubah nama, versi aplikasi, logo, kontak, & checklist layanan yang menampilkan foto).
     9) Kelola Pengguna & Checklist Hak Akses Modul (`orders_process`, `orders_pos`, `orders_report`, `menu_crud`, `category_crud`, `stock_crud`, `store_settings`, `users_manage`, `audit_view`).
     10) Riwayat Aktivitas Staf (log audit mudah dibaca).
```

