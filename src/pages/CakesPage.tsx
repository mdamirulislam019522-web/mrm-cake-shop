import { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Pagination } from '../components/common/Pagination';
import { ProductCard } from '../components/common/ProductCard';
import { SeoHead } from '../components/common/SeoHead';
import { useStorefront } from '../context/StorefrontContext';
import { formatBDT } from '../lib/format';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'newest';
const ITEMS_PER_PAGE = 9;

export function CakesPage() {
  const { products, categories } = useStorefront();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';
  const initialQuery = searchParams.get('q') || '';

  const maxCatalogPrice = useMemo(() => {
    const highest = Math.max(0, ...products.map((p) => p.basePrice));
    return Math.max(2500, Math.ceil(highest / 100) * 100);
  }, [products]);

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [maxPrice, setMaxPrice] = useState<number>(maxCatalogPrice);
  const [bestsellerOnly, setBestsellerOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setMaxPrice(maxCatalogPrice);
  }, [maxCatalogPrice]);

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
    const urlQuery = searchParams.get('q');
    if (urlQuery !== null) {
      setSearchQuery(urlQuery);
    }
  }, [searchParams]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, bestsellerOnly, maxPrice, sortBy]);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileFiltersOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileFiltersOpen]);

  const handleCategoryChange = (slug: string) => {
    setSelectedCategory(slug);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') {
      next.delete('category');
    } else {
      next.set('category', slug);
    }
    setSearchParams(next, { replace: true });
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setMaxPrice(maxCatalogPrice);
    setBestsellerOnly(false);
    setSortBy('featured');
    setSearchParams({}, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((product) => {
      if (selectedCategory !== 'all' && product.categorySlug !== selectedCategory) {
        return false;
      }
      if (bestsellerOnly && !product.isBestseller) {
        return false;
      }
      if (product.basePrice > maxPrice) {
        return false;
      }
      if (q) {
        const matchesName = product.name.toLowerCase().includes(q);
        const matchesCategory = product.categoryName.toLowerCase().includes(q);
        const matchesFlavour = product.flavours.some((f) => f.toLowerCase().includes(q));
        if (!matchesName && !matchesCategory && !matchesFlavour) {
          return false;
        }
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.basePrice - b.basePrice;
      if (sortBy === 'price-desc') return b.basePrice - a.basePrice;
      if (sortBy === 'newest') return b.createdAt.localeCompare(a.createdAt);
      return Number(b.isFeatured) - Number(a.isFeatured);
    });
  }, [products, searchQuery, selectedCategory, bestsellerOnly, maxPrice, sortBy]);

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <h3 className="font-serif text-base font-medium text-[#633D3D] mb-3">
          Categories
        </h3>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => handleCategoryChange('all')}
            className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#633D3D] text-[#FFF9F3] font-medium'
                : 'text-[#292321] hover:bg-[#F7EFE8]'
            }`}
          >
            All Cakes
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.slug)}
              className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                selectedCategory === cat.slug
                  ? 'bg-[#633D3D] text-[#FFF9F3] font-medium'
                  : 'text-[#292321] hover:bg-[#F7EFE8]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-5 border-t border-[#EDE3DC]">
        <div className="flex items-center justify-between mb-2">
          <label htmlFor="price-range" className="font-serif text-base font-medium text-[#633D3D]">
            Starting Price Up To
          </label>
          <span className="text-sm font-semibold text-[#292321] tabular-nums">
            {formatBDT(maxPrice)}
          </span>
        </div>
        <input
          id="price-range"
          type="range"
          min={500}
          max={maxCatalogPrice}
          step={50}
          value={Math.min(maxPrice, maxCatalogPrice)}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#633D3D] cursor-pointer"
        />
        <div className="flex justify-between text-xs text-[#8A7770] mt-1 tabular-nums">
          <span>{formatBDT(500)}</span>
          <span>{formatBDT(maxCatalogPrice)}</span>
        </div>
      </div>

      <div className="pt-5 border-t border-[#EDE3DC]">
        <label className="flex items-center gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={bestsellerOnly}
            onChange={(e) => setBestsellerOnly(e.target.checked)}
            className="w-4 h-4 rounded accent-[#633D3D]"
          />
          <span className="text-sm text-[#292321]">Bestsellers Only</span>
        </label>
      </div>

      <div className="pt-5 border-t border-[#EDE3DC]">
        <button
          type="button"
          onClick={resetAllFilters}
          className="w-full py-2.5 px-4 border border-[#EDE3DC] text-sm font-medium text-[#633D3D] rounded-md hover:bg-[#F7EFE8] transition-colors"
        >
          Reset Filters
        </button>
      </div>
    </div>
  );

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, safePage]);

  const activeCategoryName =
    selectedCategory !== 'all'
      ? categories.find((c) => c.slug === selectedCategory)?.name
      : undefined;

  return (
    <div className="bg-[#FFF9F3] min-h-[70vh]">
      <SeoHead
        title={activeCategoryName ? `${activeCategoryName} — Our Cakes` : 'Our Handcrafted Cakes'}
        description="Browse Maison Cake celebration cakes, Belgian chocolate truffles, strawberry chantilly, and Korean bento cakes baked fresh in Dhaka."
      />
      <div className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770] mb-2">
            Patisserie Menu
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#633D3D] mb-2">
            Our Handcrafted Cakes
          </h1>
          <p className="text-sm sm:text-base text-[#8A7770] max-w-2xl">
            Explore celebration cakes, Belgian chocolate classics, and petite Korean bento creations baked fresh in small batches.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-8 border-b border-[#EDE3DC] mb-8">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#8A7770] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search cakes or flavours..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#EDE3DC] rounded-md text-sm text-[#292321] placeholder:text-[#8A7770] focus:outline-none focus:border-[#633D3D]"
            />
          </div>

          <div className="flex items-center justify-between md:justify-end gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#EDE3DC] rounded-md text-sm font-medium text-[#633D3D]"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
            </button>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs text-[#8A7770] whitespace-nowrap">
                Sort by
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-3 py-2.5 bg-white border border-[#EDE3DC] rounded-md text-sm text-[#292321] focus:outline-none focus:border-[#633D3D]"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <aside className="hidden lg:block lg:col-span-3">
            <div className="bg-white border border-[#EDE3DC] rounded-lg p-6 sticky top-24">
              {filterPanel}
            </div>
          </aside>

          <div className="lg:col-span-9">
            <div className="flex items-center justify-between mb-6 text-xs text-[#8A7770]">
              <span className="tabular-nums">
                Showing {filteredProducts.length} of {products.length} cakes
              </span>
              {selectedCategory !== 'all' && (
                <span>
                  Category:{' '}
                  <strong className="text-[#633D3D] font-medium">
                    {categories.find((c) => c.slug === selectedCategory)?.name}
                  </strong>
                </span>
              )}
            </div>

            {filteredProducts.length === 0 ? (
              <div className="bg-white border border-[#EDE3DC] rounded-lg p-12 text-center">
                <h2 className="font-serif text-2xl text-[#633D3D] mb-2">
                  No matching cakes found
                </h2>
                <p className="text-sm text-[#8A7770] max-w-md mx-auto mb-6">
                  Try widening your price filter or clearing your search query to browse all available patisserie creations.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-6 py-2.5 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {paginatedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
                <Pagination
                  currentPage={safePage}
                  totalPages={totalPages}
                  totalItems={filteredProducts.length}
                  pageSize={ITEMS_PER_PAGE}
                  itemLabel="cakes"
                  onPageChange={(page) => {
                    setCurrentPage(page);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter cakes"
          className="fixed inset-0 z-50 bg-[#292321]/40 backdrop-blur-xs flex justify-end lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-full max-w-xs bg-[#FFF9F3] h-full p-6 overflow-y-auto border-l border-[#EDE3DC]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#EDE3DC]">
              <h2 className="font-serif text-lg font-medium text-[#633D3D]">
                Filter Cakes
              </h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-1.5 text-[#8A7770] hover:text-[#292321]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanel}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="w-full mt-6 py-3 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md"
            >
              Show {filteredProducts.length} Cakes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
