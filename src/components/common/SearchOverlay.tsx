import { useEffect, useMemo, useState } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useStorefront } from '../../context/StorefrontContext';
import { formatBDT } from '../../lib/format';
import { SafeImage } from './SafeImage';

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

export function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { products } = useStorefront();

  useEffect(() => {
    if (!open) {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return products.slice(0, 4);
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(trimmed) ||
        p.categoryName.toLowerCase().includes(trimmed) ||
        p.flavours.some((f) => f.toLowerCase().includes(trimmed))
    );
  }, [query, products]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onClose();
    navigate(query.trim() ? `/cakes?q=${encodeURIComponent(query.trim())}` : '/cakes');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search cakes"
      className="fixed inset-0 z-50 bg-[#292321]/40 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="flex items-center gap-3 px-5 py-4 border-b border-[#EDE3DC] bg-white">
          <Search className="w-5 h-5 text-[#8A7770] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by cake name, flavour, or occasion..."
            className="w-full bg-transparent text-[#292321] placeholder:text-[#8A7770] text-base focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1.5 text-[#8A7770] hover:text-[#292321] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </form>

        <div className="p-5 max-h-[65vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#8A7770]">
              {query.trim() ? `Matches (${results.length})` : 'Signature Selections'}
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate(query.trim() ? `/cakes?q=${encodeURIComponent(query.trim())}` : '/cakes');
              }}
              className="text-xs font-medium text-[#633D3D] hover:text-[#292321] inline-flex items-center gap-1"
            >
              <span>View all in catalog</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {results.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#8A7770]">
              No cakes matched "{query}". Try searching chocolate, strawberry, or bento.
            </p>
          ) : (
            <div className="divide-y divide-[#EDE3DC]">
              {results.map((product) => (
                <Link
                  key={product.id}
                  to={`/cake/${product.slug}`}
                  onClick={onClose}
                  className="flex items-center gap-4 py-3 hover:bg-[#F7EFE8]/60 px-2 rounded-md transition-colors"
                >
                  <div className="w-16 h-12 rounded-md overflow-hidden bg-[#F7EFE8] shrink-0">
                    <SafeImage
                      src={product.images[0]?.url ?? ''}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-serif text-sm font-medium text-[#633D3D] truncate">
                      {product.name}
                    </p>
                    <p className="text-xs text-[#8A7770] truncate">{product.categoryName}</p>
                  </div>
                  <span className="text-sm font-semibold text-[#292321] tabular-nums shrink-0">
                    {formatBDT(product.basePrice)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
