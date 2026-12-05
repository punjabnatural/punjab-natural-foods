import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import { pool, withTransaction } from './pool.js';
import { migrate } from './migrate.js';
import { config } from '../config.js';
import { invalidate, invalidateCatalog, redis, connectRedis } from '../redis/client.js';

const img = (name) => `/images/store/${name}`;
const heroImage = '/images/hero/hero-3.jpg';

const categories = [
  { name: 'Pure Honey', slug: 'pure-honey', description: 'Raw, unprocessed honey from trusted apiaries.', image: img('honey-500.svg'), sortOrder: 1 },
  { name: 'Organic Butter', slug: 'organic-butter', description: 'Small-batch butter churned from grass-fed cream.', image: img('butter-500.svg'), sortOrder: 2 },
  { name: 'Combo Packages', slug: 'combo-packages', description: 'Honey and butter, paired and gift-ready.', image: img('combo-gold.svg'), sortOrder: 3 },
  { name: 'Gift Sets', slug: 'gift-sets', description: 'Thoughtful, gift-ready sets for every occasion.', image: img('combo-family.svg'), sortOrder: 4 },
  { name: 'New Arrivals', slug: 'new-arrivals', description: 'The latest additions from Punjab Natural Foods.', image: img('wild-500.svg'), sortOrder: 5 },
];

const H = (suffix = '') => [
  { label: `250g Jar${suffix}`, g: 250 }, { label: `500g Jar${suffix}`, g: 500 }, { label: `1kg Family Pack${suffix}`, g: 1000 },
];

