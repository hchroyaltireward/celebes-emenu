# PRD & Master Context — Celebes E-Menu V.1.54 Online

---

## ZONA ATAS: SPESIFIKASI KEBUTUHAN PRODUK (BLUEPRINT)

1. **Nama Projek & Problem Statement:**
   - **Celebes E-Menu V.1.54 Online** — Sistem pemesanan layanan kamar hotel (*Room Service*, *Drugstore*, *Laundry*) berbasis web untuk tamu dan portal manajemen pesanan/persediaan/POS untuk staf hotel.
2. **Peran Pengguna:**
   - **Tamu Hotel:** Melihat katalog, memilih item + catatan, memilih nomor kamar valid, dan mengirim pesanan ke tagihan kamar.
   - **Kasir (`cashier`):** Menerima pesanan masuk, konfirmasi/batalkan pesanan, dan menginput nomor nota POS (memotong stok otomatis).
   - **Admin Inventory (`inventory`):** Memantau dan melakukan koreksi stok fisik item `Minuman` & `Drugstore`.
   - **Admin Plus (`plus`):** Mengakses seluruh laporan, mengelola akun staf (maks 2 `plus`, 3 `inventory`, 1 `cashier`), dan memantau riwayat audit.
3. **Arsitektur & Lingkungan Kerja:**
   - **Frontend:** Single-file `index.html` (Warm Cream & Soft Pastel Coral UI/UX, responsif PC & Mobile).
   - **Backend:** Vercel Serverless Function (`api/index.js`, Node ESM + `pg`).
   - **Database:** Neon PostgreSQL (`aws-ap-southeast-1` Singapore).
   - **Hosting & Repo:** GitHub (`hchroyaltireward/celebes-emenu`) & Vercel (`https://celebes-emenu.vercel.app`).
4. **Basis Data (`01-schema.sql`, `02-catalog.sql`, `03-dummies.sql`):**
   - `em_users(phone, name, role, hash, active)`
   - `em_items(id, service, category, name, price, stock, active)`
   - `em_orders(id, room, guest, wa, service, items, total, status, bill, reason, created, actor, updated)`
   - `em_audit(id, actor, action, detail, created)`

---

## ZONA BAWAH: MASTER CONTEXT & LOGIKA SISTEM TERKINI (LIVING CONTEXT)

- **Status Arsitektur Aktif:**
  - Live Production di `https://celebes-emenu.vercel.app` terhubung ke Neon `celebes-emenu-db`.
  - Fallback preview lokal menggunakan `dummies-menu.json` (90 item).
- **Logika Bisnis & Aturan Validasi Terkini:**
  - Nomor kamar tamu dibatasi pada kamar valid: `101–105`, `201–211`, `301–311`.
  - Nomor WhatsApp wajib `8–16` digit angka (opsional awalan `+`).
  - Catatan per item (`note`) didukung hingga 300 karakter.
  - Session cookie `em_session` menggunakan HMAC-SHA256 + `HttpOnly` + `SameSite=Strict` + `Secure` kondisional (aktif di HTTPS, tetap berjalan di localhost HTTP).
  - Input Nota POS hanya dapat dilakukan pada pesanan berstatus `confirmed` yang belum memiliki `bill`, dan otomatis mengurangi `stock` item `Minuman`/`Drugstore`.
- **Log Pembaruan Resmi:**
  - **UI/UX Redesign:** Tema Warm Cream & Soft Pastel Coral/Peach/Blush, navbar layanan tunggal (tanpa duplikasi), filter sub-kategori + pencarian, stepper `-`/`+`, dan sticky bottom cart bar di mobile.
  - **Data Dummy & Perbaikan Alur:** Penambahan `03-dummies.sql` (`em_users`, `em_orders`, `em_audit`, stok awal), modal dialog & toast kustom pengganti `alert()`/`prompt()`, daftar staf & kuota role di *Kelola Pengguna*, serta tampilan log audit yang mudah dibaca.
