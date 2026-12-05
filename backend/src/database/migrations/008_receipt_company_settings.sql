INSERT INTO settings(key, value)
VALUES
  ('company_phone', COALESCE((SELECT value FROM settings WHERE key = 'contact_phone'), '')),
  ('company_email', COALESCE((SELECT value FROM settings WHERE key = 'contact_email'), '')),
  ('company_address', ''),
  ('company_website', 'https://punjabnaturalfoods.com')
ON CONFLICT (key) DO NOTHING;
