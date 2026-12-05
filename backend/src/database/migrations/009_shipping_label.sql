ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS tracking_number TEXT;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS weight_kg NUMERIC(8,3) NOT NULL DEFAULT 0.5 CHECK (weight_kg > 0);

INSERT INTO settings(key, value)
VALUES ('company_city', '')
ON CONFLICT (key) DO NOTHING;
