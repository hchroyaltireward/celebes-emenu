-- Migrasi non-destruktif untuk fitur CRUD lengkap, foto menu, kategori custom,
-- pengaturan toko/hotel, dan checklist hak akses modul staf.
BEGIN;

ALTER TABLE em_users
  ADD COLUMN IF NOT EXISTS permissions jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE em_items
  ADD COLUMN IF NOT EXISTS photo text;

CREATE TABLE IF NOT EXISTS em_categories (
  id serial PRIMARY KEY,
  service text NOT NULL CHECK (service IN ('room', 'drugstore', 'laundry')),
  name text NOT NULL,
  UNIQUE (service, name)
);

CREATE TABLE IF NOT EXISTS em_settings (
  key text PRIMARY KEY,
  value text NOT NULL
);

INSERT INTO em_settings(key, value) VALUES
  ('hotel_name', 'Celebes Hotel'),
  ('hotel_tagline', 'Nikmati layanan kamar, drugstore, dan laundry langsung dari kenyamanan kamar Anda.'),
  ('hotel_wa', '6282189001285'),
  ('hotel_address', 'Jl. Celebes No. 1, Makassar'),
  ('hotel_email', 'concierge@celebeshotel.id')
ON CONFLICT (key) DO NOTHING;

INSERT INTO em_categories(service, name)
SELECT DISTINCT service, category FROM em_items
ON CONFLICT (service, name) DO NOTHING;

UPDATE em_users
SET permissions = '["orders_process","orders_pos","orders_report","menu_crud","stock_crud","category_crud","store_settings","users_manage","audit_view"]'::jsonb
WHERE role = 'plus' AND (permissions IS NULL OR jsonb_array_length(permissions) = 0);

UPDATE em_users
SET permissions = '["orders_process","orders_pos","orders_report"]'::jsonb
WHERE role = 'cashier' AND (permissions IS NULL OR jsonb_array_length(permissions) = 0);

UPDATE em_users
SET permissions = '["stock_crud","menu_crud","category_crud","orders_report"]'::jsonb
WHERE role = 'inventory' AND (permissions IS NULL OR jsonb_array_length(permissions) = 0);

COMMIT;
