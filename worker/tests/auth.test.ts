import assert from 'node:assert/strict';
import test from 'node:test';
import { hasPermission } from '../src/middleware/authorization';
import { handleRequest } from '../src/router';
import { D1Database, D1PreparedStatement, D1Result, Env } from '../src/types/env';
import { hashPassword, verifyPassword } from '../src/utils/crypto';

/**
 * In-memory D1 test double simulating parameterized D1 queries for Worker auth/router tests.
 */
function createMockD1(): D1Database {
  const admins: Record<string, Record<string, unknown>> = {};
  const sessions: Record<string, Record<string, unknown>> = {};
  const rateLimits: Record<string, Record<string, unknown>> = {};
  const categories: Record<string, Record<string, unknown>> = {
    'cat-1': {
      id: 'cat-1',
      name: 'Birthday Cakes',
      slug: 'birthday-cakes',
      description: 'Celebration cakes',
      image_url: '/img/bday.jpg',
      is_active: 1,
      sort_order: 1,
      created_at: '2026-11-27T00:00:00Z',
      updated_at: '2026-11-27T00:00:00Z',
    },
    'cat-hidden': {
      id: 'cat-hidden',
      name: 'Hidden Draft',
      slug: 'hidden-draft',
      description: 'Inactive category',
      image_url: '',
      is_active: 0,
      sort_order: 2,
      created_at: '2026-11-27T00:00:00Z',
      updated_at: '2026-11-27T00:00:00Z',
    },
  };
  const products: Record<string, Record<string, unknown>> = {
    'prod-1': {
      id: 'prod-1',
      name: 'Strawberry Dream Cake',
      slug: 'strawberry-dream-cake',
      short_description: 'Fresh strawberry cream',
      description: 'Full description',
      category_id: 'cat-1',
      thumbnail_url: '/img/straw.jpg',
      gallery_json: '[]',
      base_price: 140000,
      original_price: 155000,
      is_featured: 1,
      is_bestseller: 1,
      is_available: 1,
      preparation_time: 16,
      created_at: '2026-11-27T00:00:00Z',
      updated_at: '2026-11-27T00:00:00Z',
    },
    'prod-inactive': {
      id: 'prod-inactive',
      name: 'Secret Unreleased Cake',
      slug: 'secret-unreleased',
      short_description: 'Draft',
      description: 'Draft',
      category_id: 'cat-1',
      thumbnail_url: '',
      gallery_json: '[]',
      base_price: 100000,
      original_price: null,
      is_featured: 0,
      is_bestseller: 0,
      is_available: 0,
      preparation_time: 12,
      created_at: '2026-11-27T00:00:00Z',
      updated_at: '2026-11-27T00:00:00Z',
    },
  };
  const shopSettings: Record<string, Record<string, unknown>> = {
    default: {
      id: 'default',
      shop_name: 'Maison Cake',
      tagline: 'Every Cake Tells a Sweet Story.',
      logo_url: '',
      phone: '+880 1700-000000',
      whatsapp_number: '+880 1700-000000',
      email: 'hello@maisoncake.example',
      address: 'Dhaka, Bangladesh',
      district: 'Dhaka',
      business_hours: '10:00 AM - 9:00 PM',
      delivery_settings_json: '{"insideDhakaFeePaisa":12000,"outsideDhakaFeePaisa":22000,"freeDeliveryThresholdPaisa":350000}',
      payment_settings_json: '{"cashOnDelivery":true,"bkash":true,"nagad":true}',
      social_links_json: '{"instagram":"","facebook":""}',
      currency: 'BDT',
      default_language: 'en',
      created_at: '2026-11-27T00:00:00Z',
      updated_at: '2026-11-27T00:00:00Z',
    },
  };

  function makeStatement(query: string, params: unknown[] = []): D1PreparedStatement {
    const q = query.replace(/\s+/g, ' ').trim();

    const executeFirst = async <T>(): Promise<T | null> => {
      if (q.startsWith('SELECT COUNT(*) AS total FROM admins')) {
        return { total: Object.keys(admins).length } as T;
      }
      if (q.includes('FROM admins WHERE email = ?1')) {
        const row = Object.values(admins).find((a) => a.email === params[0]) ?? null;
        return row as T | null;
      }
      if (q.includes('FROM admins WHERE id = ?1')) {
        return (admins[String(params[0])] ?? null) as T | null;
      }
      if (q.includes('FROM sessions s INNER JOIN admins a')) {
        const s = Object.values(sessions).find((item) => item.token_hash === params[0]);
        if (!s) return null;
        const a = admins[String(s.admin_id)];
        if (!a) return null;
        return {
          session_id: s.id,
          admin_id: s.admin_id,
          token_hash: s.token_hash,
          csrf_token_hash: s.csrf_token_hash,
          expires_at: s.expires_at,
          last_activity_at: s.last_activity_at,
          admin_email: a.email,
          admin_is_active: a.is_active,
          admin_last_login_at: a.last_login_at,
        } as T;
      }
      if (q.includes('FROM auth_rate_limits WHERE rate_key = ?1')) {
        return (rateLimits[String(params[0])] ?? null) as T | null;
      }
      if (q.includes("FROM shop_settings WHERE id = 'default'")) {
        return shopSettings.default as T;
      }
      if (q.includes('FROM products p INNER JOIN categories c') && q.includes('WHERE p.slug = ?1')) {
        const p = Object.values(products).find((item) => item.slug === params[0] && item.is_available === 1);
        if (!p) return null;
        const c = categories[String(p.category_id)];
        if (!c || c.is_active !== 1) return null;
        return { ...p, category_name: c.name, category_slug: c.slug } as T;
      }
      if (q.startsWith('SELECT COUNT(*) AS total_products')) {
        const list = Object.values(products);
        return {
          total_products: list.length,
          active_products: list.filter((p) => p.is_available === 1).length,
        } as T;
      }
      if (q.startsWith('SELECT COUNT(*) AS total_orders')) {
        return {
          total_orders: 0,
          pending_orders: 0,
          confirmed_orders: 0,
          delivered_orders: 0,
          total_revenue_paisa: 0,
        } as T;
      }
      if (q.startsWith('SELECT COUNT(*) AS today_orders')) {
        return { today_orders: 0 } as T;
      }
      if (q.startsWith('SELECT COUNT(*) AS total FROM custom_requests')) {
        return { total: 0 } as T;
      }
      return null;
    };

    const executeAll = async <T>(): Promise<D1Result<T>> => {
      let results: unknown[] = [];
      if (q.includes('FROM categories WHERE is_active = 1')) {
        results = Object.values(categories).filter((c) => c.is_active === 1);
      } else if (q.includes('FROM categories ORDER BY')) {
        results = Object.values(categories);
      } else if (q.includes('FROM products p INNER JOIN categories c') && q.includes('p.is_available = 1')) {
        results = Object.values(products)
          .filter((p) => p.is_available === 1 && categories[String(p.category_id)]?.is_active === 1)
          .map((p) => ({
            ...p,
            category_name: categories[String(p.category_id)]?.name,
            category_slug: categories[String(p.category_id)]?.slug,
          }));
      } else if (q.includes('FROM product_variants')) {
        results = [];
      } else if (q.includes('FROM banners') || q.includes('FROM orders') || q.includes('FROM order_items') || q.includes('FROM admin_audit_logs')) {
        results = [];
      }
      return {
        results: results as T[],
        success: true,
        meta: { changes: 0, last_row_id: 0, duration: 0 },
      };
    };

    const executeRun = async <T>(): Promise<D1Result<T>> => {
      if (q.startsWith('INSERT INTO admins')) {
        if (Object.keys(admins).length > 0) {
          throw new Error('UNIQUE constraint failed: admins.singleton_key');
        }
        admins[String(params[0])] = {
          id: params[0],
          singleton_key: 1,
          email: params[1],
          password_hash: params[2],
          password_salt: params[3],
          is_active: 1,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          last_login_at: null,
        };
      } else if (q.startsWith('UPDATE admins SET last_login_at')) {
        const a = admins[String(params[1])];
        if (a) {
          a.last_login_at = params[0];
          a.updated_at = params[0];
        }
      } else if (q.startsWith('UPDATE admins SET password_hash')) {
        const a = admins[String(params[3])];
        if (a) {
          a.password_hash = params[0];
          a.password_salt = params[1];
          a.updated_at = params[2];
        }
      } else if (q.startsWith('INSERT INTO sessions')) {
        sessions[String(params[0])] = {
          id: params[0],
          admin_id: params[1],
          token_hash: params[2],
          csrf_token_hash: params[3],
          expires_at: params[4],
          created_at: params[5],
          last_activity_at: params[5],
        };
      } else if (q.startsWith('UPDATE sessions SET csrf_token_hash = ?1 WHERE id = ?2')) {
        const s = sessions[String(params[1])];
        if (s) s.csrf_token_hash = params[0];
      } else if (q.startsWith('UPDATE sessions SET last_activity_at')) {
        const s = sessions[String(params[1])];
        if (s) s.last_activity_at = params[0];
      } else if (q.startsWith('DELETE FROM sessions WHERE id = ?1')) {
        delete sessions[String(params[0])];
      } else if (q.startsWith('DELETE FROM sessions WHERE admin_id = ?1')) {
        for (const [k, v] of Object.entries(sessions)) {
          if (v.admin_id === params[0]) delete sessions[k];
        }
      } else if (q.startsWith('DELETE FROM sessions WHERE expires_at <= ?1')) {
        const nowIso = String(params[0]);
        for (const [k, v] of Object.entries(sessions)) {
          if (String(v.expires_at) <= nowIso) delete sessions[k];
        }
      } else if (q.startsWith('INSERT INTO auth_rate_limits')) {
        rateLimits[String(params[0])] = {
          rate_key: params[0],
          attempt_count: params[1],
          window_started_at: params[2],
          locked_until: params[3],
        };
      } else if (q.startsWith('DELETE FROM auth_rate_limits WHERE rate_key = ?1')) {
        delete rateLimits[String(params[0])];
      } else if (q.startsWith('INSERT INTO shop_settings')) {
        shopSettings.default = {
          ...shopSettings.default,
          shop_name: params[0],
          tagline: params[1],
          logo_url: params[2],
          phone: params[3],
          whatsapp_number: params[4],
          email: params[5],
          address: params[6],
          district: params[7],
          business_hours: params[8],
          delivery_settings_json: params[9],
          payment_settings_json: params[10],
          social_links_json: params[11],
          default_language: params[12],
          updated_at: params[13],
        };
      }

      return {
        results: [],
        success: true,
        meta: { changes: 1, last_row_id: 0, duration: 0 },
      };
    };

    return {
      bind: (...nextParams: unknown[]) => makeStatement(query, nextParams),
      first: <T>() => executeFirst<T>(),
      run: <T>() => executeRun<T>(),
      all: <T>() => executeAll<T>(),
    };
  }

  return {
    prepare: (query: string) => makeStatement(query),
    batch: async () => [],
    exec: async () => ({ count: 0, duration: 0 }),
  };
}

