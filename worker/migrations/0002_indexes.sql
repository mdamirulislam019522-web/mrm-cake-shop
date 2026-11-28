-- Phase 2 Database Indexes for Query Performance

CREATE INDEX IF NOT EXISTS idx_sessions_admin_id ON sessions(admin_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

CREATE INDEX IF NOT EXISTS idx_categories_active_sort ON categories(is_active, sort_order);

CREATE INDEX IF NOT EXISTS idx_products_category_active ON products(category_id, is_available);
CREATE INDEX IF NOT EXISTS idx_products_bestseller_featured ON products(is_bestseller, is_featured, is_available);

CREATE INDEX IF NOT EXISTS idx_product_variants_product ON product_variants(product_id, is_available);

CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);

CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders(order_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_delivery_date ON orders(delivery_date);

CREATE INDEX IF NOT EXISTS idx_custom_requests_status_created ON custom_requests(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_coupons_active_code ON coupons(is_active, code);

CREATE INDEX IF NOT EXISTS idx_reviews_product_approved ON reviews(product_id, is_approved);

CREATE INDEX IF NOT EXISTS idx_banners_active_sort ON banners(is_active, sort_order);

CREATE INDEX IF NOT EXISTS idx_rate_limits_locked_until ON auth_rate_limits(locked_until);
