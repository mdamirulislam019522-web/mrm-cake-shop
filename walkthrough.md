# Security Summary

During Phase 4 hardening of the Maison Cake storefront and Cloudflare Worker API, we performed a full security review of authentication, authorization, media handling, input validation, caching, and error reporting:

- **Authenticated Admin Media URLs**: Product, category, banner, and shop logo fields now enforce strict URL validation (`validateAdminMediaUrl`) allowing only HTTPS images hosted on the store's configured Cloudinary cloud (`res.cloudinary.com/<cloudName>/image/upload/...`) or approved local asset paths, blocking protocol-relative URLs (`//...`), unsafe schemes (`javascript:`, `data:`), and arbitrary external hosts.
- **Public Reference Link Validation**: Custom cake reference image links (`validatePublicReferenceUrl`) and shop social URLs (`validateSafeSocialUrl`) reject protocol-relative links, non-HTTPS/HTTP schemes, localhost addresses, and private network IP ranges. Banner navigation links (`validateSafeBannerLink`) allow only safe internal routes or valid HTTP/HTTPS destinations.
- **Rate Limiting Coverage**: In addition to admin login throttling, one-time admin initialization (`/api/setup/initialize-admin`), admin password rotation (`/api/auth/change-password`), and public write endpoints (`/api/public/reviews`, `/api/public/coupons/validate`, `/api/public/orders`, `/api/public/custom-requests`) enforce distributed Cloudflare D1 rate limiting (`429` on exhaustion).
- **Exact Origin & Cache Policies**: CORS and state-changing origin validation (`resolveAllowedOrigin`) support exact comma-separated origin lists without wildcard allowances. Authenticated `/api/admin/*`, `/api/auth/*`, and `/api/setup/*` responses return `Cache-Control: no-store, no-cache, must-revalidate, private`, while public write endpoints return `no-store` and public catalog reads use short-lived stale-while-revalidate caching.
- **Wildcard Escaping & Safe Logging**: Asset reference lookups escape SQL pattern wildcards (`%`, `_`, `\`) before deletion checks, and unhandled Worker 500 error logs record only request method, path, and error name without leaking request payloads, cookies, headers, or credentials.

## PoC Verification

The security controls and business lifecycle checks were verified with automated tests in `worker/tests/phase4.test.ts` and `worker/tests/auth.test.ts`:

1. **Media Host & Protocol-Relative Rejection**: Submitting an unapproved third-party host (`https://evil.example/payload.png`) or protocol-relative URL (`//evil.example/x.png`) to admin product creation fails validation (`validateProductInput` returns `400`).
2. **Private Network Custom-Request Rejection**: Submitting a custom cake inquiry referencing a private network URL (`https://127.0.0.1/secret.png`) fails validation (`validateCustomRequestInput` returns `400`).
3. **Setup & Password Change Throttling**: Repeated failed calls to `initializeFirstAdmin` (with wrong setup secret) and `changePassword` (with wrong current password) trigger `429` lockouts via the distributed rate limiter.
4. **Multi-Origin Validation**: Requests from listed origins in a comma-separated `ALLOWED_ORIGIN` configuration are accepted, while unlisted origins are rejected.
5. **Cache-Control & Order Lifecycle**: Private admin endpoints emit `no-store, private` headers, public GET catalog responses emit cache headers, and invalid order transitions (such as `Cancelled` → `Delivered`) are rejected (`409`).
6. **Frontend & Dependency Audit**: All source files build cleanly under TypeScript and Vite, and `bun audit` reported zero known dependency vulnerabilities.
