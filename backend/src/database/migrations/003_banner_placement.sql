ALTER TABLE banners
  ADD COLUMN placement TEXT NOT NULL DEFAULT 'hero'
    CHECK (placement IN ('hero', 'campaign'));

CREATE INDEX idx_banners_placement_active_order
  ON banners(placement, is_active, sort_order, id);
