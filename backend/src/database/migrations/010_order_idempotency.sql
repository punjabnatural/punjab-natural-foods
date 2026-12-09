ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS idempotency_key_hash TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idempotency_key_hash_unique
  ON orders(idempotency_key_hash)
  WHERE idempotency_key_hash IS NOT NULL;