function createTestEnv(): Env {
  return {
    DB: createMockD1(),
    ENVIRONMENT: 'development',
    ALLOWED_ORIGIN: 'http://localhost:3000',
    SESSION_TTL_SECONDS: '28800',
    SESSION_SIGNING_SECRET: 'test-signing-secret-must-be-at-least-32-chars-long',
    ADMIN_SETUP_SECRET: 'test-setup-secret-at-least-24-chars',
  };
}

function extractSessionCookie(res: Response): string {
  const setCookie = res.headers.get('Set-Cookie');
  assert.ok(setCookie, 'Expected Set-Cookie header');
  assert.ok(setCookie.includes('HttpOnly'), 'Cookie must be HttpOnly');
  assert.ok(setCookie.includes('SameSite=Lax'), 'Cookie must be SameSite=Lax');
  return setCookie.split(';')[0];
}

test('PBKDF2 password hashing uses unique salt and verifies accurately', async () => {
  const h1 = await hashPassword('StrongPass!2026');
  const h2 = await hashPassword('StrongPass!2026');

  assert.notEqual(h1.versionedHash, h2.versionedHash);
  assert.notEqual(h1.salt, h2.salt);
  assert.equal(await verifyPassword('StrongPass!2026', h1.versionedHash), true);
  assert.equal(await verifyPassword('WrongPass!2026', h1.versionedHash), false);
});

