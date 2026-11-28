# Maison Cake — Production Deployment & Operations Runbook

This runbook guides the **Infrastructure Owner** through deploying **Maison Cake** to Cloudflare Pages, Cloudflare Workers, Cloudflare D1, and Cloudinary.

> **Governance & Access Separation**
> - **Infrastructure Owner**: Retains exclusive access to Cloudflare, D1, Wrangler, Cloudinary credentials, GitHub, and Worker secrets.
> - **Shop Administrator**: Operates strictly inside `/admin` using a single `HttpOnly` cookie session and can manage only authorized storefront data (cakes, categories, orders, custom requests, coupons, reviews, banners, and shop settings).

---

## 1. Prerequisites

- Cloudflare account with **Workers**, **D1**, and **Pages** enabled
- Cloudinary account (for image storage and CDN optimization)
- Node.js 20+ (or Bun) and Wrangler CLI (`worker/node_modules/.bin/wrangler`)

Install root and Worker dependencies:

```bash
npm install
cd worker && npm install && cd ..
```

---

## 2. Provision Cloudflare D1 Databases

Create development and production D1 databases:

```bash
cd worker
npx wrangler d1 create maison-cake-db
npx wrangler d1 create maison-cake-db-prod
```

Update `worker/wrangler.toml` with the returned `database_id` values under `[[d1_databases]]` and `[[env.production.d1_databases]]`.

Apply all SQL migrations (`0001_initial_schema.sql`, `0002_indexes.sql`, `0003_phase3_operations.sql`):

```bash
# Local testing D1
npx wrangler d1 migrations apply maison-cake-db --local

# Production remote D1
npx wrangler d1 migrations apply maison-cake-db-prod --remote --env production
```

---

## 3. Configure Cloudinary & Worker Secrets

In `worker/wrangler.toml`, set your non-secret environment variables under `[env.production.vars]`:

- `ENVIRONMENT = "production"`
- `ALLOWED_ORIGIN = "https://maisoncake.com,https://www.maisoncake.com"` (exact comma-separated origins, no trailing slashes, never `*`)
- `SESSION_TTL_SECONDS = "28800"` (8 hours)
- `CLOUDINARY_CLOUD_NAME = "<your-cloud-name>"`
- `CLOUDINARY_API_KEY = "<your-api-key>"`

Then configure encrypted production secrets via Wrangler (never commit these files or print them to logs):

```bash
# Generate random secrets locally first:
# openssl rand -hex 32

npx wrangler secret put SESSION_SIGNING_SECRET --env production
npx wrangler secret put ADMIN_SETUP_SECRET --env production
npx wrangler secret put CLOUDINARY_API_SECRET --env production
```

> **Cloudinary Folder Organization**
> Signed uploads created by `/api/admin/images/sign-upload` are locked server-side to these approved folders:
> - `maison-cake/products`
> - `maison-cake/categories`
> - `maison-cake/banners`
> - `maison-cake/custom-requests`
> - `maison-cake/brand`

---

## 4. Deploy the Cloudflare Worker API

Run tests and typechecks before deploying:

```bash
cd worker
npm run typecheck
npm test
npm run deploy:prod
```

### Same-Origin Routing (Recommended for `HttpOnly` Admin Cookies)

Admin authentication issues an `HttpOnly; Secure; SameSite=Lax` session cookie. Mount the Worker under your storefront domain so `/api/*` shares the same site origin:

1. Add a Cloudflare DNS zone for your custom domain (`yourdomain.com`).
2. Uncomment and configure `routes` in `worker/wrangler.toml`:
   ```toml
   routes = [
     { pattern = "yourdomain.com/api/*", zone_name = "yourdomain.com" },
     { pattern = "www.yourdomain.com/api/*", zone_name = "yourdomain.com" }
   ]
   ```
3. Re-run `npm run deploy:prod`.

---

## 5. Build & Deploy Frontend to Cloudflare Pages

From the repository root:

```bash
npm run lint
npm run build
```

Configure your Cloudflare Pages project:

- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **SPA Fallback**: Included via `public/_redirects` (`/* /index.html 200`)
- **Environment Variable**: Leave `VITE_API_BASE_URL` empty when using same-origin `/api/*` routing (or set to your exact Worker custom domain origin if separated).

---

## 6. Initialize the Single Shop Administrator Account

No default credentials exist in the codebase. After D1 migrations and Worker deployment succeed, the Infrastructure Owner runs **one** setup call:

```bash
curl -X POST "https://yourdomain.com/api/setup/initialize-admin" \
  -H "Content-Type: application/json" \
  -H "X-Setup-Secret: <YOUR_ADMIN_SETUP_SECRET>" \
  -d '{"email":"admin@yourdomain.com","password":"ReplaceWithStrong!Password123"}'
```

- Password requirements: 12–128 characters, including uppercase, lowercase, number, and special character.
- Once completed, the database enforces a singleton admin constraint and permanently rejects any future calls to `/api/setup/initialize-admin` with `403 SETUP_ALREADY_COMPLETED`.
- Share the initial login URL (`https://yourdomain.com/admin/login`) and temporary password securely with the Shop Admin, and instruct them to update their password inside **Admin → Settings → Security** (`POST /api/auth/change-password`).

---

## 7. D1 Database Backup & Recovery

Export a remote snapshot before major updates or on a scheduled maintenance cadence:

```bash
cd worker
npx wrangler d1 export maison-cake-db-prod --remote --env production --output="./backups/maison-cake-$(date +%F).sql"
```

Verify exported SQL files offline and store backups in encrypted storage restricted exclusively to the Infrastructure Owner.

---

## 8. Post-Launch Production QA Checklist

1. **Public Storefront**: Confirm `/`, `/cakes`, `/categories`, `/cake/:slug`, `/custom-cake`, `/about`, `/faq`, `/contact`, and `/privacy-policy` load cleanly with `noindex` absent and canonical tags resolving to `https://yourdomain.com/...`.
2. **Checkout & Order Tracking**: Place a test order (Cash on Delivery and Manual bKash), verify server-computed BDT pricing and coupon totals, and confirm `/track-order` returns real D1 status updates.
3. **Admin Authentication & CSRF**: Verify `/admin/login` issues `HttpOnly; Secure; SameSite=Lax` cookies, rejects invalid credentials (`401`) and brute-force attempts (`429`), and rejects state-changing requests missing `X-CSRF-Token` (`403`).
4. **Cloudinary Media Pipeline**: Upload a product image from **Admin → Products**, verify it renders on `/cakes` with responsive `f_auto,q_auto` Cloudinary URLs, and confirm unreferenced library assets delete cleanly while referenced assets are protected (`409`).
5. **SEO & Crawling**: Confirm `/robots.txt` and `/sitemap.xml` are served, transactional routes (`/cart`, `/checkout`, `/track-order`) and `/admin/*` emit `noindex, nofollow`, and `Product`, `Bakery`, and `FAQPage` JSON-LD schemas validate cleanly.
