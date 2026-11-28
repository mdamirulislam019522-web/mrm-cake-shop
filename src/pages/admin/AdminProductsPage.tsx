import { useCallback, useEffect, useState } from 'react';
import { Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { ImageManager } from '../../components/admin/ImageManager';
import { Pagination } from '../../components/common/Pagination';
import { SafeImage } from '../../components/common/SafeImage';
import { useToast } from '../../context/ToastContext';
import { ApiCategoryDto, fetchAdminCategories } from '../../lib/api/categories';
import {
  ApiProductDto,
  createAdminProduct,
  deleteAdminProduct,
  fetchAdminProducts,
  ProductPayload,
  updateAdminProduct,
} from '../../lib/api/products';
import { formatBDT } from '../../lib/format';

type VariantDraft = {
  id?: string;
  size: '0.5 lb' | '1 lb' | '2 lb' | '3 lb';
  flavour: string;
  eggType: 'With Egg' | 'Eggless';
  additionalPriceBdt: string;
  isAvailable: boolean;
};

const SIZE_OPTIONS: ('0.5 lb' | '1 lb' | '2 lb' | '3 lb')[] = [
  '0.5 lb',
  '1 lb',
  '2 lb',
  '3 lb',
];

const FLAVOUR_SUGGESTIONS = [
  'Chocolate',
  'Vanilla',
  'Strawberry',
  'Red Velvet',
  'Black Forest',
  'Butterscotch',
];

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState<ApiProductDto[]>([]);
  const [categories, setCategories] = useState<ApiCategoryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ApiProductDto | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ApiProductDto | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 15;

  // Form state
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [basePriceBdt, setBasePriceBdt] = useState('1400');
  const [originalPriceBdt, setOriginalPriceBdt] = useState('');
  const [preparationTime, setPreparationTime] = useState('12');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestseller, setIsBestseller] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const [images, setImages] = useState<string[]>([]);
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [variants, setVariants] = useState<VariantDraft[]>([]);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRows, catRows] = await Promise.all([
        fetchAdminProducts(),
        fetchAdminCategories(),
      ]);
      setProducts(prodRows);
      setCategories(catRows);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    if (!modalOpen && !deleteTarget) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (deleteTarget) setDeleteTarget(null);
        else if (modalOpen) setModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen, deleteTarget]);

  const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = products.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openAddModal = () => {
    setEditingProduct(null);
    setName('');
    setSlug('');
    setSlugEdited(false);
    setCategoryId(categories[0]?.id ?? '');
    setShortDescription('');
    setDescription('');
    setBasePriceBdt('1400');
    setOriginalPriceBdt('');
    setPreparationTime('12');
    setIsFeatured(false);
    setIsBestseller(false);
    setIsAvailable(true);
    setImages([]);
    setThumbnailUrl('');
    setVariants([
      {
        size: '1 lb',
        flavour: 'Chocolate',
        eggType: 'With Egg',
        additionalPriceBdt: '0',
        isAvailable: true,
      },
    ]);
    setModalOpen(true);
  };

  const openEditModal = (product: ApiProductDto) => {
    setEditingProduct(product);
    setName(product.name);
    setSlug(product.slug);
    setSlugEdited(true);
    setCategoryId(product.categoryId);
    setShortDescription(product.shortDescription);
    setDescription(product.description);
    setBasePriceBdt(String(Math.round(product.basePricePaisa / 100)));
    setOriginalPriceBdt(
      product.originalPricePaisa ? String(Math.round(product.originalPricePaisa / 100)) : ''
    );
    setPreparationTime(String(product.preparationTimeHours));
    setIsFeatured(product.isFeatured);
    setIsBestseller(product.isBestseller);
    setIsAvailable(product.isAvailable);

    const combined = Array.from(
      new Set([product.thumbnailUrl, ...product.gallery].filter(Boolean))
    );
    setImages(combined);
    setThumbnailUrl(product.thumbnailUrl || combined[0] || '');
    setVariants(
      product.variants.map((v) => ({
        id: v.id,
        size: v.size,
        flavour: v.flavour,
        eggType: v.eggType,
        additionalPriceBdt: String(Math.round(v.additionalPricePaisa / 100)),
        isAvailable: v.isAvailable,
      }))
    );
    setModalOpen(true);
  };

  const handleAddVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      {
        size: '2 lb',
        flavour: 'Vanilla',
        eggType: 'With Egg',
        additionalPriceBdt: '900',
        isAvailable: true,
      },
    ]);
  };

  const handleUpdateVariant = (idx: number, patch: Partial<VariantDraft>) => {
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  };

  const handleRemoveVariant = (idx: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId) {
      showToast('Please create or select a category first.');
      return;
    }

    const basePricePaisa = Math.max(0, Math.round(Number(basePriceBdt) || 0)) * 100;
    const parsedOrig = originalPriceBdt.trim()
      ? Math.max(0, Math.round(Number(originalPriceBdt) || 0)) * 100
      : null;

    const payload: ProductPayload = {
      name: name.trim(),
      slug: (slug.trim() || slugify(name)).toLowerCase(),
      shortDescription: shortDescription.trim(),
      description: description.trim(),
      categoryId,
      thumbnailUrl: thumbnailUrl || images[0] || '',
      gallery: images,
      basePricePaisa,
      originalPricePaisa: parsedOrig,
      isFeatured,
      isBestseller,
      isAvailable,
      preparationTime: Math.max(1, Math.round(Number(preparationTime) || 12)),
      variants: variants.map((v) => ({
        id: v.id,
        size: v.size,
        flavour: v.flavour.trim() || 'Chocolate',
        eggType: v.eggType,
        additionalPricePaisa: Math.max(0, Math.round(Number(v.additionalPriceBdt) || 0)) * 100,
        isAvailable: v.isAvailable,
      })),
    };

    setSaving(true);
    try {
      if (editingProduct) {
        const updated = await updateAdminProduct(editingProduct.id, payload);
        setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        showToast(`Updated "${updated.name}".`);
      } else {
        const created = await createAdminProduct(payload);
        setProducts((prev) => [created, ...prev]);
        showToast(`Created "${created.name}".`);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminProduct(deleteTarget.id);
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      showToast(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete product.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#8A7770] mb-1">
            Catalog Management
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#633D3D]">
            Products ({products.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 bg-[#F7EFE8] border border-[#C98F94] rounded-md text-xs text-[#633D3D]">
          {errorMsg}
        </div>
      )}

      <div className="bg-white border border-[#EDE3DC] rounded-lg overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-[#8A7770]">Loading products from D1...</p>
        ) : products.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-[#633D3D]">No products in D1 catalog yet</p>
            <p className="text-xs text-[#8A7770]">
              Click &ldquo;Add Product&rdquo; to create your first cake with sizes, flavours, and Cloudinary imagery.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#EDE3DC] bg-[#F7EFE8]/60 text-xs text-[#8A7770]">
                  <th className="py-3.5 px-4 font-medium">Product</th>
                  <th className="py-3.5 px-4 font-medium">Category</th>
                  <th className="py-3.5 px-4 font-medium">Base Price</th>
                  <th className="py-3.5 px-4 font-medium">Variants</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE3DC]">
                {paginatedProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-[#FFF9F3]">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-9 rounded bg-[#F7EFE8] overflow-hidden shrink-0">
                          <SafeImage
                            src={product.thumbnailUrl || product.gallery[0] || ''}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#292321] truncate">{product.name}</p>
                          <div className="flex items-center gap-2 text-[11px] text-[#8A7770]">
                            {product.isFeatured && <span>Featured</span>}
                            {product.isBestseller && <span className="text-[#C98F94]">Bestseller</span>}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#8A7770] whitespace-nowrap">
                      {product.categoryName || 'Uncategorized'}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#292321] tabular-nums whitespace-nowrap">
                      {formatBDT(product.basePricePaisa / 100)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#8A7770] tabular-nums whitespace-nowrap">
                      {product.variants.length} option(s)
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 text-xs border border-[#EDE3DC] bg-[#F7EFE8] text-[#633D3D] rounded-sm">
                        {product.isAvailable ? 'Available' : 'Hidden'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          aria-label={`Edit ${product.name}`}
                          className="p-2 text-[#633D3D] hover:bg-[#F7EFE8] rounded-md"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          aria-label={`Delete ${product.name}`}
                          className="p-2 text-[#8A7770] hover:text-[#633D3D] hover:bg-[#F7EFE8] rounded-md"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!loading && products.length > PAGE_SIZE && (
        <Pagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={products.length}
          pageSize={PAGE_SIZE}
          onPageChange={setCurrentPage}
          itemLabel="products"
        />
      )}

      {/* Full Product + Variants + Cloudinary Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#292321]/50 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-3xl bg-white border border-[#EDE3DC] rounded-lg p-6 max-h-[90vh] overflow-y-auto space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EDE3DC] pb-3">
              <h2 className="font-serif text-xl font-medium text-[#633D3D]">
                {editingProduct ? `Edit ${editingProduct.name}` : 'Add New Cake'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#8A7770] hover:text-[#292321]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1">
                    Cake Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setName(val);
                      if (!slugEdited) setSlug(slugify(val));
                    }}
                    placeholder="e.g. Pistachio Rose Entremets"
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1">
                    URL Slug
                  </label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugEdited(true);
                      setSlug(e.target.value);
                    }}
                    placeholder="pistachio-rose-entremets"
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1">
                    Category
                  </label>
                  <select
                    required
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  >
                    {categories.length === 0 && <option value="">No categories available</option>}
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1">
                    Preparation Notice (Hours)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={240}
                    value={preparationTime}
                    onChange={(e) => setPreparationTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1">
                    Base Price (BDT ৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={basePriceBdt}
                    onChange={(e) => setBasePriceBdt(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1">
                    Original / Compare Price (BDT ৳, optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={originalPriceBdt}
                    onChange={(e) => setOriginalPriceBdt(e.target.value)}
                    placeholder="Leave empty if not discounted"
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#633D3D] mb-1">
                  Short Editorial Subtitle
                </label>
                <input
                  type="text"
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="One-line tasting highlight"
                  className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#633D3D] mb-1">
                  Full Patisserie Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-[#292321] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    className="accent-[#633D3D]"
                  />
                  <span>Available in Storefront</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-[#292321] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="accent-[#633D3D]"
                  />
                  <span>Featured</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-[#292321] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isBestseller}
                    onChange={(e) => setIsBestseller(e.target.checked)}
                    className="accent-[#633D3D]"
                  />
                  <span>Bestseller</span>
                </label>
              </div>

              <div className="pt-4 border-t border-[#EDE3DC]">
                <ImageManager
                  folder="maison-cake/products"
                  label="Product Images"
                  helperText="Upload up to 8 gallery images. Click the star icon to mark the primary thumbnail."
                  multiple
                  images={images}
                  onChange={setImages}
                  thumbnailUrl={thumbnailUrl}
                  onThumbnailChange={setThumbnailUrl}
                />
              </div>

              {/* Variants Builder */}
              <div className="pt-4 border-t border-[#EDE3DC] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-[#633D3D]">
                      Size, Flavour & Egg Variants
                    </h3>
                    <p className="text-xs text-[#8A7770]">
                      Additional price (BDT) is added on top of the base price at checkout.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddVariantRow}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#EDE3DC] rounded text-xs font-medium text-[#633D3D] hover:bg-[#F7EFE8]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Variant</span>
                  </button>
                </div>

                {variants.length === 0 ? (
                  <p className="text-xs text-[#8A7770]">
                    No custom variants added — product will use base price only.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {variants.map((variant, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-3 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md"
                      >
                        <div className="sm:col-span-2">
                          <select
                            value={variant.size}
                            onChange={(e) =>
                              handleUpdateVariant(idx, {
                                size: e.target.value as VariantDraft['size'],
                              })
                            }
                            className="w-full px-2.5 py-1.5 bg-white border border-[#EDE3DC] rounded text-xs"
                          >
                            {SIZE_OPTIONS.map((sz) => (
                              <option key={sz} value={sz}>
                                {sz}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-4">
                          <input
                            type="text"
                            list="flavour-suggestions"
                            value={variant.flavour}
                            onChange={(e) =>
                              handleUpdateVariant(idx, { flavour: e.target.value })
                            }
                            placeholder="Flavour (e.g. Chocolate)"
                            className="w-full px-2.5 py-1.5 bg-white border border-[#EDE3DC] rounded text-xs"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <select
                            value={variant.eggType}
                            onChange={(e) =>
                              handleUpdateVariant(idx, {
                                eggType: e.target.value as 'With Egg' | 'Eggless',
                              })
                            }
                            className="w-full px-2.5 py-1.5 bg-white border border-[#EDE3DC] rounded text-xs"
                          >
                            <option value="With Egg">With Egg</option>
                            <option value="Eggless">Eggless</option>
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <input
                            type="number"
                            min={0}
                            value={variant.additionalPriceBdt}
                            onChange={(e) =>
                              handleUpdateVariant(idx, { additionalPriceBdt: e.target.value })
                            }
                            placeholder="+BDT"
                            title="Additional price in BDT"
                            className="w-full px-2.5 py-1.5 bg-white border border-[#EDE3DC] rounded text-xs tabular-nums"
                          />
                        </div>

                        <div className="sm:col-span-2 flex items-center justify-end gap-2">
                          <label className="inline-flex items-center gap-1 text-[11px] text-[#8A7770]">
                            <input
                              type="checkbox"
                              checked={variant.isAvailable}
                              onChange={(e) =>
                                handleUpdateVariant(idx, { isAvailable: e.target.checked })
                              }
                              className="accent-[#633D3D]"
                            />
                            <span>On</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => handleRemoveVariant(idx)}
                            className="p-1 text-[#8A7770] hover:text-[#633D3D]"
                            aria-label="Remove variant"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    <datalist id="flavour-suggestions">
                      {FLAVOUR_SUGGESTIONS.map((f) => (
                        <option key={f} value={f} />
                      ))}
                    </datalist>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-[#EDE3DC]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-[#EDE3DC] rounded-md text-sm text-[#633D3D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 bg-[#633D3D] text-[#FFF9F3] rounded-md text-sm font-medium disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingProduct ? 'Save Changes' : 'Create Product'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#292321]/45 flex items-center justify-center p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm bg-white border border-[#EDE3DC] rounded-lg p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-serif text-xl font-medium text-[#633D3D]">Delete Product?</h2>
            <p className="text-sm text-[#8A7770]">
              Permanently remove <strong>{deleteTarget.name}</strong> from the storefront catalog? Historical order snapshots remain preserved.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 border border-[#EDE3DC] rounded-md text-sm text-[#633D3D]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-[#633D3D] text-[#FFF9F3] rounded-md text-sm font-medium disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