test('Permission groups strictly isolate Shop Admin from Infrastructure Owner', () => {
  assert.equal(hasPermission('SHOP_ADMIN', 'admin:products:write'), true);
  assert.equal(hasPermission('SHOP_ADMIN', 'admin:settings:write'), true);
  assert.equal(hasPermission('INFRASTRUCTURE_OWNER', 'admin:products:write'), false);
  assert.equal(hasPermission('PUBLIC', 'admin:dashboard:read'), false);
});

test('End-to-end Admin Setup, Login, Session, CSRF, Password Change, Logout & Rate Limiting', async () => {
  const env = createTestEnv();
  const origin = 'http://localhost:3000';

  // 1. Setup rejects invalid setup secret
  const badSetup = await handleRequest(
    new Request('https://api.example/api/setup/initialize-admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Setup-Secret': 'wrong-secret' },
      body: JSON.stringify({ email: 'owner@maison.test', password: 'Strong!Password123' }),
    }),
    env
  );
  assert.equal(badSetup.status, 403);

  // 2. Setup succeeds once with valid secret
  const okSetup = await handleRequest(
    new Request('https://api.example/api/setup/initialize-admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Setup-Secret': env.ADMIN_SETUP_SECRET!,
      },
      body: JSON.stringify({ email: 'admin@maison.test', password: 'Strong!Password123' }),
    }),
    env
  );
  assert.equal(okSetup.status, 201);

  // 3. Repeated setup is permanently rejected
  const repeatSetup = await handleRequest(
    new Request('https://api.example/api/setup/initialize-admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Setup-Secret': env.ADMIN_SETUP_SECRET!,
      },
      body: JSON.stringify({ email: 'second@maison.test', password: 'Strong!Password123' }),
    }),
    env
  );
  assert.equal(repeatSetup.status, 403);

  // 4. Unauthenticated admin API returns 401
  const unauthRes = await handleRequest(
    new Request('https://api.example/api/admin/dashboard', { method: 'GET' }),
    env
  );
  assert.equal(unauthRes.status, 401);

  // 5. Invalid session cookie is rejected
  const badSessionRes = await handleRequest(
    new Request('https://api.example/api/auth/me', {
      method: 'GET',
      headers: { Cookie: 'maison_admin_session=forged-token-value-123456' },
    }),
    env
  );
  assert.equal(badSessionRes.status, 401);

  // 6. Valid Admin Login succeeds & sets HttpOnly cookie
  const loginRes = await handleRequest(
    new Request('https://api.example/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ email: 'admin@maison.test', password: 'Strong!Password123' }),
    }),
    env
  );
  assert.equal(loginRes.status, 200);
  const loginJson = (await loginRes.json()) as {
    success: boolean;
    data: { csrfToken: string; admin: { email: string } };
  };
  assert.equal(loginJson.success, true);
  assert.ok(loginJson.data.csrfToken.length >= 32);
  const cookie1 = extractSessionCookie(loginRes);

  // 7. Authenticated GET /api/admin/dashboard succeeds
  const dashRes = await handleRequest(
    new Request('https://api.example/api/admin/dashboard', {
      method: 'GET',
      headers: { Cookie: cookie1 },
    }),
    env
  );
  assert.equal(dashRes.status, 200);

  // 8. CSRF rejects state-changing request without X-CSRF-Token
  const noCsrfRes = await handleRequest(
    new Request('https://api.example/api/admin/shop-settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Origin: origin,
        Cookie: cookie1,
      },
      body: JSON.stringify({}),
    }),
    env
  );
  assert.equal(noCsrfRes.status, 403);

  // 9. Password change invalidates previous session
  const changePwRes = await handleRequest(
    new Request('https://api.example/api/auth/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: origin,
        Cookie: cookie1,
        'X-CSRF-Token': loginJson.data.csrfToken,
      },
      body: JSON.stringify({
        currentPassword: 'Strong!Password123',
        newPassword: 'Updated!Password456',
      }),
    }),
    env
  );
  assert.equal(changePwRes.status, 200);
  const changePwJson = (await changePwRes.json()) as { data: { csrfToken: string } };
  const cookie2 = extractSessionCookie(changePwRes);

  // Old cookie1 must now be rejected
  const staleSessionRes = await handleRequest(
    new Request('https://api.example/api/auth/me', {
      method: 'GET',
      headers: { Cookie: cookie1 },
    }),
    env
  );
  assert.equal(staleSessionRes.status, 401);

  // 10. Logout revokes new session cookie2
  const logoutRes = await handleRequest(
    new Request('https://api.example/api/auth/logout', {
      method: 'POST',
      headers: {
        Origin: origin,
        Cookie: cookie2,
        'X-CSRF-Token': changePwJson.data.csrfToken,
      },
    }),
    env
  );
  assert.equal(logoutRes.status, 200);

  const afterLogoutMe = await handleRequest(
    new Request('https://api.example/api/auth/me', {
      method: 'GET',
      headers: { Cookie: cookie2 },
    }),
    env
  );
  assert.equal(afterLogoutMe.status, 401);

  // 11. Public APIs expose only active public items
  const pubProducts = await handleRequest(
    new Request('https://api.example/api/public/products', { method: 'GET' }),
    env
  );
  assert.equal(pubProducts.status, 200);
  const pubJson = (await pubProducts.json()) as { data: { products: { slug: string }[] } };
  assert.equal(pubJson.data.products.length, 1);
  assert.equal(pubJson.data.products[0].slug, 'strawberry-dream-cake');

  // 12. Rate limiting locks out after 5 failed logins
  for (let i = 0; i < 5; i += 1) {
    const failed = await handleRequest(
      new Request('https://api.example/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: origin,
          'CF-Connecting-IP': '203.0.113.50',
        },
        body: JSON.stringify({ email: 'admin@maison.test', password: 'WrongPassword!123' }),
      }),
      env
    );
    assert.equal(failed.status, 401);
  }

  const locked = await handleRequest(
    new Request('https://api.example/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: origin,
        'CF-Connecting-IP': '203.0.113.50',
      },
      body: JSON.stringify({ email: 'admin@maison.test', password: 'Updated!Password456' }),
    }),
    env
  );
  assert.equal(locked.status, 429);
});
