ALTER TABLE products
  ADD COLUMN is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN rating_average NUMERIC(2,1) NOT NULL DEFAULT 0 CHECK (rating_average BETWEEN 0 AND 5),
  ADD COLUMN rating_count INTEGER NOT NULL DEFAULT 0 CHECK (rating_count >= 0),
  ADD COLUMN sale_ends_at TIMESTAMPTZ;

CREATE INDEX idx_products_featured ON products(is_featured, popularity DESC) WHERE is_active;

ALTER TABLE categories
  ADD COLUMN image_url TEXT,
  ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;

CREATE TABLE banners (
  id          SERIAL PRIMARY KEY,
  seed_key    TEXT UNIQUE,
  eyebrow     TEXT NOT NULL DEFAULT '',
  headline    TEXT NOT NULL,
  subtext     TEXT NOT NULL DEFAULT '',
  button_text TEXT NOT NULL DEFAULT 'Shop now',
  button_link TEXT NOT NULL DEFAULT '/shop',
  image_url   TEXT NOT NULL,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_banners_active_order ON banners(is_active, sort_order, id);

CREATE TABLE reviews (
  id             SERIAL PRIMARY KEY,
  seed_key       TEXT UNIQUE,
  product_id     INTEGER REFERENCES products(id) ON DELETE SET NULL,
  name           TEXT NOT NULL,
  email          TEXT NOT NULL,
  product_bought TEXT NOT NULL DEFAULT '',
  rating         SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body           TEXT NOT NULL CHECK (length(trim(body)) > 0),
  status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_reviews_status_created ON reviews(status, created_at DESC);
CREATE INDEX idx_reviews_product_status ON reviews(product_id, status);

CREATE TABLE contact_messages (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  message    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_contact_messages_created ON contact_messages(created_at DESC);
