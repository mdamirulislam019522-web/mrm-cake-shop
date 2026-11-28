-- Phase 3 Database Migration: Order Items, Status History, Payment Transactions,
-- Cloudinary Image Assets, Audit Logs, Custom Request Notes, and Extended Shop Settings.

PRAGMA foreign_keys = ON;

-- 1. Extend shop_settings for full Brand, Business Hours, Delivery Areas, and Payment Instructions
ALTER TABLE shop_settings ADD COLUMN brand_description TEXT NOT NULL DEFAULT '';
ALTER TABLE shop_settings ADD COLUMN opening_time TEXT NOT NULL DEFAULT '10:00';
ALTER TABLE shop_settings ADD COLUMN closing_time TEXT NOT NULL DEFAULT '21:00';
ALTER TABLE shop_settings ADD COLUMN closed_days TEXT NOT NULL DEFAULT 'None';
ALTER TABLE shop_settings ADD COLUMN delivery_areas_json TEXT NOT NULL DEFAULT '["Gulshan","Banani","Dhanmondi","Uttara","Mirpur","Bashundhara"]';
ALTER TABLE shop_settings ADD COLUMN minimum_order_paisa INTEGER NOT NULL DEFAULT 50000;
ALTER TABLE shop_settings ADD COLUMN delivery_available INTEGER NOT NULL DEFAULT 1;
ALTER TABLE shop_settings ADD COLUMN payment_instructions TEXT NOT NULL DEFAULT 'For Manual bKash or Nagad, send the total amount and enter your Transaction ID below. Orders are confirmed after shop verification.';

-- 2. Rebuild orders table cleanly to support Manual bKash / Manual Nagad, extended payment statuses,
--    internal notes, coupon_code, and idempotency_key while preserving any existing rows.
CREATE TABLE IF NOT EXISTS orders_v3 (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  idempotency_key TEXT UNIQUE,
  customer_id TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  district TEXT NOT NULL,
  area TEXT NOT NULL,
  delivery_date TEXT NOT NULL,
  delivery_time TEXT NOT NULL,
  payment_method TEXT NOT NULL CHECK (
    payment_method IN ('Cash on Delivery', 'Manual bKash', 'Manual Nagad', 'bKash', 'Nagad')
  ),
  payment_status TEXT NOT NULL DEFAULT 'Unpaid' CHECK (
    payment_status IN ('Unpaid', 'Pending Verification', 'Paid', 'Failed', 'Refunded', 'Pending')
  ),
  coupon_code TEXT,
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  delivery_charge INTEGER NOT NULL CHECK (delivery_charge >= 0),
  discount INTEGER NOT NULL DEFAULT 0 CHECK (discount >= 0),
  total INTEGER NOT NULL CHECK (total >= 0),
  order_notes TEXT NOT NULL DEFAULT '',
  internal_notes TEXT NOT NULL DEFAULT '',
  order_status TEXT NOT NULL DEFAULT 'Pending' CHECK (
    order_status IN ('Pending', 'Confirmed', 'Preparing', 'Ready for Delivery', 'Out for Delivery', 'Delivered', 'Cancelled')
  ),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT
);

INSERT INTO orders_v3 (
  id, order_number, customer_id, delivery_address, district, area,
  delivery_date, delivery_time, payment_method, payment_status,
  subtotal, delivery_charge, discount, total, order_notes, order_status,
  created_at, updated_at
)
SELECT
  id, order_number, customer_id, delivery_address, district, area,
  delivery_date, delivery_time, payment_method,
  CASE WHEN payment_status = 'Pending' THEN 'Unpaid' ELSE payment_status END,
  subtotal, delivery_charge, discount, total, order_notes, order_status,
  created_at, updated_at
FROM orders;

DROP TABLE orders;
ALTER TABLE orders_v3 RENAME TO orders;

