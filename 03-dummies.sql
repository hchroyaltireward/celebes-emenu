-- Data dummy contoh untuk UAT / pengujian Celebes E-Menu V.1.54
-- Aman dijalankan berulang kali (non-destruktif).
BEGIN;

-- 1. Contoh akun staf (plus, cashier, inventory)
-- Password demo:
--   081212127688 (Jimmie / plus)     : Celebes#0d6b6c07bef4
--   081200000001 (Kasir / cashier)   : KasirCelebes#2026
--   081200000002 (Gudang / inventory): GudangCelebes#2026
INSERT INTO em_users(phone, name, role, hash, active) VALUES
  ('081212127688', 'Jimmie', 'plus', '5d28bf2ed03deb018798e7c051cf4ac3:57dd29a375d2f0fbadc482c3b6e5ecbf14c437c5dbaa12c204b2aef1a66613c46ac773a93fd22dc1ca2401c5f56ff4623db8672083b5c62c490e98b739fbe57a', true),
  ('081200000001', 'Kasir Shift 1', 'cashier', 'bacbcad7417df2603dd939d75a23a5b2:abaf62a90dfeae7cf8c578800a7e3adcb13f714e4b7ae2b4aa2a5a5821388cf03f5f148678ac53fdbd0dfcdf30cf4ea7465ad99515bbd4dd1a242cd9192cc637', true),
  ('081200000002', 'Staf Gudang', 'inventory', 'c6697aa31c55bad9665d2c88330f1be7:6e84b7a001fb3c3eb652b42669f4e7f664a1d5efddcbeec9f7a458c1c99829e398cff7fee558646b57e09221a1fffa18df77a8b7f4f1ab8ff39cb36145c0ee7c', true)
ON CONFLICT (phone) DO NOTHING;

-- 2. Inisialisasi stok awal contoh untuk item Minuman & Drugstore yang belum diatur
UPDATE em_items
SET stock = 20
WHERE category IN ('Minuman', 'Drugstore') AND stock IS NULL;

-- 3. Contoh pesanan tamu di berbagai status (pending, confirmed, pos, cancelled)
INSERT INTO em_orders(id, room, guest, wa, service, items, total, status, bill, reason, created, actor, updated) VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    '201',
    'Budi Santoso',
    '081234567890',
    'room',
    '[{"id":"9","name":"Nasi Goreng Merah","price":32000,"qty":1,"note":"Sedikit pedas"},{"id":"1","name":"Kentang Goreng","price":22000,"qty":1,"note":""}]'::jsonb,
    54000,
    'pending',
    NULL,
    NULL,
    now() - interval '25 minutes',
    NULL,
    NULL
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    '103',
    'Siti Rahma',
    '081355556666',
    'drugstore',
    '[{"id":"68","name":"Tolak Angin","price":10000,"qty":2,"note":""}]'::jsonb,
    20000,
    'pending',
    NULL,
    NULL,
    now() - interval '15 minutes',
    NULL,
    NULL
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    '305',
    'Andi Wijaya',
    '081199998888',
    'room',
    '[{"id":"29","name":"Ayam Penyet + nasi & air mineral","price":40000,"qty":2,"note":"Sambal dipisah"}]'::jsonb,
    80000,
    'confirmed',
    NULL,
    NULL,
    now() - interval '1 hour',
    '081200000001',
    now() - interval '50 minutes'
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    '208',
    'Dewi Lestari',
    '082144443333',
    'room',
    '[{"id":"15","name":"Bubur Ayam","price":26000,"qty":1,"note":"Tanpa seledri"}]'::jsonb,
    26000,
    'confirmed',
    'POS-202612-001',
    NULL,
    now() - interval '3 hours',
    '081200000001',
    now() - interval '2 hours 40 minutes'
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    '102',
    'Rizky Pratama',
    '085277771111',
    'laundry',
    '[{"id":"75","name":"Cuci & Setrika Kemeja","price":15000,"qty":2,"note":""}]'::jsonb,
    30000,
    'confirmed',
    'POS-202612-002',
    NULL,
    now() - interval '5 hours',
    '081200000001',
    now() - interval '4 hours 30 minutes'
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    '309',
    'Hendra Gunawan',
    '081922223333',
    'room',
    '[{"id":"3","name":"Pisang Goreng Coklat & Keju","price":28000,"qty":1,"note":""}]'::jsonb,
    28000,
    'cancelled',
    NULL,
    'Tamu membatalkan lewat telepon kamar sebelum dimasak',
    now() - interval '2 hours',
    '081200000001',
    now() - interval '1 hour 50 minutes'
  )
ON CONFLICT (id) DO NOTHING;

-- 4. Contoh riwayat aktivitas staf (em_audit) hanya jika tabel audit masih kosong
INSERT INTO em_audit(actor, action, detail, created)
SELECT v.actor, v.action, v.detail, v.created
FROM (VALUES
  ('081212127688', 'user', '{"phone":"081200000001","role":"cashier"}'::jsonb, now() - interval '6 hours'),
  ('081212127688', 'user', '{"phone":"081200000002","role":"inventory"}'::jsonb, now() - interval '5 hours 50 minutes'),
  ('081200000002', 'stock', '{"id":"68","stock":20,"before":null,"reason":"Stok awal opname Drugstore"}'::jsonb, now() - interval '4 hours'),
  ('081200000001', 'confirm', '{"id":"11111111-1111-4111-8111-111111111103","kind":"confirm"}'::jsonb, now() - interval '50 minutes'),
  ('081200000001', 'pos', '{"id":"11111111-1111-4111-8111-111111111104","kind":"pos","bill":"POS-202612-001"}'::jsonb, now() - interval '2 hours 40 minutes'),
  ('081200000001', 'cancel', '{"id":"11111111-1111-4111-8111-111111111106","kind":"cancel","reason":"Tamu membatalkan lewat telepon kamar"}'::jsonb, now() - interval '1 hour 50 minutes')
) AS v(actor, action, detail, created)
WHERE NOT EXISTS (SELECT 1 FROM em_audit LIMIT 1);

COMMIT;
