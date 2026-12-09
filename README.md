# Punjab Natural Foods — Premium Honey & Organic Butter Store

Luxury black / white / gold storefront plus a separate admin dashboard.

**Stack:** Next.js 15 (App Router) · Node.js + Fastify · PostgreSQL · Redis · Tailwind CSS

```
organic-store/
  backend/    Fastify REST API (controllers, routes, services, middleware, database, redis, utils)
  frontend/   Next.js storefront + /admin dashboard
  docker-compose.yml   PostgreSQL + Redis for local dev
```

## Quick start

Requires Node 20+, PostgreSQL 16 and Redis 7 (or Docker).

```bash
# 1. Databases (skip if you already run Postgres + Redis)
docker compose up -d

# 2. Backend
cd backend
cp .env.example .env          # set unique ADMIN_PASSWORD and JWT_SECRET (openssl rand -hex 48)
npm install
npm run setup                 # runs migrations + seeds sample products, banners, reviews, promo codes and admin user
npm run dev                   # http://localhost:4000

# 3. Frontend (new terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev                   # http://localhost:3000
```

Storefront: <http://localhost:3000> · Admin: <http://localhost:3000/admin>

For an existing database, run `npm run migrate` from the `backend` directory before starting the updated API.

The initial admin account is created from `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `backend/.env`. Set a unique password before seeding; the seed command does not change an existing account's details.

## Production deployment (Vercel + Render)

Production credentials belong in the hosting providers' environment-variable settings, not in Git or a populated `.env` file. The safe templates are `frontend/.env.production.example` and `backend/.env.production.example`; replace every placeholder with the URLs and values for your deployment.

- **Render API:** Create a Web Service with root directory `backend`, build command `npm ci`, start command `npm start`, and health-check path `/health`. Add the backend template variables in Render's Environment settings. Render supplies `PORT`; the API listens on it. Set `CORS_ORIGIN`, `CORS_ORIGINS`, or `FRONTEND_URL` to the exact Vercel production/custom origins (comma-separated if needed); surrounding spaces and trailing slashes are normalized.
- **Image uploads:** Product, banner, and category image files are stored as `BYTEA` in the existing Neon PostgreSQL database and served through the API. No additional image-storage account or Render disk is required. The 5 MB limit applies to each uploaded image; database storage and backups grow with the images you add.
- **Vercel storefront:** Set the project root directory to `frontend`. Add the three frontend template variables in Vercel's Environment settings for Production, using the public Render backend origin (without an API path) for both API variables and the storefront's production URL for `NEXT_PUBLIC_SITE_URL`. `NEXT_PUBLIC_API_URL` is required for production builds; trailing slashes are normalized. Redeploy after changing it because `NEXT_PUBLIC_*` values are included at build time.
- **Neon and Redis:** Put their provider connection URLs into Render's `DATABASE_URL` and `REDIS_URL` settings. Keep the Neon SSL parameter and use the exact Redis URL/TLS scheme supplied by the provider. Do not paste credentials into committed files or source code.
- The API applies database migrations at startup. For a new, empty database, set the initial `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in Render, then run `npm run seed` from the Render Shell once to create the catalog and admin account. The seed command does not change an existing admin password; unset `ADMIN_PASSWORD` from Render after initial setup if it is no longer needed. Seeding adds the project's demo catalog, so do not run it against a database containing production data.
- Rotate any database or Redis credential that has been shared in chat, then enter the replacement directly in the hosting provider's secret settings.

Sample promo codes: `HONEY10` (10 %) and `WELCOME200` (Rs 200 off).

Production build: `cd frontend && npm run build && npm start`, and `cd backend && NODE_ENV=production npm start`. Set `NEXT_PUBLIC_SITE_URL=https://punjabnaturalfoods.com` for production SEO URLs.

`npm run db:reset` (backend) drops everything and re-seeds. It refuses to run when `NODE_ENV=production`.

## How it fits together

