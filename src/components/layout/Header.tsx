import { useEffect, useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { HEADER_NAV_LINKS } from '../../config/navigation';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { BrandWordmark } from '../common/BrandWordmark';
import { SearchOverlay } from '../common/SearchOverlay';
import { WishlistDrawer } from '../common/WishlistDrawer';

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const { totalItems } = useCart();
  const { wishlistIds } = useWishlist();
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FFF9F3]/95 backdrop-blur-md border-b border-[#EDE3DC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <BrandWordmark />

          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-7">
            {HEADER_NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-sm whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b ${
                    isActive
                      ? 'text-[#633D3D] font-medium border-[#C98F94]'
                      : 'text-[#8A7770] hover:text-[#633D3D] border-transparent'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search cakes"
              className="w-10 h-10 flex items-center justify-center rounded-md text-[#633D3D] hover:bg-[#F7EFE8] transition-colors"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              aria-label="Open wishlist"
              className="hidden sm:flex relative w-10 h-10 items-center justify-center rounded-md text-[#633D3D] hover:bg-[#F7EFE8] transition-colors"
            >
              <Heart className="w-[18px] h-[18px]" />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1.5 right-1 min-w-[16px] h-4 px-1 bg-[#C98F94] text-white text-[10px] font-semibold rounded-sm flex items-center justify-center tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </button>

            <Link
              to="/cart"
              aria-label="View shopping bag"
              className="relative w-10 h-10 flex items-center justify-center rounded-md text-[#633D3D] hover:bg-[#F7EFE8] transition-colors"
            >
              <ShoppingBag className="w-[18px] h-[18px]" />
              {totalItems > 0 && (
                <span className="absolute top-1.5 right-1 min-w-[16px] h-4 px-1 bg-[#633D3D] text-white text-[10px] font-semibold rounded-sm flex items-center justify-center tabular-nums">
                  {totalItems}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden w-10 h-10 flex items-center justify-center rounded-md text-[#633D3D] hover:bg-[#F7EFE8] transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#EDE3DC] bg-[#FFF9F3] px-4 py-5 space-y-1">
            {HEADER_NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `block px-3 py-2.5 rounded-md text-base transition-colors ${
                    isActive
                      ? 'bg-[#F7EFE8] text-[#633D3D] font-medium'
                      : 'text-[#292321] hover:bg-[#F7EFE8]/60'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="pt-3 mt-3 border-t border-[#EDE3DC] flex items-center justify-between px-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setWishlistOpen(true);
                }}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#633D3D]"
              >
                <Heart className="w-4 h-4 text-[#C98F94]" />
                <span>Saved Wishlist ({wishlistIds.length})</span>
              </button>
              <Link
                to="/track-order"
                className="text-sm font-medium text-[#8A7770] hover:text-[#633D3D]"
              >
                Track Order
              </Link>
            </div>
          </div>
        )}
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <WishlistDrawer open={wishlistOpen} onClose={() => setWishlistOpen(false)} />
    </>
  );
}
