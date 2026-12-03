UPDATE products
   SET images = jsonb_build_array('/uploads/seed/desi-ghee.jpeg')
 WHERE slug = 'raw-wildflower-honey';

UPDATE products
   SET images = jsonb_build_array('/uploads/seed/mix-achar.jpeg')
 WHERE slug = 'wild-forest-honey';

UPDATE products
   SET images = jsonb_build_array('/uploads/seed/gajar-murabba.jpeg')
 WHERE slug = 'acacia-honey';

UPDATE products
   SET images = jsonb_build_array('/uploads/seed/sarso-saag.jpeg')
 WHERE slug = 'grass-fed-organic-butter';

UPDATE products
   SET images = jsonb_build_array('/uploads/seed/pure-makhan.jpg')
 WHERE slug = 'cultured-farm-butter';

UPDATE products
   SET images = jsonb_build_array('/uploads/seed/pure-khoya.jpg')
 WHERE slug = 'the-gold-duo';

UPDATE products
   SET images = jsonb_build_array('/uploads/seed/pure-milk-cream.jpg')
 WHERE slug = 'family-breakfast-hamper';

UPDATE products
   SET images = jsonb_build_array('/uploads/seed/pure-honey.jpg')
 WHERE slug = 'dummy-new-arrival-honey';