-- 3. Rebuild custom_requests table cleanly to support Phase 3 statuses and internal notes
CREATE TABLE IF NOT EXISTS custom_requests_v3 (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  cake_type TEXT NOT NULL,
  cake_size TEXT NOT NULL,
  flavour TEXT NOT NULL,
  egg_type TEXT NOT NULL CHECK (egg_type IN ('With Egg', 'Eggless')),
  delivery_date TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  reference_image_url TEXT,
  special_instructions TEXT NOT NULL DEFAULT '',
  internal_notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'New' CHECK (
    status IN ('New', 'Reviewing', 'Quoted', 'Accepted', 'Rejected', 'Completed')
  ),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT INTO custom_requests_v3 (
  id, customer_name, phone, cake_type, cake_size, flavour, egg_type,
  delivery_date, delivery_address, reference_image_url, special_instructions,
  status, created_at, updated_at
)
SELECT
  id, customer_name, phone, cake_type, cake_size, flavour, egg_type,
  delivery_date, delivery_address, reference_image_url, special_instructions,
  CASE
    WHEN status = 'New Inquiry' THEN 'New'
    WHEN status = 'Confirmed' THEN 'Accepted'
    WHEN status = 'Declined' THEN 'Rejected'
    ELSE status
  END,
  created_at, updated_at
FROM custom_requests;

DROP TABLE custom_requests;
ALTER TABLE custom_requests_v3 RENAME TO custom_requests;

-- 4. Immutable Order Items Snapshot
CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  product_id TEXT,
  product_name_snapshot TEXT NOT NULL,
  product_slug_snapshot TEXT NOT NULL,
  variant_id TEXT,
  size TEXT NOT NULL,
  flavour TEXT NOT NULL,
  egg_type TEXT NOT NULL CHECK (egg_type IN ('With Egg', 'Eggless')),
  unit_price_paisa INTEGER NOT NULL CHECK (unit_price_paisa >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total_paisa INTEGER NOT NULL CHECK (line_total_paisa >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

-- 5. Order Status History Audit Trail
CREATE TABLE IF NOT EXISTS order_status_history (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  changed_by_admin_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (changed_by_admin_id) REFERENCES admins(id) ON DELETE SET NULL
);

-- 6. Payment Transactions & Manual Verification Log
CREATE TABLE IF NOT EXISTS payment_transactions (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL CHECK (
    payment_status IN ('Unpaid', 'Pending Verification', 'Paid', 'Failed', 'Refunded')
  ),
  transaction_reference TEXT NOT NULL DEFAULT '',
  amount_paisa INTEGER NOT NULL CHECK (amount_paisa >= 0),
  verified_by_admin_id TEXT,
  verified_at TEXT,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (verified_by_admin_id) REFERENCES admins(id) ON DELETE SET NULL
);

-- 7. Cloudinary Image Asset Registry
CREATE TABLE IF NOT EXISTS image_assets (
  id TEXT PRIMARY KEY,
  public_id TEXT NOT NULL UNIQUE,
  folder TEXT NOT NULL,
  secure_url TEXT NOT NULL,
  width INTEGER NOT NULL DEFAULT 0,
  height INTEGER NOT NULL DEFAULT 0,
  format TEXT NOT NULL,
  resource_type TEXT NOT NULL DEFAULT 'image',
  bytes INTEGER NOT NULL DEFAULT 0,
  uploaded_by_admin_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (uploaded_by_admin_id) REFERENCES admins(id) ON DELETE SET NULL
);

-- 8. Admin Audit Logs (No secrets, tokens, or passwords ever stored)
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id TEXT PRIMARY KEY,
  admin_id TEXT,
  action_type TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
);

-- 9. Custom Request Internal Notes History
CREATE TABLE IF NOT EXISTS custom_request_notes (
  id TEXT PRIMARY KEY,
  custom_request_id TEXT NOT NULL,
  admin_id TEXT,
  note TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (custom_request_id) REFERENCES custom_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
);

-- Indexes for Phase 3 tables and rebuilt tables
CREATE INDEX IF NOT EXISTS idx_orders_customer_id_v3 ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status_created_v3 ON orders(order_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_delivery_date_v3 ON orders(delivery_date);
CREATE INDEX IF NOT EXISTS idx_orders_number_v3 ON orders(order_number);

CREATE INDEX IF NOT EXISTS idx_custom_requests_status_created_v3 ON custom_requests(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_order_status_history_order_id ON order_status_history(order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_tx_order_id ON payment_transactions(order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_image_assets_folder ON image_assets(folder, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON admin_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_custom_request_notes_req ON custom_request_notes(custom_request_id, created_at DESC);
