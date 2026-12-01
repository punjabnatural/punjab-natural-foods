import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import { pool, withTransaction } from './pool.js';
import { migrate } from './migrate.js';
import { config } from '../config.js';
import { invalidate, invalidateCatalog, redis, connectRedis } from '../redis/client.js';

const img = (name) => `/uploads/seed/${name}`;

const categories = [
  { name: 'Pure Honey', slug: 'pure-honey', description: 'Raw, unprocessed honey from trusted apiaries.' },
  { name: 'Organic Butter', slug: 'organic-butter', description: 'Small-batch butter churned from grass-fed cream.' },
  { name: 'Combo Packages', slug: 'combo-packages', description: 'Honey and butter, paired and gift-ready.' },
];

const H = (suffix = '') => [
  { label: `250g Jar${suffix}`, g: 250 }, { label: `500g Jar${suffix}`, g: 500 }, { label: `1kg Family Pack${suffix}`, g: 1000 },
];

// price/discount/stock are per variant, in the order of the variant list
const products = [
  {
    cat: 'pure-honey', name: 'Raw Wildflower Honey', slug: 'raw-wildflower-honey', popularity: 98,
    short: 'Golden, raw and unfiltered honey with a delicate floral finish.',
    description: 'Collected from wildflower meadows and bottled without heating or blending, so the natural enzymes, pollen and aroma stay intact. Smooth, mellow and perfect for tea, toast or straight from the spoon.',
    images: [img('honey-500.svg'), img('honey-250.svg'), img('honey-1kg.svg'), img('honey-detail.svg')],
    specs: { Origin: 'Punjab wildflower meadows', Type: 'Raw, unfiltered', Processing: 'Cold-extracted, never heated', 'Shelf life': '24 months', Storage: 'Cool, dry place' },
    variants: [
      { label: '250g Jar', g: 250, sku: 'HON-WF-250', price: 1100, disc: null, stock: 60 },
      { label: '500g Jar', g: 500, sku: 'HON-WF-500', price: 2000, disc: 1800, stock: 45 },
      { label: '1kg Family Pack', g: 1000, sku: 'HON-WF-1000', price: 3800, disc: 3400, stock: 8 },
    ],
  },
  {
    cat: 'pure-honey', name: 'Wild Forest Honey', slug: 'wild-forest-honey', popularity: 87,
    short: 'Dark, bold honey from wild forest blossoms with a rich, deep flavour.',
    description: 'Harvested from wild forest blossoms, this dark honey has a robust, slightly woody character and is prized for its depth. Raw and unpasteurised.',
    images: [img('wild-500.svg'), img('wild-250.svg'), img('honey-detail.svg')],
    specs: { Origin: 'Forest belt apiaries', Type: 'Raw, dark', Processing: 'Cold-extracted', 'Shelf life': '24 months', Storage: 'Cool, dry place' },
    variants: [
      { label: '250g Jar', g: 250, sku: 'HON-WD-250', price: 1400, disc: 1250, stock: 40 },
      { label: '500g Jar', g: 500, sku: 'HON-WD-500', price: 2600, disc: null, stock: 25 },
      { label: '1kg Family Pack', g: 1000, sku: 'HON-WD-1000', price: 4900, disc: null, stock: 0 },
    ],
  },
  {
    cat: 'pure-honey', name: 'Acacia Honey', slug: 'acacia-honey', popularity: 71,
    short: 'Light, clear and gentle. Slow to crystallise and naturally sweet.',
    description: 'A light-coloured honey with a clean, mild sweetness. Its high fructose content keeps it liquid for longer, making it a favourite for drizzling and sweetening drinks.',
    images: [img('acacia-500.svg'), img('acacia-250.svg'), img('honey-detail.svg')],
    specs: { Origin: 'Acacia groves', Type: 'Raw, light', Processing: 'Cold-extracted', 'Shelf life': '24 months', Storage: 'Cool, dry place' },
    variants: [
      { label: '250g Jar', g: 250, sku: 'HON-AC-250', price: 1250, disc: null, stock: 35 },
      { label: '500g Jar', g: 500, sku: 'HON-AC-500', price: 2300, disc: 2100, stock: 30 },
      { label: '1kg Family Pack', g: 1000, sku: 'HON-AC-1000', price: 4300, disc: null, stock: 14 },
    ],
  },
  {
    cat: 'organic-butter', name: 'Grass-Fed Organic Butter', slug: 'grass-fed-organic-butter', popularity: 93,
    short: 'Rich, creamy butter churned in small batches from grass-fed cream.',
    description: 'Made from the cream of grass-fed cows and churned slowly in small batches. Naturally golden, with a fresh, sweet-cream taste. No additives or preservatives.',
    images: [img('butter-500.svg'), img('butter-250.svg'), img('butter-1kg.svg'), img('butter-detail.svg')],
    specs: { Source: 'Grass-fed cow cream', Type: 'Unsalted', Ingredients: 'Cream only', 'Shelf life': '6 months refrigerated', Storage: 'Keep refrigerated' },
    variants: [
      { label: '250g Pack', g: 250, sku: 'BUT-GF-250', price: 900, disc: null, stock: 70 },
      { label: '500g Pack', g: 500, sku: 'BUT-GF-500', price: 1700, disc: 1550, stock: 50 },
      { label: '1kg Family Pack', g: 1000, sku: 'BUT-GF-1000', price: 3200, disc: 2900, stock: 9 },
    ],
  },
  {
    cat: 'organic-butter', name: 'Cultured Farm Butter', slug: 'cultured-farm-butter', popularity: 76,
    short: 'Slow-cultured butter with a gentle tang and deep, nutty aroma.',
    description: 'Cream is cultured before churning, giving the butter a subtle tang and a more complex flavour. Excellent for baking, finishing sauces and fresh bread.',
    images: [img('ghee-500.svg'), img('ghee-250.svg'), img('butter-detail.svg')],
    specs: { Source: 'Farm cream', Type: 'Cultured, lightly salted', Ingredients: 'Cream, sea salt, live cultures', 'Shelf life': '5 months refrigerated', Storage: 'Keep refrigerated' },
    variants: [
      { label: '250g Pack', g: 250, sku: 'BUT-CF-250', price: 1000, disc: null, stock: 38 },
      { label: '500g Pack', g: 500, sku: 'BUT-CF-500', price: 1900, disc: null, stock: 22 },
      { label: '1kg Family Pack', g: 1000, sku: 'BUT-CF-1000', price: 3600, disc: 3300, stock: 5 },
    ],
  },
  {
    cat: 'combo-packages', name: 'The Gold Duo', slug: 'the-gold-duo', popularity: 90,
    short: 'One jar of raw wildflower honey and one pack of grass-fed butter.',
    description: 'Our two bestsellers in one gift-ready set: Raw Wildflower Honey and Grass-Fed Organic Butter. A perfect pairing for breakfast tables and thoughtful gifting.',
    images: [img('combo-gold.svg'), img('honey-500.svg'), img('butter-500.svg')],
    specs: { Includes: 'Wildflower Honey + Grass-Fed Butter', Packaging: 'Gift-ready box', 'Shelf life': 'Honey 24 months, butter 6 months', Storage: 'Honey in pantry, butter refrigerated' },
    variants: [
      { label: '250g + 250g', g: 500, sku: 'CMB-GD-250', price: 1900, disc: 1700, stock: 30 },
      { label: '500g + 500g', g: 1000, sku: 'CMB-GD-500', price: 3500, disc: 3150, stock: 20 },
      { label: '1kg + 1kg Family Pack', g: 2000, sku: 'CMB-GD-1000', price: 6600, disc: 5900, stock: 6 },
    ],
  },
  {
    cat: 'combo-packages', name: 'Family Breakfast Hamper', slug: 'family-breakfast-hamper', popularity: 64,
    short: 'Three honeys and a butter, curated for a week of family breakfasts.',
    description: 'A generous hamper combining Wildflower, Wild Forest and Acacia honeys with our Grass-Fed Organic Butter. Ideal for families and festive gifting.',
    images: [img('combo-family.svg'), img('honey-1kg.svg'), img('butter-1kg.svg')],
    specs: { Includes: 'Three honeys + butter', Packaging: 'Premium gift hamper', 'Shelf life': 'Honey 24 months, butter 6 months', Storage: 'Honey in pantry, butter refrigerated' },
    variants: [
      { label: 'Small Hamper', g: 1000, sku: 'CMB-FH-S', price: 4200, disc: 3800, stock: 18 },
      { label: 'Large Hamper', g: 2000, sku: 'CMB-FH-L', price: 7600, disc: null, stock: 10 },
    ],
  },
];