// price/discount/stock are per variant, in the order of the variant list
const products = [
  {
    cat: 'pure-honey', name: 'Dummy Wildflower Honey 500g', legacyName: 'Raw Wildflower Honey', slug: 'raw-wildflower-honey', popularity: 98,
    featured: true, rating: 4.9, reviewCount: 24, saleDays: 17,
    short: 'Golden, raw and unfiltered honey with a delicate floral finish.',
    description: 'Collected from wildflower meadows and bottled without heating or blending, so the natural enzymes, pollen and aroma stay intact. Smooth, mellow and perfect for tea, toast or straight from the spoon.',
    images: [img('desi-ghee.jpeg')],
    specs: { Origin: 'Punjab wildflower meadows', Type: 'Raw, unfiltered', Processing: 'Cold-extracted, never heated', 'Shelf life': '24 months', Storage: 'Cool, dry place' },
    variants: [
      { label: '250g Jar', g: 250, sku: 'HON-WF-250', price: 1100, disc: null, stock: 60 },
      { label: '500g Jar', g: 500, sku: 'HON-WF-500', price: 2000, disc: 1800, stock: 45 },
      { label: '1kg Family Pack', g: 1000, sku: 'HON-WF-1000', price: 3800, disc: 3400, stock: 8 },
    ],
  },
  {
    cat: 'pure-honey', name: 'Dummy Wild Forest Honey 500g', legacyName: 'Wild Forest Honey', slug: 'wild-forest-honey', popularity: 87,
    featured: true, rating: 4.8, reviewCount: 18,
    short: 'Dark, bold honey from wild forest blossoms with a rich, deep flavour.',
    description: 'Harvested from wild forest blossoms, this dark honey has a robust, slightly woody character and is prized for its depth. Raw and unpasteurised.',
    images: [img('mix-achar.jpeg')],
    specs: { Origin: 'Forest belt apiaries', Type: 'Raw, dark', Processing: 'Cold-extracted', 'Shelf life': '24 months', Storage: 'Cool, dry place' },
    variants: [
      { label: '250g Jar', g: 250, sku: 'HON-WD-250', price: 1400, disc: 1250, stock: 40 },
      { label: '500g Jar', g: 500, sku: 'HON-WD-500', price: 2600, disc: null, stock: 25 },
      { label: '1kg Family Pack', g: 1000, sku: 'HON-WD-1000', price: 4900, disc: null, stock: 0 },
    ],
  },
  {
    cat: 'pure-honey', name: 'Dummy Acacia Honey 500g', legacyName: 'Acacia Honey', slug: 'acacia-honey', popularity: 71,
    featured: false, rating: 4.7, reviewCount: 12,
    short: 'Light, clear and gentle. Slow to crystallise and naturally sweet.',
    description: 'A light-coloured honey with a clean, mild sweetness. Its high fructose content keeps it liquid for longer, making it a favourite for drizzling and sweetening drinks.',
    images: [img('gajar-murabba.jpeg')],
    specs: { Origin: 'Acacia groves', Type: 'Raw, light', Processing: 'Cold-extracted', 'Shelf life': '24 months', Storage: 'Cool, dry place' },
    variants: [
      { label: '250g Jar', g: 250, sku: 'HON-AC-250', price: 1250, disc: null, stock: 35 },
      { label: '500g Jar', g: 500, sku: 'HON-AC-500', price: 2300, disc: 2100, stock: 30 },
      { label: '1kg Family Pack', g: 1000, sku: 'HON-AC-1000', price: 4300, disc: null, stock: 14 },
    ],
  },
  {
    cat: 'organic-butter', name: 'Dummy Grass-Fed Organic Butter 500g', legacyName: 'Grass-Fed Organic Butter', slug: 'grass-fed-organic-butter', popularity: 93,
    featured: true, rating: 4.9, reviewCount: 31,
    short: 'Rich, creamy butter churned in small batches from grass-fed cream.',
    description: 'Made from the cream of grass-fed cows and churned slowly in small batches. Naturally golden, with a fresh, sweet-cream taste. No additives or preservatives.',
    images: [img('sarso-saag.jpeg')],
    specs: { Source: 'Grass-fed cow cream', Type: 'Unsalted', Ingredients: 'Cream only', 'Shelf life': '6 months refrigerated', Storage: 'Keep refrigerated' },
    variants: [
      { label: '250g Pack', g: 250, sku: 'BUT-GF-250', price: 900, disc: null, stock: 70 },
      { label: '500g Pack', g: 500, sku: 'BUT-GF-500', price: 1700, disc: 1550, stock: 50 },
      { label: '1kg Family Pack', g: 1000, sku: 'BUT-GF-1000', price: 3200, disc: 2900, stock: 9 },
    ],
  },
  {
    cat: 'organic-butter', name: 'Dummy Cultured Farm Butter 500g', legacyName: 'Cultured Farm Butter', slug: 'cultured-farm-butter', popularity: 76,
    featured: false, rating: 4.6, reviewCount: 14,
    short: 'Slow-cultured butter with a gentle tang and deep, nutty aroma.',
    description: 'Cream is cultured before churning, giving the butter a subtle tang and a more complex flavour. Excellent for baking, finishing sauces and fresh bread.',
    images: [img('pure-makhan.jpg')],
    specs: { Source: 'Farm cream', Type: 'Cultured, lightly salted', Ingredients: 'Cream, sea salt, live cultures', 'Shelf life': '5 months refrigerated', Storage: 'Keep refrigerated' },
    variants: [
      { label: '250g Pack', g: 250, sku: 'BUT-CF-250', price: 1000, disc: null, stock: 38 },
      { label: '500g Pack', g: 500, sku: 'BUT-CF-500', price: 1900, disc: null, stock: 22 },
      { label: '1kg Family Pack', g: 1000, sku: 'BUT-CF-1000', price: 3600, disc: 3300, stock: 5 },
    ],
  },
  {
    cat: 'combo-packages', name: 'Dummy Gold Duo Gift Set', legacyName: 'The Gold Duo', slug: 'the-gold-duo', popularity: 90,
    featured: true, rating: 5, reviewCount: 19,
    short: 'One jar of raw wildflower honey and one pack of grass-fed butter.',
    description: 'Our two bestsellers in one gift-ready set: Raw Wildflower Honey and Grass-Fed Organic Butter. A perfect pairing for breakfast tables and thoughtful gifting.',
    images: [img('pure-khoya.jpg')],
    specs: { Includes: 'Wildflower Honey + Grass-Fed Butter', Packaging: 'Gift-ready box', 'Shelf life': 'Honey 24 months, butter 6 months', Storage: 'Honey in pantry, butter refrigerated' },
    variants: [
      { label: '250g + 250g', g: 500, sku: 'CMB-GD-250', price: 1900, disc: 1700, stock: 30 },
      { label: '500g + 500g', g: 1000, sku: 'CMB-GD-500', price: 3500, disc: 3150, stock: 20 },
      { label: '1kg + 1kg Family Pack', g: 2000, sku: 'CMB-GD-1000', price: 6600, disc: 5900, stock: 6 },
    ],
  },
  {
    cat: 'gift-sets', name: 'Dummy Family Breakfast Gift Set', legacyName: 'Family Breakfast Hamper', slug: 'family-breakfast-hamper', popularity: 64,
    featured: false, rating: 4.8, reviewCount: 9,
    short: 'Three honeys and a butter, curated for a week of family breakfasts.',
    description: 'A generous hamper combining Wildflower, Wild Forest and Acacia honeys with our Grass-Fed Organic Butter. Ideal for families and festive gifting.',
    images: [img('pure-milk-cream.jpg')],
    specs: { Includes: 'Three honeys + butter', Packaging: 'Premium gift hamper', 'Shelf life': 'Honey 24 months, butter 6 months', Storage: 'Honey in pantry, butter refrigerated' },
    variants: [
      { label: 'Small Hamper', g: 1000, sku: 'CMB-FH-S', price: 4200, disc: 3800, stock: 18 },
      { label: 'Large Hamper', g: 2000, sku: 'CMB-FH-L', price: 7600, disc: null, stock: 10 },
    ],
  },
  {
    cat: 'new-arrivals', name: 'Dummy New Arrival Honey 500g', slug: 'dummy-new-arrival-honey', popularity: 82,
    featured: false, rating: 4.7, reviewCount: 6,
    short: 'A new small-batch honey selection from Punjab.',
    description: 'A fresh addition to our small-batch collection. Raw, carefully packed and sourced from trusted local apiaries.',
    images: [img('pure-honey.jpg')],
    specs: { Origin: 'Punjab apiaries', Type: 'Raw, unfiltered', Processing: 'Never heated', Storage: 'Cool, dry place' },
    variants: [
      { label: '250g Jar', g: 250, sku: 'DUM-NA-250', price: 1350, disc: null, stock: 25 },
      { label: '500g Jar', g: 500, sku: 'DUM-NA-500', price: 2500, disc: 2250, stock: 18 },
    ],
  },
];