| Concern | Implementation |
|---|---|
| Catalogue, variants, stock, orders, customers, discounts | PostgreSQL (migration in `backend/src/database/migrations`) |
| Storefront content | PostgreSQL banners/campaigns, categories, reviews, contact messages and store settings; admins manage homepage content and moderate reviews in the dashboard. Seed data includes eight clearly marked `Dummy` products. |
| Caching | Redis read-through cache for products, categories, banners, reviews, settings and home data. Product, category or stock changes invalidate catalog data. If Redis is down the API keeps working from PostgreSQL. Redis never stores orders. |
| Checkout | One PostgreSQL transaction: locks inventory rows, re-prices from the DB (client prices are ignored), decrements stock only if enough remains, consumes the promo code, creates the order. Cancelling an order returns stock. |
| Order IDs | New orders use `O-001`, derived from the actual PostgreSQL order ID; existing `PNF-…` order numbers remain trackable. |
| Tracking | Needs order ID **and** phone; the same error is returned for either mismatch |
| Admin auth | bcrypt (cost 12) passwords, JWT, roles `admin` / `manager`. The JWT lives in an **httpOnly, SameSite=Strict** cookie set by Next.js; the browser never sees it, and admin calls go through a Next.js proxy. |
| Rate limiting | Global 300/min per IP, plus tight limits on login (8 / 5 min), checkout (10/min), tracking, promo validation, newsletter. |
| Validation | Zod schemas on every write endpoint; DB CHECK constraints as a second line of defence |
| Uploads | JPEG/PNG/WebP only, 5 MB max; image bytes stored in PostgreSQL |
| SEO | SSR pages, per-product metadata + JSON-LD, `sitemap.xml`, `robots.txt`, clean slugs, `next/image` for uploaded photos |

## Roles

- **admin** — everything, including deleting products/categories/codes and store settings.
- **manager** — day-to-day work (products, inventory, orders, discounts, customers, reports, banners and review moderation), plus read-only messages/subscribers; no deletes or store settings.

Create more users directly in the `users` table (`password_hash` must be a bcrypt hash).

## Testing

With the API running on a freshly seeded database:

```bash
backend/tests/smoke.sh        # 54 end-to-end API checks, including order ID, notifications and a 6-way concurrent-order stock race
cd backend && npm test       # API reliability and unit tests
cd frontend && node --test tests/*.test.mjs
```

It creates a few test orders, so run `npm run db:reset` afterwards. (Limits: it needs a minute between runs because of the rate limiter.)

Checkout reliability can be tested locally by placing a normal order, then using browser DevTools to block the API request briefly and restore it during retry; the checkout reuses one idempotency key for all retries. Double-clicking Place Order submits only one attempt. To test Redis fallback, stop Redis and query a cached storefront endpoint; the API should continue by loading data from PostgreSQL. Starting the backend applies the additive `010_order_idempotency.sql` migration automatically.

## Things to know before going live

- **Product and hero images** are checked in under `frontend/public/images/` and served by Vercel's static CDN. Seed mappings use these paths; migration `006_static_storefront_images.sql` rewrites existing database URLs from `/uploads/` to the static assets. The homepage hero uses `hero-3.jpg` with a local fallback. New Admin uploads store their image bytes in Neon PostgreSQL and their `/media/` URLs in product, banner, and category records. Category images can be uploaded from Admin → Categories.
- Images already lost from Render's ephemeral disk cannot be recovered from their URLs; upload those files again after migration `007_uploaded_images.sql` is deployed.
- **Homepage banners, campaign cards, categories, ratings, reviews, stats and announcement copy** are loaded from the API and store settings. Admins manage banners/campaigns and approve reviews; seeded campaigns and settings provide initial content, with frontend fallbacks when the API is unavailable.
- Contact details and social links are placeholders; edit them in Admin → Settings and `Footer.jsx`. The default seed configures free nationwide delivery.
- Newsletter sign-ups are stored in `newsletter_subscribers`; no email is sent yet.
- New orders create persistent, per-admin in-app notifications in the same database transaction. Admins see an unread badge and order links in the dashboard header; it refreshes every 15 seconds while the admin page is visible. Admins can enable an optional two-note sound in the notification menu.
- Uploaded images are stored in PostgreSQL and survive Render redeploys. The API applies migration `007_uploaded_images.sql` at startup; Vercel's image optimizer uses the API's `/media/` endpoint for delivery.
- Set `NODE_ENV=production`, a strong `JWT_SECRET`, HTTPS, and `CORS_ORIGINS` for your real domain. Serve the API and storefront behind a reverse proxy (`trustProxy` is enabled in production so rate limits use real client IPs).
- Currency is shown as `Rs` (PKR). Change the formatting in `frontend/src/services/format.js`.
- No performance figures are claimed: the app has not been load-tested.
