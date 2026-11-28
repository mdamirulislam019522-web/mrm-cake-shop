import { Heart, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useToast } from '../../context/ToastContext';
import { useWishlist } from '../../context/WishlistContext';
import { formatBDT } from '../../lib/format';
import { Product } from '../../types';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();
  const wishlisted = isWishlisted(product.id);
  const primaryImage = product.images[0];

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleWishlist(product.id);
    showToast(
      added
        ? `Saved ${product.name} to wishlist.`
        : `Removed ${product.name} from wishlist.`
    );
  };

  return (
    <article className="group flex flex-col bg-white border border-[#EDE3DC] rounded-lg overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(99,61,61,0.08)]">
      <div className="relative aspect-[4/3] bg-[#F7EFE8] overflow-hidden">
        <Link to={`/cake/${product.slug}`} className="block w-full h-full">
          <SafeImage
            src={primaryImage?.url ?? ''}
            alt={primaryImage?.alt ?? product.name}
            containerClassName="w-full h-full"
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </Link>

        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center rounded-md bg-white/90 backdrop-blur-xs border border-[#EDE3DC] text-[#633D3D] hover:bg-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#633D3D]"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              wishlisted ? 'fill-[#C98F94] text-[#C98F94]' : 'text-[#633D3D]'
            }`}
          />
        </button>
      </div>

      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#8A7770] mb-1.5">
          <span className="truncate">{product.categoryName}</span>
          {product.isBestseller && (
            <span className="text-[#633D3D] font-medium shrink-0 tracking-wide">
              Bestseller
            </span>
          )}
        </div>

        <Link
          to={`/cake/${product.slug}`}
          className="font-serif text-lg font-medium text-[#633D3D] leading-snug group-hover:text-[#292321] transition-colors mb-1.5 line-clamp-1"
        >
          {product.name}
        </Link>

        <p className="text-sm text-[#8A7770] leading-relaxed line-clamp-2 mb-4 flex-1">
          {product.shortDescription}
        </p>

        <div className="pt-3.5 border-t border-[#EDE3DC] flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-base font-semibold text-[#292321]">
              {formatBDT(product.basePrice)}
            </span>
            {product.originalPrice && (
              <span className="text-xs text-[#8A7770] line-through">
                {formatBDT(product.originalPrice)}
              </span>
            )}
          </div>

          <Link
            to={`/cake/${product.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#633D3D] hover:text-[#292321] transition-colors whitespace-nowrap shrink-0"
          >
            <span>View Details</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
