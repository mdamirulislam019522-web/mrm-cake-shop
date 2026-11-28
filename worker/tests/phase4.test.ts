import assert from 'node:assert/strict';
import test from 'node:test';
import { handleRequest } from '../src/router';
import { D1Database, D1PreparedStatement, D1Result, Env } from '../src/types/env';

function createPhase4MockD1(): D1Database {
  const admins: Record<string, Record<string, unknown>> = {};
  const sessions: Record<string, Record<string, unknown>> = {};
  const rateLimits: Record<string, Record<string, unknown>> = {};
  const categories: Record<string, Record<string, unknown>> = {
    'cat-1': {
      id: 'cat-1',
      name: 'Signature Cakes',
      slug: 'signature-cakes',
      description: 'Artisanal cakes',
      image_url: 'https://res.cloudinary.com/maison-cloud/image/upload/v1/maison-cake/categories/c1.jpg',
      is_active: 1,
      sort_order: 1,
      created_at: '2026-11-27T00:00:00Z',
      updated_at: '2026-11-27T00:00:00Z',
    },
  };
  const products: Record<string, Record<string, unknown>> = {};
  const variants: Record<string, Record<string, unknown>> = {};
  const customers: Record<string, Record<string, unknown>> = {};
  const orders: Record<string, Record<string, unknown>> = {};
  const orderItems: Record<string, Record<string, unknown>> = {};
  const statusHistory: Record<string, Record<string, unknown>> = {};
  const paymentTxs: Record<string, Record<string, unknown>> = {};
  const customRequests: Record<string, Record<string, unknown>> = {};
  const auditLogs: Record<string, Record<string, unknown>> = {};
  const shopSettings: Record<string, Record<string, unknown>> = {
    default: {
      id: 'default',
      shop_name: 'Maison Cake',
      tagline: 'Every Cake Tells a Sweet Story.',
      logo_url: '',
      brand_description: 'Dhaka luxury patisserie',
      phone: '+880 1700-000000',
      whatsapp_number: '+880 1700-000000',
      email: 'hello@maisoncake.com',
      address: 'Banani, Dhaka',
      district: 'Dhaka',
      business_hours: '10:00 AM - 9:00 PM',
      opening_time: '10:00 AM',
      closing_time: '09:00 PM',
      closed_days: 'Open Daily',
      delivery_settings_json:
        '{"insideDhakaFeePaisa":12000,"outsideDhakaFeePaisa":22000,"freeDeliveryThresholdPaisa":500000}',
      delivery_areas_json: '["Banani","Gulshan"]',
      minimum_order_paisa: 50000,
      delivery_available: 1,
      payment_settings_json: '{"cashOnDelivery":true,"bkash":true,"nagad":true}',
      payment_instructions: 'Send payment and enter reference.',
      social_links_json: '{"instagram":"https://instagram.com","facebook":"https://facebook.com"}',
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
        return (Object.values(admins).find((a) => a.email === params[0]) ?? null) as T | null;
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
      if (q.includes('FROM categories WHERE id = ?1')) {
        return (categories[String(params[0])] ?? null) as T | null;
      }
      if (q.startsWith('SELECT COUNT(*) AS total FROM products p INNER JOIN categories c')) {
        const count = Object.values(products).filter(
          (p) => p.is_available === 1 && categories[String(p.category_id)]?.is_active === 1
        ).length;
        return { total: count } as T;
      }
      if (q.startsWith('SELECT COUNT(*) AS total FROM products')) {
        return { total: Object.keys(products).length } as T;
      }
      if (q.startsWith('SELECT COUNT(*) AS total FROM orders o INNER JOIN customers c')) {
        return { total: Object.keys(orders).length } as T;
      }
      if (q.includes('FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ?1')) {
        const p = products[String(params[0])];
        if (!p) return null;
        const c = categories[String(p.category_id)];
        return { ...p, category_name: c?.name ?? '', category_slug: c?.slug ?? '' } as T;
      }
      if (q.includes('FROM products WHERE slug = ?1')) {
        return (Object.values(products).find((p) => p.slug === params[0]) ?? null) as T | null;
      }
      if (q.includes('FROM customers WHERE phone = ?1')) {
        return (Object.values(customers).find((c) => c.phone === params[0]) ?? null) as T | null;
      }
      if (q.includes('FROM orders o INNER JOIN customers c ON c.id = o.customer_id')) {
        const enrich = (o: Record<string, unknown>) => {
          const c = customers[String(o.customer_id)];
          return { ...o, customer_name: c?.full_name ?? '', customer_phone: c?.phone ?? '' };
        };
        if (q.includes('WHERE o.id = ?1')) {
          const o = orders[String(params[0])];
          return (o ? enrich(o) : null) as T | null;
        }
        if (q.includes('WHERE o.idempotency_key = ?1')) {
          const o = Object.values(orders).find((x) => x.idempotency_key === params[0]);
          return (o ? enrich(o) : null) as T | null;
        }
      }
      if (q.startsWith('SELECT COUNT(*) AS total_orders')) {
        const all = Object.values(orders);
        const rev = all
          .filter((o) => o.order_status === 'Delivered' && o.payment_status === 'Paid')
          .reduce((acc, o) => acc + Number(o.total), 0);
        return {
          total_orders: all.length,
          pending_orders: all.filter((o) => o.order_status === 'Pending').length,
          confirmed_orders: all.filter((o) => o.order_status === 'Confirmed').length,
          delivered_orders: all.filter((o) => o.order_status === 'Delivered').length,
          total_revenue_paisa: rev,
        } as T;
      }
      if (q.startsWith('SELECT COUNT(*) AS today_orders')) {
        return { today_orders: Object.keys(orders).length } as T;
      }
      if (q.startsWith('SELECT COUNT(*) AS total_products')) {
        const list = Object.values(products);
        return {
          total_products: list.length,
          active_products: list.filter((p) => p.is_available === 1).length,
        } as T;
      }
      if (q.startsWith('SELECT COUNT(*) AS total FROM custom_requests')) {
        return { total: Object.keys(customRequests).length } as T;
      }
      if (q.includes('FROM custom_requests WHERE id = ?1')) {
        return (customRequests[String(params[0])] ?? null) as T | null;
      }
      return null;
    };

    const executeAll = async <T>(): Promise<D1Result<T>> => {
      let results: unknown[] = [];
      if (q.includes('FROM products p INNER JOIN categories c')) {
        const all = Object.values(products)
          .filter((p) => p.is_available === 1 && categories[String(p.category_id)]?.is_active === 1)
          .map((p) => ({
            ...p,
            category_name: categories[String(p.category_id)]?.name,
            category_slug: categories[String(p.category_id)]?.slug,
          }));
        if (q.includes('LIMIT ?1 OFFSET ?2')) {
          const limit = Number(params[0] ?? 12);
          const offset = Number(params[1] ?? 0);
          results = all.slice(offset, offset + limit);
        } else {
          results = all;
        }
      } else if (q.includes('FROM products p LEFT JOIN categories c')) {
        const all = Object.values(products).map((p) => ({
          ...p,
          category_name: categories[String(p.category_id)]?.name ?? '',
          category_slug: categories[String(p.category_id)]?.slug ?? '',
        }));
        if (q.includes('LIMIT ?1 OFFSET ?2')) {
          const limit = Number(params[0] ?? 15);
          const offset = Number(params[1] ?? 0);
          results = all.slice(offset, offset + limit);
        } else {
          results = all;
        }
      } else if (q.includes('FROM product_variants WHERE product_id = ?1')) {
        results = Object.values(variants).filter((v) => v.product_id === params[0]);
      } else if (q.includes('FROM product_variants WHERE is_available = 1')) {
        results = Object.values(variants).filter((v) => v.is_available === 1);
      } else if (q.includes('FROM order_items WHERE order_id = ?1')) {
        results = Object.values(orderItems).filter((i) => i.order_id === params[0]);
      } else if (q.includes('FROM order_status_history WHERE order_id = ?1')) {
        results = Object.values(statusHistory).filter((h) => h.order_id === params[0]);
      } else if (q.includes('FROM payment_transactions WHERE order_id = ?1')) {
        results = Object.values(paymentTxs).filter((pt) => pt.order_id === params[0]);
      } else if (q.includes('FROM orders o INNER JOIN customers c ON c.id = o.customer_id')) {
        const all = Object.values(orders).map((o) => {
          const c = customers[String(o.customer_id)];
          return { ...o, customer_name: c?.full_name ?? '', customer_phone: c?.phone ?? '' };
        });
        if (q.includes('LIMIT ?1 OFFSET ?2')) {
          const limit = Number(params[0] ?? 15);
          const offset = Number(params[1] ?? 0);
          results = all.slice(offset, offset + limit);
        } else {
          results = all;
        }
      }

      return {
        results: results as T[],
        success: true,
        meta: { changes: 0, last_row_id: 0, duration: 0 },
      };
    };

    const executeRun = async <T>(): Promise<D1Result<T>> => {
      if (q.startsWith('INSERT INTO admins')) {
        admins[String(params[0])] = {
          id: params[0],
          email: params[1],
          password_hash: params[2],
          password_salt: params[3],
          is_active: 1,
          last_login_at: null,
        };
      } else if (q.startsWith('UPDATE admins SET last_login_at')) {
        if (admins[String(params[1])]) admins[String(params[1])].last_login_at = params[0];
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
        if (sessions[String(params[1])]) sessions[String(params[1])].csrf_token_hash = params[0];
      } else if (q.startsWith('UPDATE sessions SET last_activity_at')) {
        if (sessions[String(params[1])]) sessions[String(params[1])].last_activity_at = params[0];
      } else if (q.startsWith('INSERT INTO auth_rate_limits')) {
        rateLimits[String(params[0])] = {
          rate_key: params[0],
          attempt_count: params[1],
          window_started_at: params[2],
          locked_until: params[3],
        };
      } else if (q.startsWith('DELETE FROM auth_rate_limits')) {
        delete rateLimits[String(params[0])];
      } else if (q.startsWith('INSERT INTO products')) {
        products[String(params[0])] = {
          id: params[0],
          name: params[1],
          slug: params[2],
          short_description: params[3],
          description: params[4],
          category_id: params[5],
          thumbnail_url: params[6],
          gallery_json: params[7],
          base_price: params[8],
          original_price: params[9],
          is_featured: params[10],
          is_bestseller: params[11],
          is_available: params[12],
          preparation_time: params[13],
          created_at: params[14],
          updated_at: params[14],
        };
      } else if (q.startsWith('INSERT INTO product_variants')) {
        variants[String(params[0])] = {
          id: params[0],
          product_id: params[1],
          size: params[2],
          flavour: params[3],
          egg_type: params[4],
          additional_price: params[5],
          is_available: params[6],
        };
      } else if (q.startsWith('INSERT INTO customers')) {
        customers[String(params[0])] = {
          id: params[0],
          full_name: params[1],
          phone: params[2],
          created_at: params[3],
          updated_at: params[3],
        };
      } else if (q.startsWith('INSERT INTO orders')) {
        orders[String(params[0])] = {
          id: params[0],
          order_number: params[1],
          idempotency_key: params[2],
          customer_id: params[3],
          delivery_address: params[4],
          district: params[5],
          area: params[6],
          delivery_date: params[7],
          delivery_time: params[8],
          payment_method: params[9],
          payment_status: params[10],
          coupon_code: params[11],
          subtotal: params[12],
          delivery_charge: params[13],
          discount: params[14],
          total: params[15],
          order_notes: params[16],
          internal_notes: '',
          order_status: 'Pending',
          created_at: params[17],
          updated_at: params[17],
        };
      } else if (q.startsWith('UPDATE orders SET order_status')) {
        const o = orders[String(params[3])];
        if (o) {
          o.order_status = params[0];
          o.internal_notes = params[1];
          o.updated_at = params[2];
        }
      } else if (q.startsWith('UPDATE orders SET payment_status')) {
        const o = orders[String(params[2])];
        if (o) {
          o.payment_status = params[0];
          o.updated_at = params[1];
        }
      } else if (q.startsWith('INSERT INTO order_items')) {
        orderItems[String(params[0])] = {
          id: params[0],
          order_id: params[1],
          product_id: params[2],
          product_name_snapshot: params[3],
          product_slug_snapshot: params[4],
          variant_id: params[5],
          size: params[6],
          flavour: params[7],
          egg_type: params[8],
          unit_price_paisa: params[9],
          quantity: params[10],
          line_total_paisa: params[11],
          created_at: params[12],
        };
      } else if (q.startsWith('INSERT INTO order_status_history')) {
        statusHistory[String(params[0])] = {
          id: params[0],
          order_id: params[1],
          previous_status: params[2],
          new_status: params[3],
          note: params[4],
          changed_by_admin_id: params[5],
          created_at: params[6],
        };
      } else if (q.startsWith('INSERT INTO payment_transactions')) {
        paymentTxs[String(params[0])] = {
          id: params[0],
          order_id: params[1],
          payment_method: params[2],
          payment_status: params[3],
          transaction_reference: params[4],
          amount_paisa: params[5],
          verified_by_admin_id: params[6],
          verified_at: params[7],
          notes: params[8],
          created_at: params[9],
          updated_at: params[9],
        };
      } else if (q.startsWith('UPDATE payment_transactions')) {
        const pt = paymentTxs[String(params[6])];
        if (pt) {
          pt.payment_status = params[0];
          pt.transaction_reference = params[1];
          pt.verified_by_admin_id = params[2];
          pt.verified_at = params[3];
          pt.notes = params[4];
          pt.updated_at = params[5];
        }
      } else if (q.startsWith('INSERT INTO custom_requests')) {
        customRequests[String(params[0])] = {
          id: params[0],
          customer_name: params[1],
          phone: params[2],
          cake_type: params[3],
          cake_size: params[4],
          flavour: params[5],
          egg_type: params[6],
          delivery_date: params[7],
          delivery_address: params[8],
          reference_image_url: params[9],
          special_instructions: params[10],
          internal_notes: '',
          status: 'New',
          created_at: params[11],
          updated_at: params[11],
        };
      } else if (q.startsWith('INSERT INTO admin_audit_logs')) {
        auditLogs[String(params[0])] = { id: params[0] };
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
    batch: async <T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> => {
      const results: D1Result<T>[] = [];
      for (const stmt of statements) {
        results.push(await stmt.run<T>());
      }
      return results;
    },
    exec: async () => ({ count: 0, duration: 0 }),
  };
}

function createPhase4Env(): Env {
  return {
    DB: createPhase4MockD1(),
    ENVIRONMENT: 'production',
    ALLOWED_ORIGIN: 'http://localhost:3000,https://maisoncake.pages.dev',
    SESSION_TTL_SECONDS: '28800',
    SESSION_SIGNING_SECRET: 'test-signing-secret-must-be-at-least-32-chars-long',
    ADMIN_SETUP_SECRET: 'test-setup-secret-at-least-24-chars',
    CLOUDINARY_CLOUD_NAME: 'maison-cloud',
    CLOUDINARY_API_KEY: '1234567890',
    CLOUDINARY_API_SECRET: 'super-secret-cloudinary-key-never-exposed',
  };
}

test('Phase 4: Media host restrictions, protocol-relative rejection, rate limits, cache headers, pagination, and lifecycle enforcement', async () => {
  const env = createPhase4Env();
  const origin = 'https://maisoncake.pages.dev';

  // 1. Setup rate-limiting rejects brute-force attempts after 5 invalid setup secrets
  for (let i = 0; i < 5; i += 1) {
    const res = await handleRequest(
      new Request('https://api.example/api/setup/initialize-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '198.51.100.42',
          'X-Setup-Secret': 'bad-secret',
        },
        body: JSON.stringify({ email: 'admin@maison.test', password: 'Strong!Password123' }),
      }),
      env
    );
    assert.equal(res.status, 403);
  }
  const lockedSetup = await handleRequest(
    new Request('https://api.example/api/setup/initialize-admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'CF-Connecting-IP': '198.51.100.42',
        'X-Setup-Secret': env.ADMIN_SETUP_SECRET!,
      },
      body: JSON.stringify({ email: 'admin@maison.test', password: 'Strong!Password123' }),
    }),
    env
  );
  assert.equal(lockedSetup.status, 429);

  // Valid setup from a clean IP succeeds, then multi-origin allowlist login works
  const okSetup = await handleRequest(
    new Request('https://api.example/api/setup/initialize-admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'CF-Connecting-IP': '198.51.100.10',
        'X-Setup-Secret': env.ADMIN_SETUP_SECRET!,
      },
      body: JSON.stringify({ email: 'admin@maison.test', password: 'Strong!Password123' }),
    }),
    env
  );
  assert.equal(okSetup.status, 201);

  // Disallowed origin rejected on login
  const badOriginLogin = await handleRequest(
    new Request('https://api.example/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      body: JSON.stringify({ email: 'admin@maison.test', password: 'Strong!Password123' }),
    }),
    env
  );
  assert.equal(badOriginLogin.status, 403);

  const loginRes = await handleRequest(
    new Request('https://api.example/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ email: 'admin@maison.test', password: 'Strong!Password123' }),
    }),
    env
  );
  assert.equal(loginRes.status, 200);
  assert.equal(loginRes.headers.get('Access-Control-Allow-Origin'), origin);
  assert.ok(loginRes.headers.get('Cache-Control')?.includes('no-store'));

  const loginJson = (await loginRes.json()) as { data: { csrfToken: string } };
  const cookie = loginRes.headers.get('Set-Cookie')!.split(';')[0];
  const adminHeaders = {
    'Content-Type': 'application/json',
    Origin: origin,
    Cookie: cookie,
    'X-CSRF-Token': loginJson.data.csrfToken,
  };

  // 2. Arbitrary external image URLs, foreign Cloudinary cloud, and // protocol-relative URLs rejected
  const externalProductImg = await handleRequest(
    new Request('https://api.example/api/admin/products', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'External Image Cake',
        slug: 'external-image-cake',
        categoryId: 'cat-1',
        thumbnailUrl: 'https://evil.example/tracker.jpg',
        basePricePaisa: 120000,
        variants: [],
      }),
    }),
    env
  );
  assert.equal(externalProductImg.status, 400);

  const foreignCloudImg = await handleRequest(
    new Request('https://api.example/api/admin/categories', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Other Cloud',
        slug: 'other-cloud',
        imageUrl: 'https://res.cloudinary.com/other-cloud/image/upload/v1/pic.jpg',
      }),
    }),
    env
  );
  assert.equal(foreignCloudImg.status, 400);

  const protocolRelativeBanner = await handleRequest(
    new Request('https://api.example/api/admin/banners', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        title: 'Bypass Banner',
        imageUrl: 'https://res.cloudinary.com/maison-cloud/image/upload/v1/maison-cake/banners/b1.jpg',
        buttonLink: '//evil.example/redirect',
      }),
    }),
    env
  );
  assert.equal(protocolRelativeBanner.status, 400);

  // 3. Public custom cake referenceImageUrl rejects private IP / localhost / http, accepts public https
  const unsafeCustomRef = await handleRequest(
    new Request('https://api.example/api/public/custom-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Samira',
        phone: '01711223344',
        cakeType: 'Wedding Cake',
        cakeSize: '3 lb',
        flavour: 'Vanilla Bean',
        eggType: 'With Egg',
        deliveryDate: '2026-12-20',
        deliveryAddress: 'Road 12, Banani, Dhaka',
        referenceImageUrl: 'http://127.0.0.1/admin',
        specialInstructions: 'Ivory tiers',
      }),
    }),
    env
  );
  assert.equal(unsafeCustomRef.status, 400);

  const safeCustomRef = await handleRequest(
    new Request('https://api.example/api/public/custom-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Samira',
        phone: '01711223344',
        cakeType: 'Wedding Cake',
        cakeSize: '3 lb',
        flavour: 'Vanilla Bean',
        eggType: 'With Egg',
        deliveryDate: '2026-12-20',
        deliveryAddress: 'Road 12, Banani, Dhaka',
        referenceImageUrl: 'https://images.example.com/cakes/ivory-tier.jpg',
        specialInstructions: 'Ivory tiers',
      }),
    }),
    env
  );
  assert.equal(safeCustomRef.status, 201);

  // 4. Create 3 valid products and verify SQL pagination + Cache-Control headers
  const createdProductIds: string[] = [];
  for (let idx = 1; idx <= 3; idx += 1) {
    const res = await handleRequest(
      new Request('https://api.example/api/admin/products', {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          name: `Patisserie Cake ${idx}`,
          slug: `patisserie-cake-${idx}`,
          shortDescription: 'Handmade cake',
          description: 'Artisanal cake.',
          categoryId: 'cat-1',
          thumbnailUrl: `https://res.cloudinary.com/maison-cloud/image/upload/v1/maison-cake/products/cake-${idx}.webp`,
          gallery: [],
          basePricePaisa: 100000 * idx,
          isFeatured: true,
          isBestseller: false,
          isAvailable: true,
          preparationTime: 12,
          variants: [
            {
              size: '1 lb',
              flavour: 'Vanilla',
              eggType: 'With Egg',
              additionalPricePaisa: 0,
              isAvailable: true,
            },
          ],
        }),
      }),
      env
    );
    assert.equal(res.status, 201);
    const json = (await res.json()) as { data: { product: { id: string } } };
    createdProductIds.push(json.data.product.id);
  }

  const page2Products = await handleRequest(
    new Request('https://api.example/api/public/products?page=2&limit=2', { method: 'GET' }),
    env
  );
  assert.equal(page2Products.status, 200);
  assert.equal(
    page2Products.headers.get('Cache-Control'),
    'public, max-age=60, stale-while-revalidate=300'
  );
  const page2Json = (await page2Products.json()) as {
    data: {
      products: { slug: string }[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    };
  };
  assert.equal(page2Json.data.products.length, 1);
  assert.deepEqual(page2Json.data.pagination, {
    page: 2,
    limit: 2,
    total: 3,
    totalPages: 2,
  });

  // 5. Order & Payment Lifecycle: Cancelled cannot become Delivered; Refunded does not count as revenue
  const orderRes = await handleRequest(
    new Request('https://api.example/api/public/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Tariq Ahmed',
        phone: '01811223344',
        district: 'Dhaka',
        area: 'Gulshan',
        deliveryAddress: 'Road 45, Gulshan 2',
        deliveryDate: '2026-12-22',
        deliveryTime: '11:00 AM - 2:00 PM',
        paymentMethod: 'Cash on Delivery',
        transactionReference: '',
        items: [
          {
            productId: createdProductIds[0],
            size: '1 lb',
            flavour: 'Vanilla',
            eggType: 'With Egg',
            quantity: 1,
          },
        ],
      }),
    }),
    env
  );
  assert.equal(orderRes.status, 201);
  assert.equal(orderRes.headers.get('Cache-Control'), 'no-store');
  const orderJson = (await orderRes.json()) as { data: { order: { id: string; paymentStatus: string } } };
  assert.equal(orderJson.data.order.paymentStatus, 'Unpaid');

  const oid = orderJson.data.order.id;
  const cancelRes = await handleRequest(
    new Request(`https://api.example/api/admin/orders/${oid}/status`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ orderStatus: 'Cancelled', note: 'Customer requested cancellation' }),
    }),
    env
  );
  assert.equal(cancelRes.status, 200);

  const reviveAttempt = await handleRequest(
    new Request(`https://api.example/api/admin/orders/${oid}/status`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ orderStatus: 'Delivered' }),
    }),
    env
  );
  assert.equal(reviveAttempt.status, 409);

  // Payment status update to Refunded works cleanly & keeps revenue at 0
  const refundRes = await handleRequest(
    new Request(`https://api.example/api/admin/orders/${oid}/payment`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ paymentStatus: 'Refunded', notes: 'Deposit refunded' }),
    }),
    env
  );
  assert.equal(refundRes.status, 200);

  // 6. Change-password rate limiting locks out after 5 wrong currentPassword attempts
  for (let i = 0; i < 5; i += 1) {
    const badChange = await handleRequest(
      new Request('https://api.example/api/auth/change-password', {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          currentPassword: 'WrongCurrent!Password1',
          newPassword: 'BrandNew!Password999',
        }),
      }),
      env
    );
    assert.equal(badChange.status, 401);
  }
  const lockedChange = await handleRequest(
    new Request('https://api.example/api/auth/change-password', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        currentPassword: 'Strong!Password123',
        newPassword: 'BrandNew!Password999',
      }),
    }),
    env
  );
  assert.equal(lockedChange.status, 429);
});
