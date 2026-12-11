# Rencana Revisi UI/UX & Data Dummy — Celebes E-Menu V.1.54

Dokumen ini merangkum pemahaman saya terhadap 4 poin revisi yang Anda minta sebelum ada file kode yang diubah.

---

## 1. Pembuatan File Dummies Semua Menu
**Tujuan:** Menyediakan data dummy lengkap untuk seluruh katalog menu agar tampilan dapat diuji, di-preview secara lokal, dan dikembangkan tanpa harus selalu terhubung ke database Neon.

**Rencana Implementasi:**
- Membuat file `dummies-menu.json` (atau `dummies-menu.js`) yang berisi **seluruh 90 item menu** dari `02-catalog.sql` mencakup 3 layanan utama:
  - `room` (Room Service: Cemilan, Nasi, Mie, Instant, Promosi Bulanan, Paket, dll.)
  - `drugstore` (Drugstore)
  - `laundry` (Laundry)
- Setiap item dilengkapi field standar API (`id`, `service`, `category`, `name`, `price`, `stock`, `active`) serta properti pendukung UI dummy (seperti deskripsi singkat & ikon/tag visual kategori).
- Menambahkan mode fallback/preview otomatis di frontend: jika API `/api/index?action=catalog` belum tersedia saat preview lokal, halaman tetap bisa menampilkan seluruh menu dari file dummy (dengan penanda status *Preview Mode* agar tidak tertukar dengan data live).

---

## 2. Perbaikan Tampilan Mobile dan PC agar Lebih Menarik
**Tujuan:** Membuat pengalaman penggunaan terasa nyaman, proporsional, dan modern baik di layar HP maupun layar desktop/PC.

**Rencana Implementasi:**
- **Tampilan PC / Desktop:**
  - Header/Navbar horizontal yang rapi: logo di kiri, tautan navigasi di tengah, tombol aksi (*Akses Staf* / *Keranjang*) di kanan.
  - Grid kartu menu 3–4 kolom dengan proporsi kartu yang seimbang.
  - Panel ringkasan pesanan & form tamu dibuat lebih mudah dijangkau (layout 2 kolom atau panel samping/sticky) sehingga tamu tidak perlu scroll terlalu jauh setelah memilih menu.
- **Tampilan Mobile:**
  - Grid responsif yang lega (tidak sempit atau terpotong), padding nyaman, dan ukuran teks yang pas dibaca di layar kecil.
  - Mengganti input angka (`<input type="number">`) dengan tombol stepper **`-` / `+`** yang besar dan ramah sentuhan jari.
  - Menambahkan **Sticky Bottom Cart Bar** di bagian bawah layar HP yang menampilkan jumlah item & estimasi total, serta tombol cepat menuju form konfirmasi pesanan.

---

## 3. Perbaikan Navigasi Menu & Tampilannya agar Lebih Rapi
**Tujuan:** Mempermudah tamu mencari menu dari 90 item yang ada, serta merapikan navigasi halaman staf.

**Rencana Implementasi:**
- **Navigasi Layanan & Sub-Kategori:**
  - Tab layanan utama (`Room Service`, `Drugstore`, `Laundry`) dibuat lebih jelas dan terpisah dari tombol *Akses Staf*.
  - Menambahkan **filter sub-kategori** (misal: `Semua`, `Cemilan`, `Nasi`, `Mie`, `Instant`, `Paket`, `Minuman`, dll.) dalam bentuk chip/pill yang bisa di-scroll horizontal di mobile.
  - Menambahkan **kotak pencarian cepat** (*Cari menu...*) agar tamu bisa langsung menemukan makanan/barang tertentu tanpa scroll panjang.
- **Navigasi Staf:**
  - Merapikan tab navigasi dashboard staf menjadi kelompok yang bersih dengan indikator tab aktif yang jelas serta badge ringkas untuk pesanan masuk/belum input POS.

---

## 4. Perbaikan UI/UX Mengikuti Desain Lampiran (Lebih Soft & Menarik)
**Tujuan:** Mengubah nuansa desain dari tema gelap burgundy sebelumnya menjadi **cerah, lembut (soft), hangat, dan playful editorial** sesuai gambar referensi (*Solar Pop Studio*).

**Rencana Penyesuaian Visual:**
- **Palet Warna Soft & Hangat:**
  - **Latar Utama:** Warm Cream / Soft Ivory (`#FAF4EB` / `#FFF8F0`) yang bersih dan nyaman di mata.
  - **Warna Aksen Lembut:** Soft Coral / Sunset Orange (`#FF5A36` / `#FF6B4A`), Pastel Peach (`#FFE5D4`), Blush Pink (`#FF85AD`), dan Warm Amber (`#FFBE76`) untuk highlight kartu, badge, dan tombol utama.
  - **Teks:** Espresso / Dark Charcoal (`#2B211E` dan `#6E5A54`) agar kontras tetap tinggi tapi terasa lembut.
- **Tipografi & Bentuk Elemen:**
  - Perpaduan font display bold yang tegas namun ramah (*Plus Jakarta Sans* / *Fredoka*) dengan aksen tulisan tangan/script ringan (*Caveat* / *Dancing Script*) pada sub-judul untuk kesan *warm hospitality*.
  - Kartu menu dan panel form menggunakan sudut membulat lembut (`20px`–`24px`), border tipis pastel, bayangan halus (*soft shadow*), dan blok highlight berwarna coral/peach seperti bagian *Selected Works* & *Experience by the Numbers* pada gambar referensi.
- **Keutuhan Sistem:**
  - Seluruh fungsi backend (`/api/index`), format data pesanan, validasi kamar/WhatsApp, login staf, dan input POS **tetap dipertahankan 100% sama**.

---

> **Status:** Belum ada file aplikasi yang diubah. Jika rencana di atas sudah sesuai dengan maksud Anda, silakan konfirmasi agar saya mulai eksekusi revisinya.

