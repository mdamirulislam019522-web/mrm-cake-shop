# Maison Cake — Cloudflare Worker & D1 Backend (Phase 2)

This directory contains the Cloudflare Worker API, D1 database migrations, authentication/session system, and automated security tests.

## 1. Infrastructure & Security Separation
- **Infrastructure Owner**: Provisions Cloudflare Pages, Cloudflare Workers, D1 databases, Wrangler secrets, and initial admin setup.
- **Shop Administrator**: Signs in at `/admin/login` using an `HttpOnly` cookie session and can only manage shop data (products, categories, orders, custom requests, shop settings). No Cloudflare, D1, GitHub, or environment secret controls are exposed.

## 2. Manual Cloudflare Setup

1. Install dependencies inside `worker/`:
   ```bash
   cd worker
   npm install
   ```
2. Create D1 databases in your Cloudflare account:
   ```bash
   npx wrangler d1 create maison-cake-db
   npx wrangler d1 create maison-cake-db-prod
   ```
3. Replace the placeholder `database_id` values in `worker/wrangler.toml` (`REPLACE_WITH_YOUR_D1_DATABASE_ID` and `REPLACE_WITH_YOUR_PROD_D1_DATABASE_ID`) and set `ALLOWED_ORIGIN` to your exact frontend domain.

## 3. Applying D1 Migrations

Local development D1:
```bash
npx wrangler d1 migrations apply maison-cake-db --local
```

Production remote D1:
```bash
npx wrangler d1 migrations apply maison-cake-db-prod --remote --env production
```

## 4. Configuring Secrets

For local development, create `worker/.dev.vars` (git-ignored):
```env
SESSION_SIGNING_SECRET="generate-a-random-64-char-hex-string-here"
ADMIN_SETUP_SECRET="generate-a-random-48-char-hex-string-here"
```

For production, set secrets via Wrangler (never commit secrets):
```bash
npx wrangler secret put SESSION_SIGNING_SECRET --env production
npx wrangler secret put ADMIN_SETUP_SECRET --env production
```

## 5. Initial One-Time Shop Admin Provisioning

No default credentials exist in source code. After applying D1 migrations and setting `ADMIN_SETUP_SECRET`, the infrastructure owner runs a single setup request:

```bash
curl -X POST "https://YOUR_WORKER_URL/api/setup/initialize-admin" \
  -H "Content-Type: application/json" \
  -H "X-Setup-Secret: YOUR_ADMIN_SETUP_SECRET" \
  -d '{"email":"owner@yourshop.example","password":"YourStrong!Password123"}'
```

- Password policy: 12–128 characters, uppercase, lowercase, digit, and special character.
- Once created, the `admins` table enforces `singleton_key = 1` and `/api/setup/initialize-admin` permanently returns `403 SETUP_ALREADY_COMPLETED` on any repeat call.

## 6. Running & Deploying

Run Worker locally (proxied at `/api/*` by Vite on `http://localhost:3000`):
```bash
cd worker && npm run dev
```

Deploy Worker to production:
```bash
cd worker && npm run deploy:prod
```

*Note on Same-Site Cookies*: Deploy the Worker under the same apex domain (for example via Cloudflare Custom Domain / Route `yourdomain.com/api/*`) so `HttpOnly; Secure; SameSite=Lax` cookies work seamlessly with `yourdomain.com`.

## 7. Distributed Rate Limiting Strategy

Login brute-force throttling uses the shared D1 `auth_rate_limits` table (`5` failed attempts per `15` minutes locks out for `15` minutes per IP and per email), ensuring consistent enforcement across distributed Worker isolates without requiring extra bindings. Optionally, Cloudflare WAF Rate Limiting rules can be layered in front of `/api/auth/login`.

## 8. Phase 2 Testing Checklist

Run automated unit/integration tests:
```bash
npx tsx --test worker/tests/auth.test.ts
npx tsc -p worker/tsconfig.json --noEmit
```

Checklist verified:
1. Worker starts and routes requests cleanly.
2. D1 database binds via `env.DB`.
3. SQL migrations (`0001_initial_schema.sql`, `0002_indexes.sql`) define all 12 tables + indexes + foreign keys.
4. Initial Admin setup succeeds once with `X-Setup-Secret`.
5. Repeated setup is permanently rejected (`403`).
6. Valid Admin login sets `HttpOnly; SameSite=Lax` cookie (`Secure` in production) and returns CSRF token.
7. Invalid password returns generic `401` error.
8. Unauthenticated `/api/admin/*` requests return `401`.
9. Invalid/tampered session tokens are rejected (`401`).
10. Expired sessions are rejected and deleted (`401`).
11. `POST /api/auth/logout` revokes the session in D1 and clears the cookie.
12. `POST /api/auth/change-password` invalidates all older sessions in D1.
13. State-changing authenticated routes validate `Origin` and `X-CSRF-Token` (`403` on mismatch).
14. Distributed D1 rate limiter returns `429` after 5 failed login attempts.
15. Public APIs (`/api/public/*`) return only active public records.
16. Shop Admin role has zero infrastructure permissions.
17. `/admin/login` and `/admin/*` verify sessions via `GET /api/auth/me` without storing tokens in `localStorage`.
18. All Phase 1 storefront pages, cart, and wishlist remain functional.
