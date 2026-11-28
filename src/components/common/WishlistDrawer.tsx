import { Heart, Trash2, X, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStorefront } from '../../context/StorefrontContext';
import { useToast } from '../../context/ToastContext';
import { useWishlist } from '../../context/WishlistContext';
import { formatBDT } from '../../lib/format';
import { SafeImage } from './SafeImage';

interface WishlistDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function WishlistDrawer({ open, onClose }: WishlistDrawerProps) {
  const { wishlistIds, toggleWishlist } = useWishlist();
  const { products } = useStorefront();
  const { showToast } = useToast();

  if (!open) return null;

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Saved wishlist cakes"
      className="fixed inset-0 z-50 bg-[#292321]/40 backdrop-blur-xs flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FFF9F3] h-full border-l border-[#EDE3DC] flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#EDE3DC] bg-white">
          <div className="flex items-center gap-2.5">
            <Heart className="w-4 h-4 text-[#C98F94] fill-[#C98F94]" />
            <h2 className="font-serif text-lg font-medium text-[#633D3D]">
              Saved Cakes ({savedProducts.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="p-1.5 text-[#8A7770] hover:text-[#292321] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {savedProducts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <Heart className="w-10 h-10 text-[#E8BFC2] mb-3 stroke-[1.5]" />
              <p className="font-serif text-lg text-[#633D3D] mb-1">Your wishlist is quiet</p>
              <p className="text-sm text-[#8A7770] max-w-xs mb-6">
                Tap the heart icon on any cake to save favourites for upcoming celebrations.
              </p>
              <Link
                to="/cakes"
                onClick={onClose}
                className="px-5 py-2.5 bg-[#633D3D] text-white text-sm font-medium rounded-md hover:bg-[#292321] transition-colors"
              >
                Explore Our Cakes
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {savedProducts.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center gap-4 p-3 bg-white border border-[#EDE3DC] rounded-lg"
                >
                  <Link
                    to={`/cake/${product.slug}`}
                    onClick={onClose}
                    className="w-20 h-16 rounded-md overflow-hidden bg-[#F7EFE8] shrink-0"
                  >
                    <SafeImage
                      src={product.images[0]?.url ?? ''}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/cake/${product.slug}`}
                      onClick={onClose}
                      className="font-serif text-sm font-medium text-[#633D3D] hover:text-[#292321] block truncate"
                    >
                      {product.name}
                    </Link>
                    <p className="text-xs text-[#8A7770] mb-1">{product.categoryName}</p>
                    <span className="text-sm font-semibold text-[#292321] tabular-nums">
                      {formatBDT(product.basePrice)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Link
                      to={`/cake/${product.slug}`}
                      onClick={onClose}
                      aria-label={`View ${product.name}`}
                      className="p-2 text-[#633D3D] hover:bg-[#F7EFE8] rounded-md transition-colors"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        toggleWishlist(product.id);
                        showToast(`Removed ${product.name} from wishlist.`);
                      }}
                      aria-label={`Remove ${product.name}`}
                      className="p-2 text-[#8A7770] hover:text-[#633D3D] hover:bg-[#F7EFE8] rounded-md transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
