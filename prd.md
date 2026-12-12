# PRD & Master Context — Celebes Hotel E-Menu V.1.54

---

## ZONA ATAS: SPESIFIKASI KEBUTUHAN PRODUK (BLUEPRINT)

1. **Nama Projek & Problem Statement:**
   - **Celebes Hotel E-Menu V.1.54** — Sistem pemesanan layanan kamar hotel (*Room Service*, *Drugstore*, *Laundry*) berbasis web untuk tamu dan portal manajemen penuh (CRUD Pesanan, Menu, Kategori, Stok, Pengguna/Hak Akses, Data Toko/Hotel) untuk staf.
2. **Peran & Hak Akses Pengguna:**
   - **Tamu Hotel:** Melihat katalog per layanan & kategori, mencari menu, menginput catatan item, memasukkan nomor kamar manual (`101–105`, `201–211`, `301–311`), dan mengirim pesanan ke tagihan kamar.
   - **Staf (`plus`, `cashier`, `inventory` + Checklist Hak Akses Modul `permissions`):**
     - `orders_process`: Memproses pesanan *Menunggu Konfirmasi* (Konfirmasi / Batalkan).
     - `orders_pos`: Input nomor nota POS (otomatis mengurangi stok).
     - `orders_report`: Melihat laporan transaksi & pembatalan.
     - `menu_crud`: CRUD menu di *Room Service*, *Drugstore*, *Laundry* termasuk upload/URL foto.
     - `category_crud`: CRUD kategori custom per layanan.
     - `stock_crud`: CRUD stok barang.
     - `store_settings`: Mengubah profil & kontak hotel/toko.
     - `users_manage`: CRUD akun staf & checklist hak akses modul.
     - `audit_view`: Melihat log aktivitas staf.
     - Semua staf yang login dapat mengganti password sendiri (`change_password`).
3. **Basis Data (`01-schema.sql`, `02-catalog.sql`, `03-dummies.sql`, `04-upgrade.sql`):**
   - `em_users(phone, name, role, hash, active, permissions)`
   - `em_items(id, service, category, name, price, stock, active, photo)`
   - `em_categories(id, service, name)`
   - `em_settings(key, value)`
   - `em_orders(id, room, guest, wa, service, items, total, status, bill, reason, created, actor, updated)`
   - `em_audit(id, actor, action, detail, created)`

---

## ZONA BAWAH: MASTER CONTEXT & LOGIKA SISTEM TERKINI (LIVING CONTEXT)

- **UI/UX Aktif:** Gaya *MRstudio* (**Clean White `#FFFFFF`**, **Soft Mint `#EAF5F0`**, **Deep Emerald `#0F5E44`**), navbar tunggal dengan tombol `Login Staf` / `Dashboard Staf`, floating quick bar dengan pencarian anti-lost-focus (`renderMenuGrid()` terpisah), kartu menu dengan foto atau placeholder SVG kategori, trust strip horizontal, dan footer hotel dinamis.
- **Session & Keamanan:** Cookie `em_session` (HMAC-SHA256, `HttpOnly`, `SameSite=Strict`, `Secure` kondisional HTTPS). Frontend mengecek `?action=me` dan `sessionStorage` saat dimuat agar pindah menu atau refresh **tidak logout otomatis**.
- **Hosting & Database:** Live di `https://celebes-emenu.vercel.app` terhubung ke Neon Singapore (`celebes-emenu-db`).
