import assert from 'node:assert/strict';
import test from 'node:test';
import { handleRequest } from '../src/router';
import { D1Database, D1PreparedStatement, D1Result, Env } from '../src/types/env';

/**
 * Full-featured in-memory D1 test double covering all Phase 3 operational tables.
 */
function createPhase3MockD1(): D1Database {
  const admins: Record<string, Record<string, unknown>> = {};
  const sessions: Record<string, Record<string, unknown>> = {};
  const rateLimits: Record<string, Record<string, unknown>> = {};
  const categories: Record<string, Record<string, unknown>> = {
    'cat-1': {
      id: 'cat-1',
      name: 'Signature Cakes',
      slug: 'signature-cakes',
      description: 'Artisanal cakes',
      image_url: 'https://res.cloudinary.com/demo-cloud/image/upload/v1/maison-cake/categories/c1.jpg',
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
  const customNotes: Record<string, Record<string, unknown>> = {};
  const coupons: Record<string, Record<string, unknown>> = {};
  const reviews: Record<string, Record<string, unknown>> = {};
  const banners: Record<string, Record<string, unknown>> = {};
  const imageAssets: Record<string, Record<string, unknown>> = {};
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
      email: 'hello@maisoncake.example',
      address: 'Banani, Dhaka',
      district: 'Dhaka',
      business_hours: '10:00 AM - 9:00 PM',
      opening_time: '10:00',
      closing_time: '21:00',
      closed_days: 'None',
      delivery_settings_json:
        '{"insideDhakaFeePaisa":12000,"outsideDhakaFeePaisa":22000,"freeDeliveryThresholdPaisa":500000}',
      delivery_areas_json: '["Gulshan","Banani","Dhanmondi"]',
      minimum_order_paisa: 50000,
      delivery_available: 1,
      payment_settings_json: '{"cashOnDelivery":true,"bkash":true,"nagad":true}',
      payment_instructions: 'Send payment to merchant and enter TxID.',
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
        if (q.includes('logo_url = ?1')) {
          return shopSettings.default.logo_url === params[0] ? ({ id: 'default' } as T) : null;
        }
        return shopSettings.default as T;
      }
      if (q.includes('FROM categories WHERE id = ?1')) {
        return (categories[String(params[0])] ?? null) as T | null;
      }
      if (q.includes('FROM categories WHERE slug = ?1')) {
        return (Object.values(categories).find((c) => c.slug === params[0]) ?? null) as T | null;
      }
      if (q.includes('FROM categories WHERE image_url = ?1')) {
        return (Object.values(categories).find((c) => c.image_url === params[0]) ?? null) as T | null;
      }
      if (q.startsWith('SELECT COUNT(*) AS total FROM products WHERE category_id = ?1')) {
        return {
          total: Object.values(products).filter((p) => p.category_id === params[0]).length,
        } as T;
      }
      if (q.includes('FROM products p INNER JOIN categories c') && q.includes('WHERE p.slug = ?1')) {
        const p = Object.values(products).find((item) => item.slug === params[0] && item.is_available === 1);
        if (!p) return null;
        const c = categories[String(p.category_id)];
        if (!c || c.is_active !== 1) return null;
        return { ...p, category_name: c.name, category_slug: c.slug } as T;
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
      if (q.includes('FROM products WHERE thumbnail_url = ?1')) {
        const url = String(params[0]);
        const hit = Object.values(products).find(
          (p) => p.thumbnail_url === url || String(p.gallery_json).includes(url)
        );
        return (hit ? { id: hit.id, name: hit.name } : null) as T | null;
      }
      if (q.startsWith('SELECT COUNT(*) AS total_products')) {
        const list = Object.values(products);
        return {
          total_products: list.length,
          active_products: list.filter((p) => p.is_available === 1).length,
        } as T;
      }
      if (q.includes('FROM coupons WHERE UPPER(code) = UPPER(?1)')) {
        const target = String(params[0]).toUpperCase();
        return (Object.values(coupons).find((c) => String(c.code).toUpperCase() === target) ??
          null) as T | null;
      }
      if (q.includes('FROM coupons WHERE id = ?1')) {
        return (coupons[String(params[0])] ?? null) as T | null;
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
        if (q.includes('WHERE UPPER(o.order_number) = UPPER(?1) AND c.phone = ?2')) {
          const num = String(params[0]).toUpperCase();
          const ph = String(params[1]);
          const o = Object.values(orders).find((x) => {
            const c = customers[String(x.customer_id)];
            return String(x.order_number).toUpperCase() === num && c?.phone === ph;
          });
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
      if (q.startsWith('SELECT COUNT(*) AS total FROM custom_requests')) {
        return {
          total: Object.values(customRequests).filter((r) =>
            ['New', 'Reviewing', 'Quoted'].includes(String(r.status))
          ).length,
        } as T;
      }
      if (q.includes('FROM custom_requests WHERE id = ?1')) {
        return (customRequests[String(params[0])] ?? null) as T | null;
      }
      if (q.includes('FROM reviews WHERE id = ?1')) {
        return (reviews[String(params[0])] ?? null) as T | null;
      }
      if (q.includes('FROM banners WHERE id = ?1')) {
        return (banners[String(params[0])] ?? null) as T | null;
      }
      if (q.includes('FROM banners WHERE image_url = ?1')) {
        return (Object.values(banners).find((b) => b.image_url === params[0]) ?? null) as T | null;
      }
      if (q.includes('FROM image_assets WHERE id = ?1')) {
        return (imageAssets[String(params[0])] ?? null) as T | null;
      }
      if (q.includes('FROM image_assets WHERE public_id = ?1')) {
        return (Object.values(imageAssets).find((a) => a.public_id === params[0]) ??
          null) as T | null;
      }
      return null;
    };

    const executeAll = async <T>(): Promise<D1Result<T>> => {
      let results: unknown[] = [];
      if (q.includes('FROM categories WHERE is_active = 1')) {
        results = Object.values(categories).filter((c) => c.is_active === 1);
      } else if (q.includes('FROM categories c')) {
        results = Object.values(categories).map((c) => ({
          ...c,
          product_count: Object.values(products).filter((p) => p.category_id === c.id).length,
        }));
      } else if (q.includes('FROM products p INNER JOIN categories c')) {
        results = Object.values(products)
          .filter((p) => p.is_available === 1 && categories[String(p.category_id)]?.is_active === 1)
          .map((p) => ({
            ...p,
            category_name: categories[String(p.category_id)]?.name,
            category_slug: categories[String(p.category_id)]?.slug,
          }));
      } else if (q.includes('FROM products p LEFT JOIN categories c')) {
        results = Object.values(products).map((p) => ({
          ...p,
          category_name: categories[String(p.category_id)]?.name ?? '',
          category_slug: categories[String(p.category_id)]?.slug ?? '',
        }));
      } else if (q.includes('FROM product_variants WHERE product_id = ?1')) {
        results = Object.values(variants).filter(
          (v) =>
            v.product_id === params[0] &&
            (!q.includes('is_available = 1') || v.is_available === 1)
        );
      } else if (q.includes('FROM product_variants WHERE is_available = 1')) {
        results = Object.values(variants).filter((v) => v.is_available === 1);
      } else if (q.includes('FROM order_items WHERE order_id = ?1')) {
        results = Object.values(orderItems).filter((i) => i.order_id === params[0]);
      } else if (q.includes('FROM order_status_history WHERE order_id = ?1')) {
        results = Object.values(statusHistory).filter((h) => h.order_id === params[0]);
      } else if (q.includes('FROM payment_transactions WHERE order_id = ?1')) {
        results = Object.values(paymentTxs).filter((pt) => pt.order_id === params[0]);
      } else if (q.includes('FROM orders o INNER JOIN customers c ON c.id = o.customer_id')) {
        results = Object.values(orders).map((o) => {
          const c = customers[String(o.customer_id)];
          return { ...o, customer_name: c?.full_name ?? '', customer_phone: c?.phone ?? '' };
        });
      } else if (q.includes('SELECT order_status AS status')) {
        results = [];
      } else if (q.includes('FROM order_items oi')) {
        results = [];
      } else if (q.includes('FROM customers c INNER JOIN orders o')) {
        results = Object.values(customers).map((c) => {
          const custOrders = Object.values(orders).filter((o) => o.customer_id === c.id);
          return {
            id: c.id,
            full_name: c.full_name,
            phone: c.phone,
            total_orders: custOrders.length,
            completed_orders: custOrders.filter((o) => o.order_status === 'Delivered').length,
            latest_order_at: custOrders[0]?.created_at ?? null,
          };
        });
      } else if (q.includes('FROM custom_requests ORDER BY')) {
        results = Object.values(customRequests);
      } else if (q.includes('FROM custom_request_notes WHERE custom_request_id = ?1')) {
        results = Object.values(customNotes).filter((n) => n.custom_request_id === params[0]);
      } else if (q.includes('FROM coupons ORDER BY')) {
        results = Object.values(coupons);
      } else if (q.includes('FROM reviews r')) {
        const list = Object.values(reviews);
        results = list
          .filter((r) => !q.includes('r.is_approved = 1') || r.is_approved === 1)
          .filter((r) => !q.includes('r.product_id = ?1') || r.product_id === params[0])
          .map((r) => ({ ...r, product_name: products[String(r.product_id)]?.name ?? '' }));
      } else if (q.includes('FROM banners')) {
        results = Object.values(banners).filter(
          (b) => !q.includes('is_active = 1') || b.is_active === 1
        );
      } else if (q.includes('FROM image_assets')) {
        results = Object.values(imageAssets);
      } else if (q.includes('FROM admin_audit_logs')) {
        results = Object.values(auditLogs);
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
      } else if (q.startsWith('DELETE FROM auth_rate_limits')) {
        delete rateLimits[String(params[0])];
      } else if (q.startsWith('INSERT INTO categories')) {
        categories[String(params[0])] = {
          id: params[0],
          name: params[1],
          slug: params[2],
          description: params[3],
          image_url: params[4],
          is_active: params[5],
          sort_order: params[6],
          created_at: params[7],
          updated_at: params[7],
        };
      } else if (q.startsWith('DELETE FROM categories WHERE id = ?1')) {
        delete categories[String(params[0])];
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
      } else if (q.startsWith('UPDATE products SET')) {
        const id = String(params[14]);
        products[id] = {
          ...products[id],
          name: params[0],
          slug: params[1],
          short_description: params[2],
          description: params[3],
          category_id: params[4],
          thumbnail_url: params[5],
          gallery_json: params[6],
          base_price: params[7],
          original_price: params[8],
          is_featured: params[9],
          is_bestseller: params[10],
          is_available: params[11],
          preparation_time: params[12],
          updated_at: params[13],
        };
      } else if (q.startsWith('DELETE FROM products WHERE id = ?1')) {
        delete products[String(params[0])];
      } else if (q.startsWith('DELETE FROM product_variants WHERE product_id = ?1')) {
        for (const [k, v] of Object.entries(variants)) {
          if (v.product_id === params[0]) delete variants[k];
        }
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
      } else if (q.startsWith('UPDATE customers SET full_name')) {
        const c = customers[String(params[2])];
        if (c) {
          c.full_name = params[0];
          c.updated_at = params[1];
        }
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
      } else if (q.startsWith('INSERT INTO coupons')) {
        coupons[String(params[0])] = {
          id: params[0],
          code: params[1],
          discount_type: params[2],
          discount_value: params[3],
          minimum_order: params[4],
          is_active: params[5],
          starts_at: params[6],
          expires_at: params[7],
          created_at: params[8],
          updated_at: params[8],
        };
      } else if (q.startsWith('INSERT INTO reviews')) {
        reviews[String(params[0])] = {
          id: params[0],
          customer_name: params[1],
          product_id: params[2],
          rating: params[3],
          review_text: params[4],
          is_approved: 0,
          created_at: params[5],
          updated_at: params[5],
        };
      } else if (q.startsWith('UPDATE reviews SET is_approved')) {
        const r = reviews[String(params[2])];
        if (r) {
          r.is_approved = params[0];
          r.updated_at = params[1];
        }
      } else if (q.startsWith('INSERT INTO banners')) {
        banners[String(params[0])] = {
          id: params[0],
          title: params[1],
          subtitle: params[2],
          image_url: params[3],
          button_text: params[4],
          button_link: params[5],
          is_active: params[6],
          sort_order: params[7],
          created_at: params[8],
          updated_at: params[8],
        };
      } else if (q.startsWith('INSERT INTO image_assets')) {
        imageAssets[String(params[0])] = {
          id: params[0],
          public_id: params[1],
          folder: params[2],
          secure_url: params[3],
          width: params[4],
          height: params[5],
          format: params[6],
          resource_type: params[7],
          bytes: params[8],
          uploaded_by_admin_id: params[9],
          created_at: new Date().toISOString(),
        };
      } else if (q.startsWith('DELETE FROM image_assets WHERE id = ?1')) {
        delete imageAssets[String(params[0])];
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
      } else if (q.startsWith('UPDATE custom_requests SET status')) {
        const cr = customRequests[String(params[3])];
        if (cr) {
          cr.status = params[0];
          cr.internal_notes = params[1];
          cr.updated_at = params[2];
        }
      } else if (q.startsWith('INSERT INTO custom_request_notes')) {
        customNotes[String(params[0])] = {
          id: params[0],
          custom_request_id: params[1],
          admin_id: params[2],
          note: params[3],
          created_at: params[4],
        };
      } else if (q.startsWith('INSERT INTO admin_audit_logs')) {
        auditLogs[String(params[0])] = {
          id: params[0],
          admin_id: params[1],
          action_type: params[2],
          resource_type: params[3],
          resource_id: params[4],
          metadata_json: params[5],
          created_at: new Date().toISOString(),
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

function createPhase3Env(): Env {
  return {
    DB: createPhase3MockD1(),
    ENVIRONMENT: 'development',
    ALLOWED_ORIGIN: 'http://localhost:3000',
    SESSION_TTL_SECONDS: '28800',
    SESSION_SIGNING_SECRET: 'test-signing-secret-must-be-at-least-32-chars-long',
    ADMIN_SETUP_SECRET: 'test-setup-secret-at-least-24-chars',
    CLOUDINARY_CLOUD_NAME: 'demo-cloud',
    CLOUDINARY_API_KEY: '1234567890',
    CLOUDINARY_API_SECRET: 'super-secret-cloudinary-key-never-exposed',
  };
}

async function setupAndLoginAdmin(env: Env) {
  const origin = 'http://localhost:3000';
  await handleRequest(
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

  const loginRes = await handleRequest(
    new Request('https://api.example/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ email: 'admin@maison.test', password: 'Strong!Password123' }),
    }),
    env
  );
  const loginJson = (await loginRes.json()) as { data: { csrfToken: string } };
  const cookie = loginRes.headers.get('Set-Cookie')!.split(';')[0];

  return {
    origin,
    cookie,
    csrfToken: loginJson.data.csrfToken,
    headers: {
      'Content-Type': 'application/json',
      Origin: origin,
      Cookie: cookie,
      'X-CSRF-Token': loginJson.data.csrfToken,
    },
  };
}

test('Phase 3: Cloudinary signed uploads, Product & Variant CRUD, Server Checkout, Revenue Rule & Audit Trail', async () => {
  const env = createPhase3Env();
  const admin = await setupAndLoginAdmin(env);

  // 1. Unauthenticated signature generation MUST be rejected
  const unauthSign = await handleRequest(
    new Request('https://api.example/api/admin/images/sign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folder: 'maison-cake/products', format: 'webp', bytes: 204800 }),
    }),
    env
  );
  assert.equal(unauthSign.status, 401);

  // 2. Authenticated Admin gets signed upload params without exposing CLOUDINARY_API_SECRET
  const signRes = await handleRequest(
    new Request('https://api.example/api/admin/images/sign', {
      method: 'POST',
      headers: admin.headers,
      body: JSON.stringify({ folder: 'maison-cake/products', format: 'webp', bytes: 204800 }),
    }),
    env
  );
  assert.equal(signRes.status, 200);
  const signRaw = await signRes.text();
  assert.ok(!signRaw.includes(env.CLOUDINARY_API_SECRET!), 'Secret must never leak in response');
  const signJson = JSON.parse(signRaw) as {
    data: { publicId: string; signature: string; folder: string; cloudName: string };
  };
  assert.equal(signJson.data.folder, 'maison-cake/products');
  assert.equal(signJson.data.signature.length, 40);

  // 3. Confirm uploaded Cloudinary asset
  const secureUrl = `https://res.cloudinary.com/demo-cloud/image/upload/v1/maison-cake/products/${signJson.data.publicId}.webp`;
  const confirmRes = await handleRequest(
    new Request('https://api.example/api/admin/images/confirm', {
      method: 'POST',
      headers: admin.headers,
      body: JSON.stringify({
        publicId: `maison-cake/products/${signJson.data.publicId}`,
        folder: 'maison-cake/products',
        secureUrl,
        width: 1200,
        height: 1500,
        format: 'webp',
        resourceType: 'image',
        bytes: 204800,
      }),
    }),
    env
  );
  assert.equal(confirmRes.status, 201);
  const confirmJson = (await confirmRes.json()) as { data: { asset: { id: string } } };

  // 4. Create Product with Variants
  const prodRes = await handleRequest(
    new Request('https://api.example/api/admin/products', {
      method: 'POST',
      headers: admin.headers,
      body: JSON.stringify({
        name: 'Belgian Valrhona Truffle',
        slug: 'belgian-valrhona-truffle',
        shortDescription: 'Rich dark chocolate ganache layers',
        description: 'Handcrafted dark chocolate patisserie cake.',
        categoryId: 'cat-1',
        thumbnailUrl: secureUrl,
        gallery: [secureUrl],
        basePricePaisa: 180000, // 1,800 BDT
        originalPricePaisa: 200000,
        isFeatured: true,
        isBestseller: true,
        isAvailable: true,
        preparationTime: 18,
        variants: [
          {
            size: '1 lb',
            flavour: 'Chocolate',
            eggType: 'With Egg',
            additionalPricePaisa: 0,
            isAvailable: true,
          },
          {
            size: '2 lb',
            flavour: 'Chocolate',
            eggType: 'Eggless',
            additionalPricePaisa: 140000, // +1,400 BDT => 3,200 BDT
            isAvailable: true,
          },
        ],
      }),
    }),
    env
  );
  assert.equal(prodRes.status, 201);
  const prodJson = (await prodRes.json()) as {
    data: { product: { id: string; variants: { id: string; size: string }[] } };
  };
  const productId = prodJson.data.product.id;
  const twoLbVariant = prodJson.data.product.variants.find((v) => v.size === '2 lb')!;
  assert.ok(twoLbVariant);

  // 5. Image currently referenced by product cannot be deleted
  const deleteBusyImage = await handleRequest(
    new Request('https://api.example/api/admin/images/delete', {
      method: 'POST',
      headers: admin.headers,
      body: JSON.stringify({ assetId: confirmJson.data.asset.id }),
    }),
    env
  );
  assert.equal(deleteBusyImage.status, 409);

  // 6. Category with active product cannot be deleted
  const deleteBusyCategory = await handleRequest(
    new Request('https://api.example/api/admin/categories/cat-1', {
      method: 'DELETE',
      headers: admin.headers,
    }),
    env
  );
  assert.equal(deleteBusyCategory.status, 409);

  // 7. Create a 10% Coupon
  const couponRes = await handleRequest(
    new Request('https://api.example/api/admin/coupons', {
      method: 'POST',
      headers: admin.headers,
      body: JSON.stringify({
        code: 'MAISON10',
        discountType: 'percentage',
        discountValue: 10,
        minimumOrderPaisa: 100000,
        isActive: true,
      }),
    }),
    env
  );
  assert.equal(couponRes.status, 201);

  // 8. Public Checkout computes total strictly server-side (ignoring any tampered prices)
  const checkoutRes = await handleRequest(
    new Request('https://api.example/api/public/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Farhana Rahman',
        phone: '+880 1711-223344',
        district: 'Dhaka',
        area: 'Banani',
        deliveryAddress: 'Road 11, House 24, Banani',
        deliveryDate: '2026-12-05',
        deliveryTime: '3:00 PM - 6:00 PM',
        paymentMethod: 'Manual bKash',
        transactionReference: 'BKASH889911',
        couponCode: 'MAISON10',
        idempotencyKey: 'idem-order-1',
        items: [
          {
            productId,
            variantId: twoLbVariant.id,
            size: '2 lb',
            flavour: 'Chocolate',
            eggType: 'Eggless',
            quantity: 1,
            // Even if attacker tries passing total/price fields, server ignores them
            unitPricePaisa: 100,
          },
        ],
      }),
    }),
    env
  );
  assert.equal(checkoutRes.status, 201);
  const checkoutJson = (await checkoutRes.json()) as {
    data: {
      order: {
        id: string;
        orderNumber: string;
        subtotalPaisa: number;
        discountPaisa: number;
        deliveryChargePaisa: number;
        totalPaisa: number;
        paymentStatus: string;
      };
    };
  };
  // Server price: 180000 + 140000 = 320000 paisa; 10% coupon = 32000; delivery (Dhaka < 500000 threshold) = 12000; total = 300000
  assert.equal(checkoutJson.data.order.subtotalPaisa, 320000);
  assert.equal(checkoutJson.data.order.discountPaisa, 32000);
  assert.equal(checkoutJson.data.order.deliveryChargePaisa, 12000);
  assert.equal(checkoutJson.data.order.totalPaisa, 300000);
  assert.equal(checkoutJson.data.order.paymentStatus, 'Pending Verification');

  // Idempotency deduplication returns existing order without double-charging
  const dupCheckout = await handleRequest(
    new Request('https://api.example/api/public/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Farhana Rahman',
        phone: '01711223344',
        district: 'Dhaka',
        area: 'Banani',
        deliveryAddress: 'Road 11, House 24, Banani',
        deliveryDate: '2026-12-05',
        deliveryTime: '3:00 PM - 6:00 PM',
        paymentMethod: 'Manual bKash',
        transactionReference: 'BKASH889911',
        couponCode: 'MAISON10',
        idempotencyKey: 'idem-order-1',
        items: [{ productId, variantId: twoLbVariant.id, size: '2 lb', flavour: 'Chocolate', eggType: 'Eggless', quantity: 1 }],
      }),
    }),
    env
  );
  assert.equal(dupCheckout.status, 200);

  // 9. Public Order Tracking requires matching orderNumber + phone
  const trackOk = await handleRequest(
    new Request('https://api.example/api/public/orders/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderNumber: checkoutJson.data.order.orderNumber,
        phone: '01711223344',
      }),
    }),
    env
  );
  assert.equal(trackOk.status, 200);

  const trackWrongPhone = await handleRequest(
    new Request('https://api.example/api/public/orders/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderNumber: checkoutJson.data.order.orderNumber,
        phone: '01811999999',
      }),
    }),
    env
  );
  assert.equal(trackWrongPhone.status, 404);

  // 10. Dashboard Revenue is 0 until order is BOTH Delivered AND Paid
  const dashBefore = await handleRequest(
    new Request('https://api.example/api/admin/dashboard', {
      method: 'GET',
      headers: { Cookie: admin.cookie, 'X-CSRF-Token': admin.csrfToken, Origin: admin.origin },
    }),
    env
  );
  const dashBeforeJson = (await dashBefore.json()) as {
    data: { metrics: { totalRevenuePaisa: number; totalOrders: number } };
  };
  assert.equal(dashBeforeJson.data.metrics.totalOrders, 1);
  assert.equal(dashBeforeJson.data.metrics.totalRevenuePaisa, 0);

  // 11. Admin verifies payment & transitions order to Delivered
  const orderId = checkoutJson.data.order.id;
  const verifyPay = await handleRequest(
    new Request(`https://api.example/api/admin/orders/${orderId}/payment`, {
      method: 'PUT',
      headers: admin.headers,
      body: JSON.stringify({ paymentStatus: 'Paid', notes: 'bKash Tx verified' }),
    }),
    env
  );
  assert.equal(verifyPay.status, 200);

  // Invalid jump directly Pending -> Delivered must fail
  const invalidJump = await handleRequest(
    new Request(`https://api.example/api/admin/orders/${orderId}/status`, {
      method: 'PUT',
      headers: admin.headers,
      body: JSON.stringify({ orderStatus: 'Delivered' }),
    }),
    env
  );
  assert.equal(invalidJump.status, 409);

  // Valid lifecycle progression
  for (const nextStatus of ['Confirmed', 'Preparing', 'Ready for Delivery', 'Out for Delivery', 'Delivered']) {
    const stepRes = await handleRequest(
      new Request(`https://api.example/api/admin/orders/${orderId}/status`, {
        method: 'PUT',
        headers: admin.headers,
        body: JSON.stringify({ orderStatus: nextStatus }),
      }),
      env
    );
    assert.equal(stepRes.status, 200);
  }

  // Revenue is now 300000 paisa!
  const dashAfter = await handleRequest(
    new Request('https://api.example/api/admin/dashboard', {
      method: 'GET',
      headers: { Cookie: admin.cookie, 'X-CSRF-Token': admin.csrfToken, Origin: admin.origin },
    }),
    env
  );
  const dashAfterJson = (await dashAfter.json()) as {
    data: { metrics: { totalRevenuePaisa: number; deliveredOrders: number } };
  };
  assert.equal(dashAfterJson.data.metrics.deliveredOrders, 1);
  assert.equal(dashAfterJson.data.metrics.totalRevenuePaisa, 300000);

  // 12. Banner blocks unsafe javascript: URLs
  const unsafeBanner = await handleRequest(
    new Request('https://api.example/api/admin/banners', {
      method: 'POST',
      headers: admin.headers,
      body: JSON.stringify({
        title: 'Promo',
        imageUrl: 'https://res.cloudinary.com/demo-cloud/image/upload/v1/maison-cake/banners/b1.jpg',
        buttonLink: 'javascript:alert(1)',
      }),
    }),
    env
  );
  assert.equal(unsafeBanner.status, 400);

  // 13. Public reviews require admin approval before showing publicly
  const pubReviewRes = await handleRequest(
    new Request('https://api.example/api/public/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Nadia Islam',
        productId,
        rating: 5,
        reviewText: 'Exquisite dark chocolate ganache and punctual delivery.',
      }),
    }),
    env
  );
  assert.equal(pubReviewRes.status, 201);
  const pubReviewJson = (await pubReviewRes.json()) as { data: { id: string } };

  const publicBeforeMod = await handleRequest(
    new Request(`https://api.example/api/public/reviews?productId=${productId}`, { method: 'GET' }),
    env
  );
  const pubBeforeJson = (await publicBeforeMod.json()) as { data: { reviews: unknown[] } };
  assert.equal(pubBeforeJson.data.reviews.length, 0);

  const approveReview = await handleRequest(
    new Request(`https://api.example/api/admin/reviews/${pubReviewJson.data.id}`, {
      method: 'PUT',
      headers: admin.headers,
      body: JSON.stringify({ isApproved: true }),
    }),
    env
  );
  assert.equal(approveReview.status, 200);

  const publicAfterMod = await handleRequest(
    new Request(`https://api.example/api/public/reviews?productId=${productId}`, { method: 'GET' }),
    env
  );
  const pubAfterJson = (await publicAfterMod.json()) as { data: { reviews: unknown[] } };
  assert.equal(pubAfterJson.data.reviews.length, 1);

  // 14. Audit logs record key admin mutations without secrets
  const auditRes = await handleRequest(
    new Request('https://api.example/api/admin/audit-logs', {
      method: 'GET',
      headers: { Cookie: admin.cookie, 'X-CSRF-Token': admin.csrfToken, Origin: admin.origin },
    }),
    env
  );
  assert.equal(auditRes.status, 200);
  const auditJson = (await auditRes.json()) as {
    data: { logs: { actionType: string }[] };
  };
  assert.ok(auditJson.data.logs.some((l) => l.actionType === 'PAYMENT_VERIFIED'));
  assert.ok(auditJson.data.logs.some((l) => l.actionType === 'ORDER_STATUS_UPDATED'));
});