async function seedProducts(client, items, catIds) {
  for (const p of items) {
    const pr = await client.query(
      `INSERT INTO products(
         category_id, name, slug, short_description, description, images, specifications,
         popularity, is_featured, rating_average, rating_count, sale_ends_at
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,
         CASE WHEN $12::int IS NULL THEN NULL ELSE now() + ($12 * interval '1 day') END
       ) RETURNING id`,
      [
        catIds[p.cat], p.name, p.slug, p.short, p.description, JSON.stringify(p.images),
        JSON.stringify(p.specs), p.popularity, p.featured, p.rating, p.reviewCount, p.saleDays ?? null,
      ]
    );
    for (const v of p.variants) {
      const vr = await client.query(
        `INSERT INTO product_variants(product_id, label, weight_grams, sku, price, discount_price)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
        [pr.rows[0].id, v.label, v.g, v.sku, v.price, v.disc]
      );
      await client.query('INSERT INTO inventory(variant_id, quantity, low_stock_threshold) VALUES ($1,$2,10)', [vr.rows[0].id, v.stock]);
      await client.query(
        `INSERT INTO inventory_transactions(variant_id, change, quantity_after, reason, note)
         VALUES ($1,$2,$2,'initial','Seed stock')`,
        [vr.rows[0].id, v.stock]
      );
    }
  }
}

export async function seed() {
  if (!config.adminPassword || config.adminPassword.startsWith('REPLACE_')) {
    throw new Error('Set a unique ADMIN_PASSWORD before running the seed command.');
  }
  await migrate();

  const catIds = {};
  await withTransaction(async (c) => {
    for (const cat of categories) {
      const r = await c.query(
        `INSERT INTO categories(name, slug, description, image_url, sort_order)
         VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (slug) DO UPDATE SET
           name=EXCLUDED.name, description=EXCLUDED.description,
           image_url=COALESCE(categories.image_url, EXCLUDED.image_url), sort_order=EXCLUDED.sort_order
         RETURNING id`,
        [cat.name, cat.slug, cat.description, cat.image, cat.sortOrder]
      );
      catIds[cat.slug] = r.rows[0].id;
    }
  });

  await withTransaction(async (c) => {
    const missing = [];
    for (const p of products) {
      const previous = p.legacyName
        ? await c.query(
          `UPDATE products
              SET name=$2, category_id=$3, is_featured=$4, rating_average=$5, rating_count=$6,
                  sale_ends_at=COALESCE(sale_ends_at, CASE WHEN $7::int IS NULL THEN NULL ELSE now() + ($7 * interval '1 day') END)
            WHERE slug=$1 AND name=$8
          RETURNING id`,
          [p.slug, p.name, catIds[p.cat], p.featured, p.rating, p.reviewCount, p.saleDays ?? null, p.legacyName]
        )
        : { rows: [] };
      if (!previous.rows[0]) {
        const found = await c.query('SELECT id FROM products WHERE slug = $1', [p.slug]);
        if (!found.rows[0]) missing.push(p);
      }
    }
    await seedProducts(c, missing, catIds);
    await c.query(
      `INSERT INTO discount_codes(code, type, value, usage_limit, expires_at)
       VALUES ('HONEY10','percentage',10,500, now() + interval '1 year'),
              ('WELCOME200','fixed',200,200, now() + interval '1 year')
       ON CONFLICT (code) DO NOTHING`
    );
  });
  console.log('catalog seed data ready');

  const banners = [
      { key: 'seed-honey', placement: 'hero', eyebrow: 'Raw Honey · Organic Butter', headline: 'Pure Nature. Premium Goodness.', subtext: 'Small-batch goodness, sourced from trusted farms.', buttonText: 'Shop Honey', buttonLink: '/shop?category=pure-honey', image: heroImage, order: 1 },
      { key: 'seed-butter', placement: 'hero', eyebrow: 'Fresh from the Farm', headline: 'Grass-Fed Organic Butter', subtext: 'Rich, creamy butter made in small batches.', buttonText: 'Shop Butter', buttonLink: '/shop?category=organic-butter', image: img('butter-detail.svg'), order: 2 },
      { key: 'seed-gifts', placement: 'hero', eyebrow: 'Made for Sharing', headline: 'Gift Sets for Every Occasion', subtext: 'Thoughtful pairings for your family and friends.', buttonText: 'Explore Gift Sets', buttonLink: '/shop?category=gift-sets', image: img('combo-family.svg'), order: 3 },
  ];
  for (const banner of banners) {
    await pool.query(
        `INSERT INTO banners(seed_key, placement, eyebrow, headline, subtext, button_text, button_link, image_url, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (seed_key) DO NOTHING`,
        [banner.key, banner.placement, banner.eyebrow, banner.headline, banner.subtext, banner.buttonText, banner.buttonLink, banner.image, banner.order]
    );
  }

    const campaigns = [
      { key: 'seed-campaign-morning', eyebrow: 'For your morning', headline: 'Make breakfast a little more special.', subtext: 'Pair raw honey with rich, grass-fed butter for a naturally good start.', buttonText: 'Shop breakfast', buttonLink: '/shop?category=organic-butter', image: img('butter-detail.svg'), order: 1 },
      { key: 'seed-campaign-gifts', eyebrow: 'For your gift table', headline: 'A thoughtful gift, made to be shared.', subtext: 'Explore gift-ready pairings for family, friends and every celebration.', buttonText: 'Explore gift sets', buttonLink: '/shop?category=gift-sets', image: img('combo-family.svg'), order: 2 },
    ];
    for (const campaign of campaigns) {
      await pool.query(
        `INSERT INTO banners(seed_key, placement, eyebrow, headline, subtext, button_text, button_link, image_url, sort_order)
         VALUES ($1,'campaign',$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (seed_key) DO NOTHING`,
        [campaign.key, campaign.eyebrow, campaign.headline, campaign.subtext, campaign.buttonText, campaign.buttonLink, campaign.image, campaign.order]
      );
    }

  const reviews = [
    { key: 'seed-review-1', slug: 'raw-wildflower-honey', name: 'Ayesha K.', email: 'ayesha@example.com', product: 'Dummy Wildflower Honey 500g', rating: 5, body: 'Rich, fragrant and truly raw. We are on our third jar.' },
    { key: 'seed-review-2', slug: 'grass-fed-organic-butter', name: 'Hamza R.', email: 'hamza@example.com', product: 'Dummy Grass-Fed Organic Butter 500g', rating: 5, body: 'The butter makes my morning toast. Delivery was quick and the packaging was beautiful.' },
    { key: 'seed-review-3', slug: 'the-gold-duo', name: 'Sana M.', email: 'sana@example.com', product: 'Dummy Gold Duo Gift Set', rating: 5, body: 'Finally a brand I can trust. The quality convinced my whole family.' },
    { key: 'seed-review-4', slug: 'acacia-honey', name: 'Usman A.', email: 'usman@example.com', product: 'Dummy Acacia Honey 500g', rating: 4, body: 'A lovely, delicate flavour and a smooth finish.' },
  ];
  for (const review of reviews) {
    await pool.query(
      `INSERT INTO reviews(seed_key, product_id, name, email, product_bought, rating, body, status)
       SELECT $1, p.id, $3, $4, $5, $6, $7, 'approved'
         FROM products p WHERE p.slug = $2
       ON CONFLICT (seed_key) DO NOTHING`,
      [review.key, review.slug, review.name, review.email, review.product, review.rating, review.body]
    );
  }

  await pool.query(
    `INSERT INTO settings(key, value) VALUES
      ('store_name','Punjab Natural Foods'),('currency','PKR'),('shipping_fee','0'),
      ('free_shipping_threshold','0'),('contact_phone','+92 300 0000000'),
      ('contact_email','hello@punjabnaturalfoods.com'),('low_stock_default','10'),
      ('company_phone','+92 300 0000000'),('company_email','hello@punjabnaturalfoods.com'),
      ('company_address',''),('company_city',''),('company_website','https://punjabnaturalfoods.com'),
      ('announcement_text','FREE DELIVERY ALL OVER PAKISTAN | CASH ON DELIVERY AVAILABLE'),
      ('store_visitors','12500'),('people_reached','100000'),('happy_customers','3500'),
      ('five_star_rating','4.9'),('about_text','Punjab Natural Foods brings raw honey and organic butter from trusted local farms.'),('whatsapp_number','')
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
       WHERE (settings.key, settings.value) IN (
         ('store_name', 'PureHarvest'),
         ('contact_email', 'hello@pureharvest.com'),
         ('shipping_fee', '250'),
         ('free_shipping_threshold', '5000')
       )`
  );

  const hash = await bcrypt.hash(config.adminPassword, 12);
  await pool.query(
    `INSERT INTO users(name, email, password_hash, role) VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (email) DO NOTHING`,
    [config.adminName, config.adminEmail.toLowerCase(), hash]
  );
  console.log(`admin user ready: ${config.adminEmail}`);

  await connectRedis();
  await invalidateCatalog();
  await invalidate('ph:banners');
  await invalidate('ph:campaigns');
  await invalidate('ph:reviews');
  await invalidate('ph:settings');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  seed()
    .catch((e) => { console.error(e); process.exitCode = 1; })
    .finally(async () => { await pool.end(); redis.disconnect(); });
}