export async function seed() {
  await migrate();

  const { rows: existing } = await pool.query('SELECT COUNT(*)::int AS n FROM products');
  if (existing[0].n > 0) {
    console.log('products already exist, skipping catalog seed');
  } else {
    await withTransaction(async (c) => {
      const catIds = {};
      for (const cat of categories) {
        const r = await c.query(
          'INSERT INTO categories(name, slug, description) VALUES ($1,$2,$3) RETURNING id',
          [cat.name, cat.slug, cat.description]
        );
        catIds[cat.slug] = r.rows[0].id;
      }
      for (const p of products) {
        const pr = await c.query(
          `INSERT INTO products(category_id, name, slug, short_description, description, images, specifications, popularity)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
          [catIds[p.cat], p.name, p.slug, p.short, p.description, JSON.stringify(p.images), JSON.stringify(p.specs), p.popularity]
        );
        for (const v of p.variants) {
          const vr = await c.query(
            `INSERT INTO product_variants(product_id, label, weight_grams, sku, price, discount_price)
             VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
            [pr.rows[0].id, v.label, v.g, v.sku, v.price, v.disc]
          );
          await c.query('INSERT INTO inventory(variant_id, quantity, low_stock_threshold) VALUES ($1,$2,10)', [vr.rows[0].id, v.stock]);
          await c.query(
            `INSERT INTO inventory_transactions(variant_id, change, quantity_after, reason, note)
             VALUES ($1,$2,$2,'initial','Seed stock')`,
            [vr.rows[0].id, v.stock]
          );
        }
      }
      await c.query(
        `INSERT INTO discount_codes(code, type, value, usage_limit, expires_at)
         VALUES ('HONEY10','percentage',10,500, now() + interval '1 year'),
                ('WELCOME200','fixed',200,200, now() + interval '1 year')`
      );
    });
    console.log('catalog seeded');
  }

  await pool.query(
    `INSERT INTO settings(key, value) VALUES
      ('store_name','Punjab Natural Foods'),('currency','PKR'),('shipping_fee','250'),
      ('free_shipping_threshold','5000'),('contact_phone','+92 300 0000000'),
      ('contact_email','hello@punjabnaturalfoods.com'),('low_stock_default','10')
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
       WHERE (settings.key, settings.value) IN (
         ('store_name', 'PureHarvest'),
         ('contact_email', 'hello@pureharvest.com')
       )`
  );

  const hash = await bcrypt.hash(config.adminPassword, 12);
  await pool.query(
    `INSERT INTO users(name, email, password_hash, role) VALUES ('Store Admin', $1, $2, 'admin')
     ON CONFLICT (email) DO NOTHING`,
    [config.adminEmail.toLowerCase(), hash]
  );
  console.log(`admin user ready: ${config.adminEmail}`);

  await connectRedis();
  await invalidateCatalog();
  await invalidate('ph:settings');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  seed()
    .catch((e) => { console.error(e); process.exitCode = 1; })
    .finally(async () => { await pool.end(); redis.disconnect(); });
}
