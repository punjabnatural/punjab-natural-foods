UPDATE products AS p
SET images = (
  SELECT jsonb_agg(
    CASE
      WHEN image #>> '{}' ILIKE '/uploads/hero-3.jpg'
        THEN to_jsonb('/images/hero/hero-3.jpg'::text)
      WHEN image #>> '{}' LIKE '/uploads/seed/%'
        THEN to_jsonb(replace(image #>> '{}', '/uploads/seed/', '/images/store/'))
      WHEN image #>> '{}' LIKE '/uploads/%'
        THEN to_jsonb(replace(image #>> '{}', '/uploads/', '/images/uploads/'))
      ELSE image
    END
    ORDER BY ordinal
  )
  FROM jsonb_array_elements(p.images) WITH ORDINALITY AS item(image, ordinal)
)
WHERE p.images::text LIKE '%/uploads/%';

UPDATE categories
SET image_url = CASE
  WHEN image_url ILIKE '/uploads/hero-3.jpg'
    THEN '/images/hero/hero-3.jpg'
  WHEN image_url LIKE '/uploads/seed/%'
    THEN replace(image_url, '/uploads/seed/', '/images/store/')
  ELSE replace(image_url, '/uploads/', '/images/uploads/')
END
WHERE image_url LIKE '/uploads/%';

UPDATE banners
SET image_url = CASE
  WHEN image_url ILIKE '/uploads/hero-3.jpg'
    THEN '/images/hero/hero-3.jpg'
  WHEN image_url LIKE '/uploads/seed/%'
    THEN replace(image_url, '/uploads/seed/', '/images/store/')
  ELSE replace(image_url, '/uploads/', '/images/uploads/')
END
WHERE image_url LIKE '/uploads/%';

UPDATE banners
SET image_url = '/images/hero/hero-3.jpg'
WHERE seed_key = 'seed-honey';
