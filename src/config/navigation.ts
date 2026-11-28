export interface NavItem {
  label: string;
  to: string;
}

export const HEADER_NAV_LINKS: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'Our Cakes', to: '/cakes' },
  { label: 'Categories', to: '/categories' },
  { label: 'Custom Cake', to: '/custom-cake' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export const FOOTER_QUICK_LINKS: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'Our Cakes', to: '/cakes' },
  { label: 'Categories', to: '/categories' },
  { label: 'Custom Cake', to: '/custom-cake' },
  { label: 'About Us', to: '/about' },
];

export const FOOTER_SUPPORT_LINKS: NavItem[] = [
  { label: 'Track Your Order', to: '/track-order' },
  { label: 'Contact Atelier', to: '/contact' },
  { label: 'Frequently Asked Questions', to: '/faq' },
  { label: 'Privacy Policy', to: '/privacy-policy' },
];

export const ADMIN_NAV_LINKS: { label: string; to: string; iconKey: string }[] = [
  { label: 'Dashboard', to: '/admin/dashboard', iconKey: 'dashboard' },
  { label: 'Products', to: '/admin/products', iconKey: 'products' },
  { label: 'Categories', to: '/admin/categories', iconKey: 'categories' },
  { label: 'Orders', to: '/admin/orders', iconKey: 'orders' },
  { label: 'Customers', to: '/admin/customers', iconKey: 'customers' },
  { label: 'Custom Requests', to: '/admin/custom-requests', iconKey: 'custom' },
  { label: 'Coupons', to: '/admin/coupons', iconKey: 'coupons' },
  { label: 'Reviews', to: '/admin/reviews', iconKey: 'reviews' },
  { label: 'Banners', to: '/admin/banners', iconKey: 'banners' },
  { label: 'Settings', to: '/admin/settings', iconKey: 'settings' },
];
