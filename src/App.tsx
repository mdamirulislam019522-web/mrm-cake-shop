import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { SeoHead } from './components/common/SeoHead';
import { CustomerLayout } from './components/layout/CustomerLayout';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { StorefrontProvider } from './context/StorefrontContext';
import { ToastProvider } from './context/ToastContext';
import { WishlistProvider } from './context/WishlistContext';
import { HomePage } from './pages/HomePage';

// Code-split secondary storefront & all admin pages so public visitors only load storefront essentials
const CakesPage = lazy(() =>
  import('./pages/CakesPage').then((m) => ({ default: m.CakesPage }))
);
const CategoriesPage = lazy(() =>
  import('./pages/CategoriesPage').then((m) => ({ default: m.CategoriesPage }))
);
const ProductDetailsPage = lazy(() =>
  import('./pages/ProductDetailsPage').then((m) => ({ default: m.ProductDetailsPage }))
);
const CustomCakePage = lazy(() =>
  import('./pages/CustomCakePage').then((m) => ({ default: m.CustomCakePage }))
);
const CartPage = lazy(() =>
  import('./pages/CartPage').then((m) => ({ default: m.CartPage }))
);
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const TrackOrderPage = lazy(() =>
  import('./pages/TrackOrderPage').then((m) => ({ default: m.TrackOrderPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const FAQPage = lazy(() =>
  import('./pages/FAQPage').then((m) => ({ default: m.FAQPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage }))
);

const AdminLayout = lazy(() =>
  import('./components/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminProductsPage = lazy(() =>
  import('./pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage }))
);
const AdminOrdersPage = lazy(() =>
  import('./pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminCustomersPage = lazy(() =>
  import('./pages/admin/AdminCustomersPage').then((m) => ({ default: m.AdminCustomersPage }))
);
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);
const AdminCategoriesPage = lazy(() =>
  import('./pages/admin/AdminManagementPages').then((m) => ({ default: m.AdminCategoriesPage }))
);
const AdminCustomRequestsPage = lazy(() =>
  import('./pages/admin/AdminManagementPages').then((m) => ({
    default: m.AdminCustomRequestsPage,
  }))
);
const AdminCouponsPage = lazy(() =>
  import('./pages/admin/AdminManagementPages').then((m) => ({ default: m.AdminCouponsPage }))
);
const AdminReviewsPage = lazy(() =>
  import('./pages/admin/AdminManagementPages').then((m) => ({ default: m.AdminReviewsPage }))
);
const AdminBannersPage = lazy(() =>
  import('./pages/admin/AdminManagementPages').then((m) => ({ default: m.AdminBannersPage }))
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function RouteFallback() {
  return (
    <div className="min-h-[60vh] bg-[#FFF9F3] flex items-center justify-center p-6">
      <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770]">
        Loading Maison Cake...
      </p>
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
      <SeoHead
        title="Page Not Found"
        description="The page you requested could not be found in Maison Cake."
        noIndex
      />
      <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770]">404</p>
      <h1 className="font-serif text-3xl font-medium text-[#633D3D]">Page Not Found</h1>
      <p className="text-sm text-[#8A7770]">
        The page you requested could not be found in our patisserie.
      </p>
      <div className="pt-2">
        <Link
          to="/"
          className="inline-flex px-6 py-3 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <StorefrontProvider>
          <CartProvider>
            <WishlistProvider>
              <BrowserRouter>
                <ScrollToTop />
                <Suspense fallback={<RouteFallback />}>
                  <Routes>
                    {/* Customer Storefront Routes */}
                    <Route element={<CustomerLayout />}>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/cakes" element={<CakesPage />} />
                      <Route path="/categories" element={<CategoriesPage />} />
                      <Route path="/cake/:slug" element={<ProductDetailsPage />} />
                      <Route path="/custom-cake" element={<CustomCakePage />} />
                      <Route path="/cart" element={<CartPage />} />
                      <Route path="/checkout" element={<CheckoutPage />} />
                      <Route path="/track-order" element={<TrackOrderPage />} />
                      <Route path="/about" element={<AboutPage />} />
                      <Route path="/contact" element={<ContactPage />} />
                      <Route path="/faq" element={<FAQPage />} />
                      <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Route>

                    {/* Separate Admin Panel */}
                    <Route path="/admin/login" element={<AdminLoginPage />} />
                    <Route path="/admin" element={<AdminLayout />}>
                      <Route index element={<Navigate to="/admin/dashboard" replace />} />
                      <Route path="dashboard" element={<AdminDashboardPage />} />
                      <Route path="products" element={<AdminProductsPage />} />
                      <Route path="categories" element={<AdminCategoriesPage />} />
                      <Route path="orders" element={<AdminOrdersPage />} />
                      <Route path="customers" element={<AdminCustomersPage />} />
                      <Route path="custom-requests" element={<AdminCustomRequestsPage />} />
                      <Route path="coupons" element={<AdminCouponsPage />} />
                      <Route path="reviews" element={<AdminReviewsPage />} />
                      <Route path="banners" element={<AdminBannersPage />} />
                      <Route path="settings" element={<AdminSettingsPage />} />
                    </Route>
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </WishlistProvider>
          </CartProvider>
        </StorefrontProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
