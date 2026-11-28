import { useEffect, useState } from 'react';
import {
  CakeSlice,
  FolderTree,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareHeart,
  Settings,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { BRAND_CONFIG } from '../../config/brand';
import { ADMIN_NAV_LINKS } from '../../config/navigation';
import { useAuth } from '../../context/AuthContext';
import { SeoHead } from '../common/SeoHead';

function renderNavIcon(iconKey: string) {
  const cls = 'w-4 h-4 shrink-0';
  switch (iconKey) {
    case 'dashboard':
      return <LayoutDashboard className={cls} />;
    case 'products':
      return <CakeSlice className={cls} />;
    case 'categories':
      return <FolderTree className={cls} />;
    case 'orders':
      return <ShoppingBag className={cls} />;
    case 'customers':
      return <Users className={cls} />;
    case 'custom':
      return <Sparkles className={cls} />;
    case 'coupons':
      return <Tag className={cls} />;
    case 'reviews':
      return <MessageSquareHeart className={cls} />;
    case 'banners':
      return <Image className={cls} />;
    case 'settings':
      return <Settings className={cls} />;
    default:
      return <LayoutDashboard className={cls} />;
  }
}

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { admin, isChecking, hasChecked, verifySession, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!hasChecked && !isChecking) {
      void verifySession();
    }
  }, [hasChecked, isChecking, verifySession]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen]);

  if (!hasChecked || isChecking) {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex items-center justify-center p-6">
        <SeoHead
          title="Shop Administration"
          description="Maison Cake shop administration portal."
          noIndex
        />
        <div className="text-center space-y-2">
          <p className="font-serif text-xl text-[#633D3D]">{BRAND_CONFIG.name}</p>
          <p className="text-xs text-[#8A7770]">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  // UX route redirect only; all /api/admin/* endpoints enforce server-side session & role authorization
  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#292321] text-[#FFF9F3]">
      <div className="px-6 py-5 border-b border-[#8A7770]/25">
        <Link to="/admin/dashboard" className="block">
          <span className="font-serif text-xl font-semibold tracking-tight text-[#FFF9F3]">
            {BRAND_CONFIG.name}
          </span>
          <span className="block text-[11px] text-[#E8BFC2]/80 mt-0.5 truncate">
            {admin.email}
          </span>
        </Link>
      </div>

      <nav aria-label="Admin Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {ADMIN_NAV_LINKS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm transition-colors ${
                isActive
                  ? 'bg-[#633D3D] text-[#FFF9F3] font-medium'
                  : 'text-[#F7EFE8]/80 hover:bg-[#633D3D]/40 hover:text-white'
              }`
            }
          >
            {renderNavIcon(item.iconKey)}
            <span className="truncate">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-[#8A7770]/25 space-y-2">
        <Link
          to="/"
          className="flex items-center gap-2.5 px-3 py-2 rounded-md text-xs text-[#E8BFC2] hover:bg-[#633D3D]/40 transition-colors"
        >
          <Store className="w-4 h-4" />
          <span>View Customer Storefront</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs text-[#F7EFE8]/80 hover:bg-[#633D3D]/40 transition-colors text-left"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FFF9F3] flex">
      <SeoHead
        title="Shop Administration"
        description="Maison Cake shop administration dashboard."
        noIndex
      />
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#EDE3DC]">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {sidebarOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation menu"
          className="fixed inset-0 z-50 bg-[#292321]/50 lg:hidden flex"
          onClick={() => setSidebarOpen(false)}
        >
          <div className="w-64 h-full relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="absolute top-4 right-4 p-1.5 text-[#F7EFE8] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-[#EDE3DC] px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-md text-[#633D3D] hover:bg-[#F7EFE8]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-[#633D3D]">
              Shop Administration
            </span>
          </div>

          <span className="text-xs text-[#8A7770] truncate">
            Signed in as {admin.email}
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
