BEGIN;
INSERT INTO em_settings(key, value) VALUES
  ('app_version', 'E-Menu V.1.54'),
  ('hotel_logo', ''),
  ('show_image_services', 'room,drugstore')
ON CONFLICT (key) DO NOTHING;
COMMIT;

